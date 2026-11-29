// «Portato da» (T511, ADR-0297): an entity anchors its motion to another's. The pure functions first (the limits, the point in the world, the
// chains, the wire read without trusting it); then the kernel alone: a thing and a wanderer follow what carries them (turning with it, lifted
// over its feet), the wanderer does not walk nor jump and always gets off from the menu; what stops a body stops what is carried, which stays
// there, let go; who carries gone, what it carried stays; a chain of wagons follows its engine, never in a circle, never longer than the
// kernel's; a wagon carries who stands on its deck; Lua asks and never writes; a rule of the Council (`carry`) does the same as the code.

import { describe, expect, it } from 'vitest';
import { askedOffset, CARRY_LIFT, CARRY_REACH, carriedAt, carrierChain, CARRY_WORDS, headingOfFacing, heightUnder, MAX_CHAIN, offsetOf, readCarrierView, saneCarrier } from '../src/kernel/carrier';
import { facingOf } from '../src/kernel/vehicle';
import { validateEffects } from '../src/kernel/validator';
import { Kernel } from '../src/kernel/kernel';
import { MockAiModels } from '../src/kernel/ai/mock';
import { memoryStore } from '../src/kernel/repo';
import { CRATE, DRONE, field, MULE, WAGON, withCarriers } from './carriers';
import { edgeOf, level, plateau, standAt } from './cliff';
import { developAll } from './espressivita/banco';

describe('carried by, as data (T511)', () => {
  it('reads the component within the kernel limits, and Lua’s asks without trusting them', () => {
    expect(saneCarrier({ by: 7, lx: 1, ly: -2, lz: 1.5, yaw: 7 })).toEqual({ by: 7, lx: 1, ly: -2, lz: 1.5, yaw: 7 - 2 * Math.PI });
    // Beyond the reach the point comes back to the edge on its line; beyond the lift the height to the most; NaN is nothing.
    const far = saneCarrier({ by: 3, lx: 30, ly: 40, lz: 99, yaw: Number.NaN, leave: '  Scendi   dal carro  ' })!;
    expect(Math.hypot(far.lx, far.ly)).toBeCloseTo(CARRY_REACH);
    expect(far.lx / far.ly).toBeCloseTo(0.75);
    expect([far.lz, far.yaw, far.leave]).toEqual([CARRY_LIFT, 0, 'Scendi dal carro']);
    expect([saneCarrier({ by: 0 }), saneCarrier({ by: 1.5 }), saneCarrier({ by: '3' }), saneCarrier([]), saneCarrier(null)]).toEqual([undefined, undefined, undefined, undefined, undefined]);
    // What Lua says: a number within the limits, or nothing; anything else and the carry is not made.
    expect(askedOffset(undefined, null, 1, 0)).toEqual({ lz: 1, yaw: 0 });
    expect(askedOffset(5, 0, 0, 0)).toBe(false);
    expect(askedOffset(0, 0, -1, 0)).toBe(false);
    expect(askedOffset(0, 0, CARRY_LIFT + 1, 0)).toBe(false);
    expect(askedOffset('1', 0, 0, 0)).toBe(false);
    expect(askedOffset(Number.NaN, 0, 0, 0)).toBe(false);
  });

  it('puts the point in the world turned with who carries it, and finds it back', () => {
    const pose = { x: 10, y: 5, z: 2, heading: Math.PI / 2 };
    // Its bow toward +x: a point one tile ahead of it is one tile east, lifted over its feet, turned with it.
    const at = carriedAt(pose, { lx: 0, ly: 1, lz: 1.5, yaw: 0.5 });
    expect(at.x).toBeCloseTo(11);
    expect(at.y).toBeCloseTo(5);
    expect(at.z).toBeCloseTo(3.5);
    expect(at.heading).toBeCloseTo(Math.PI / 2 + 0.5);
    const back = offsetOf(pose, at);
    expect([back.lx, back.ly, back.lz, back.yaw].map((n) => Math.round(n * 1e9) / 1e9)).toEqual([0, 1, 1.5, 0.5]);
    // The quarter a body faces, and back.
    for (const f of ['up', 'down', 'left', 'right']) expect(facingOf(headingOfFacing(f))).toBe(f);
  });

  it('follows a chain up, and never in a circle nor beyond the kernel’s length', () => {
    const by = new Map<number, number>([[2, 1], [3, 2], [4, 3]]);
    expect(carrierChain(4, (e) => by.get(e))).toEqual([3, 2, 1]);
    expect(carrierChain(1, (e) => by.get(e))).toEqual([]);
    const circle = new Map<number, number>([[1, 3], [2, 1], [3, 2]]);
    expect(carrierChain(2, (e) => circle.get(e))).toBeUndefined();
    const long = new Map<number, number>(Array.from({ length: 20 }, (_, i) => [i + 1, i] as [number, number]));
    expect(carrierChain(MAX_CHAIN, (e) => long.get(e))).toHaveLength(MAX_CHAIN);
    expect(carrierChain(MAX_CHAIN + 1, (e) => long.get(e))).toBeUndefined();
    const under = new Map<number, number[]>([[1, [2, 5]], [2, [3]], [3, [4]]]);
    expect([heightUnder(1, under), heightUnder(3, under), heightUnder(4, under)]).toEqual([3, 1, 0]);
  });

  it('reads the wire without trusting it, and validates the rule of the Council', () => {
    expect(readCarrierView({ by: 12, lx: 0.5, ly: 0, lz: 1, yaw: 0, leave: 'Scendi' })).toEqual({ by: 12, lx: 0.5, ly: 0, lz: 1, yaw: 0, leave: 'Scendi' });
    expect(readCarrierView({ by: 'anna', lx: 1e9, ly: 0, lz: -3 })).toEqual({ by: 'anna', lx: CARRY_REACH, ly: 0, lz: 0, yaw: 0 });
    expect([readCarrierView({ by: 'x'.repeat(200) }), readCarrierView({ by: -1 }), readCarrierView('nonsense'), readCarrierView({ by: {} })]).toEqual([undefined, undefined, undefined, undefined]);
    const ctx: Parameters<typeof validateEffects>[1] = { palette: {}, item: () => undefined, module: () => undefined, loot: new Set() };
    expect(validateEffects([{ type: 'carry', height: 9, leave: '  Scendi di sella ' }, { type: 'fatti_portare' }], ctx).effects).toEqual([
      { type: 'carry', height: CARRY_LIFT, leave: 'Scendi di sella' },
      { type: 'carry' },
    ]);
  });
});

// --- The kernel alone ---------------------------------------------------------------------------------------------------------------

describe('carried by, in the kernel (T511)', () => {
  it('a thing follows what carries it, turning with it and lifted over its feet; Lua does not move it', async () => {
    const { k, x0, y0, spawn, move } = await field();
    const drone = spawn(DRONE, x0 + 6.5, y0 + 4.5);
    const crate = spawn(CRATE, x0 + 7.5, y0 + 4.5);
    k.ecs.get(drone, 'form').yaw = 0;
    expect(k.carry(crate, drone, { lz: 2 })).toBe(true);
    const c = k.carrierOf(crate)!;
    // Where it was, in the frame of who carries it: a tile to its side.
    expect([c.by, Math.round(c.lx * 1e6) / 1e6, Math.round(c.ly * 1e6) / 1e6, c.lz]).toEqual([drone, 1, 0, 2]);
    move(drone, 0.05, 0, 40);
    const d = k.ecs.get(drone, 'pos'), p = k.ecs.get(crate, 'pos');
    expect(p.x - d.x).toBeCloseTo(1, 5);
    expect(p.y - d.y).toBeCloseTo(0, 5);
    // Lifted over its feet, and kept there (the heights of the world do not take it down).
    expect(p.z).toBeCloseTo(k.groundAt(d.x, d.y) + 2, 5);
    expect(k.restsAt(crate)).toBeCloseTo(p.z, 5);
    // Turning: a quarter turn of its carrier, the point a quarter around it, the thing turned with it.
    const yaw0 = Number(k.ecs.get(crate, 'form')?.yaw) || 0;
    move(drone, 0, 0, 10, Math.PI / 20);
    const q = k.ecs.get(crate, 'pos'), e = k.ecs.get(drone, 'pos');
    expect(q.x - e.x).toBeCloseTo(0, 4);
    expect(q.y - e.y).toBeCloseTo(-1, 4);
    expect(Number(k.ecs.get(crate, 'form')?.yaw)).toBeCloseTo(yaw0 + Math.PI / 2, 4);
    expect(k.carriedBy(drone)).toEqual([crate]);
  }, 60_000);

  it('a wanderer hangs from the drone by its code: carried, they do not walk nor jump, E opens its menu and they get off from it', async () => {
    const { k, x0, y0, spawn, move, said } = await field();
    const drone = spawn(DRONE, x0 + 3.5, y0 + 4.5);
    await k.perform(drone, 'act:aggancia');
    expect(said).toContain('Ti aggrappi al drone.');
    const c = k.carrierOf(k.wandererEntity)!;
    expect([c.by, c.lz, c.leave]).toEqual([drone, 1.5, 'Lasciati cadere']);
    const off = () => {
      const w = k.wandererCarpet(), d = k.ecs.get(drone, 'pos');
      return [w.x - d.x, w.y - d.y];
    };
    const [ox, oy] = off();
    move(drone, 0.05, 0.02, 60);
    expect(off()[0]).toBeCloseTo(ox, 5);
    expect(off()[1]).toBeCloseTo(oy, 5);
    expect(k.wandererPos().z).toBeCloseTo(k.groundAt(k.ecs.get(drone, 'pos').x, k.ecs.get(drone, 'pos').y) + 1.5, 5);
    // Over the ground, not in the water: they do not swim; their keys do not walk them; Space does not jump.
    expect(k.swimming()).toBe(false);
    k.input.setHeld('left', true);
    for (let i = 0; i < 30; i++) k.tick(1 / 60);
    k.input.setHeld('left', false);
    expect(off()[0]).toBeCloseTo(ox, 5);
    expect(k.jump()).toBe(false);
    // Its menu offers getting off first, in the words its code gave; E opens it, whatever is in front.
    expect(k.actionsFor(drone)[0]).toEqual({ id: 'release', label: 'Lasciati cadere', enabled: true });
    const menus: Array<{ id: number; options: Array<{ id: string }> }> = [];
    k.bus.on('ui:actions', (m: { id: number; options: Array<{ id: string }> }) => menus.push(m));
    await k.interact();
    expect(menus.at(-1)?.id).toBe(drone);
    expect(menus.at(-1)?.options.map((o) => o.id)).toContain('e:release');
    await k.perform(drone, 'release');
    expect(k.carrierOf(k.wandererEntity)).toBeUndefined();
    expect(said).toContain('Lasciati cadere.');
    // Let go, they come down onto the ground and walk again.
    k.tick(1 / 60);
    expect(k.wandererPos().z ?? k.groundAt(k.wandererCarpet().x, k.wandererCarpet().y)).toBeCloseTo(k.groundAt(k.wandererCarpet().x, k.wandererCarpet().y), 5);
    const x = k.wandererCarpet().x;
    k.input.setHeld('left', true);
    for (let i = 0; i < 20; i++) k.tick(1 / 60);
    k.input.setHeld('left', false);
    expect(k.wandererCarpet().x).toBeLessThan(x - 0.3);
  }, 60_000);

  it('what stops a body stops what is carried: it stays where it was, let go, and hears it; so when who carries is gone', async () => {
    const { k, x0, y0, wall, spawn, move, said } = await field();
    const drone = spawn(DRONE, x0 + 3.5, y0 + 4.5);
    await k.perform(drone, 'act:aggancia');
    expect(k.carrierOf(k.wandererEntity)).toBeDefined();
    // A wall across the way, three tiles east.
    for (let r = 0; r < 10; r++) expect(k.setTile(x0 + 6, y0 + r, wall)).toBe(true);
    k.tick(1 / 60);
    move(drone, 0.05, 0, 120);
    expect(k.carrierOf(k.wandererEntity)).toBeUndefined();
    expect(said).toContain(CARRY_WORDS.slipped);
    // Before the wall, against it, not in it nor beyond: the drone went on without them.
    const w = k.wandererCarpet();
    const r = Number(k.ecs.get(k.wandererEntity, 'body')?.r);
    expect(w.x + r).toBeLessThan(x0 + 6);
    expect(w.x + r).toBeGreaterThan(x0 + 6 - 0.1);
    expect(k.ecs.get(drone, 'pos').x).toBeGreaterThan(w.x + 1);
    // Who carries gone: what it carried stays where it is.
    const other = spawn(DRONE, w.x + 0.5, w.y + 1);
    const crate = spawn(CRATE, w.x - 0.5, w.y + 1);
    expect(k.carry(crate, other)).toBe(true);
    const at = { ...k.ecs.get(crate, 'pos') };
    k.ecs.destroy(other);
    k.tick(1 / 60);
    expect(k.carrierOf(crate)).toBeUndefined();
    expect(k.ecs.get(crate, 'pos').x).toBeCloseTo(at.x, 6);
    // Taken farther than a tick may carry (a door, Lua putting it elsewhere): what it carried stays.
    const third = spawn(DRONE, w.x + 0.5, w.y + 2);
    expect(k.carry(crate, third)).toBe(true);
    move(third, 5, 0, 1);
    expect(k.carrierOf(crate)).toBeUndefined();
  }, 60_000);

  it('a train: each wagon follows the one before; never in a circle, never longer than the kernel’s; a circle made by hand is broken', async () => {
    const { k, x0, y0, spawn, move } = await field();
    const engine = spawn(CRATE, x0 + 12.5, y0 + 1.5);
    const cars = Array.from({ length: MAX_CHAIN + 1 }, (_, i) => spawn(CRATE, x0 + 12.5 - (i + 1) * 0.9, y0 + 1.5 + (i % 2) * 0.1));
    k.ecs.get(engine, 'form').yaw = 0;
    let before = engine;
    for (let i = 0; i < MAX_CHAIN; i++) {
      expect(k.carry(cars[i], before), `wagon ${i}`).toBe(true);
      before = cars[i];
    }
    // The ninth link: longer than the kernel's.
    expect(k.carry(cars[MAX_CHAIN], before)).toBe(false);
    // Never in a circle: the engine carried by its last wagon.
    expect(k.carry(engine, cars[MAX_CHAIN - 1])).toBe(false);
    expect(k.carry(engine, engine)).toBe(false);
    // Where each wagon is from the engine: the same after the engine has gone 2 tiles south.
    const gap = () => cars.slice(0, MAX_CHAIN).map((c) => [k.ecs.get(c, 'pos').x - k.ecs.get(engine, 'pos').x, k.ecs.get(c, 'pos').y - k.ecs.get(engine, 'pos').y]);
    const g0 = gap(), e0 = k.ecs.get(engine, 'pos').y;
    move(engine, 0, 0.04, 50);
    expect(k.ecs.get(engine, 'pos').y - e0).toBeCloseTo(2, 6);
    gap().forEach(([gx, gy], i) => {
      expect(gx).toBeCloseTo(g0[i][0], 5);
      expect(gy).toBeCloseTo(g0[i][1], 5);
    });
    // A circle made by hand (rule 7): broken at the next tick, where it closes; every chain ends again, the rest of the train holds.
    k.ecs.set(engine, 'carrier', { by: cars[2], lx: 0, ly: 0, lz: 0, yaw: 0 });
    k.tick(1 / 60);
    expect([engine, ...cars].every((e) => carrierChain(e, (x) => k.carrierOf(x)?.by) !== undefined)).toBe(true);
    expect([engine, cars[0], cars[1], cars[2]].some((e) => !k.carrierOf(e))).toBe(true);
    expect(k.carrierOf(cars[3])?.by).toBe(cars[2]);
  }, 60_000);

  it('a wagon carried by its engine carries who stands on its deck, and has no helm of its own', async () => {
    const { k, x0, y0, spawn, move, stand } = await field();
    const engine = spawn(CRATE, x0 + 9.5, y0 + 4.5);
    const wagon = spawn(WAGON, x0 + 7.5, y0 + 4.5);
    k.tick(1 / 60);
    expect(k.carry(wagon, engine)).toBe(true);
    stand(x0 + 7.6, y0 + 4.6);
    expect(k.aboard()).toBe(wagon);
    // Of a vehicle's own only over the side: what carries it steers it.
    expect(k.actionsFor(wagon).map((o) => o.id).filter((o) => ['helm', 'unhelm', 'anchor', 'weigh', 'over', 'board'].includes(o))).toEqual(['over']);
    expect(k.takeHelm(wagon)).toBe(false);
    const w0 = { ...k.wandererCarpet() }, v0 = { ...k.ecs.get(wagon, 'pos') };
    move(engine, 0.05, 0, 40);
    const v = k.ecs.get(wagon, 'pos'), w = k.wandererCarpet();
    expect(v.x - v0.x).toBeCloseTo(2, 4);
    expect(w.x - w0.x).toBeCloseTo(v.x - v0.x, 4);
    expect(w.y - w0.y).toBeCloseTo(v.y - v0.y, 4);
    expect(k.aboard()).toBe(wagon);
    // Who stands on a wagon walks on it: the deck carries, the keys walk.
    const x = k.wandererCarpet().x;
    k.input.setHeld('left', true);
    for (let i = 0; i < 8; i++) k.tick(1 / 60);
    k.input.setHeld('left', false);
    expect(k.wandererCarpet().x).toBeLessThan(x - 0.1);
  }, 60_000);

  it('a rule of the Council carries as the code does: the mule’s «Monta in groppa», at the height it says', async () => {
    const { k, x0, y0, spawn, move, said } = await field();
    const mule = spawn(MULE, x0 + 3.5, y0 + 4.5);
    await k.perform(mule, 'act:monta');
    const c = k.carrierOf(k.wandererEntity)!;
    expect([c.by, c.lx, c.ly, c.lz, c.leave]).toEqual([mule, 0, 0, 1, 'Scendi dal mulo']);
    // On its back: its middle, a tile over its feet.
    const m = k.ecs.get(mule, 'pos');
    expect(k.wandererCarpet().x).toBeCloseTo(m.x, 5);
    expect(k.wandererPos().z).toBeCloseTo(k.groundAt(m.x, m.y) + 1, 5);
    move(mule, -0.03, 0.03, 30);
    expect(k.wandererCarpet().x).toBeCloseTo(k.ecs.get(mule, 'pos').x, 5);
    expect(k.actionsFor(mule)[0]).toMatchObject({ id: 'release', label: 'Scendi dal mulo' });
    await k.perform(mule, 'release');
    expect(said).toContain('Scendi dal mulo.');
    expect(k.carrierOf(k.wandererEntity)).toBeUndefined();
  }, 60_000);

  it('Lua asks and never writes: the component and the position of what is carried are copies, nothing is made with one', async () => {
    const { k, x0, y0, spawn, said } = await field();
    const drone = spawn(DRONE, x0 + 3.5, y0 + 4.5);
    await k.perform(drone, 'act:aggancia');
    await k.perform(drone, 'act:prova');
    // set refused, made without it, the copy changed in Lua leaves the kernel's, one carried (the wanderer), the drone not carried by who it
    // carries (a circle), not beyond the reach, not itself.
    expect(said.at(-1)).toBe('false|true|1.5|Lasciati cadere|1|false|false|false');
    expect(k.carrierOf(k.wandererEntity)?.lz).toBe(1.5);
    expect(k.ecs.query('carrier')).toEqual([k.wandererEntity]);
  }, 60_000);
});

describe('carried by and the step (T511, rule 10)', () => {
  it('what carries a body does not take it over a rise it could not walk: it stays at its foot, let go', async () => {
    const k = await Kernel.boot({ files: withCarriers(), store: memoryStore(), ai: new MockAiModels() });
    k.syntheticRise(plateau(8));
    await developAll(k);
    k.carpet()!.active = false;
    const edge = edgeOf(k, 8);
    expect(edge, 'a clean edge of the plateau').toBeDefined();
    const { col: e, row } = edge!;
    standAt(k, e - 2.5, row + 0.5);
    k.tick(1 / 60);
    const drone = k.spawnModuleEntity(k.modules.get(DRONE)!, e - 2, row + 0.5);
    await k.perform(drone, 'act:aggancia');
    expect(k.carrierOf(k.wandererEntity)?.by).toBe(drone);
    // Its code flies it east over the cliff, eight levels: a body would have to climb it.
    for (let i = 0; i < 90; i++) {
      k.ecs.get(drone, 'pos').x += 0.05;
      k.tick(1 / 60);
    }
    expect(k.carrierOf(k.wandererEntity)).toBeUndefined();
    const w = k.wandererCarpet();
    const r = Number(k.ecs.get(k.wandererEntity, 'body')?.r);
    expect(w.x + r).toBeLessThanOrEqual(e);
    expect(level(k, Math.floor(w.x), row)).toBe(level(k, e - 1, row));
    k.tick(1 / 60);
    expect(k.wandererPos().z ?? k.groundAt(w.x, w.y)).toBeCloseTo(k.groundAt(w.x, w.y), 5);
  }, 120_000);
});
