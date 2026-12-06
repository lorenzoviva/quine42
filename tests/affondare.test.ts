// Sinking and wrecks (T444, ADR-0333, `docs/design/acqua-spazio.md` § 1.4). A vehicle has a hull (0-100) that blows take off
// (`world.vehicle_damage`, divided by the toughness the Physicist gives it; the effect `destroy` all of it), never a bump; a damaged hull makes
// less way; at 0 it goes down in `sink` seconds: whoever was aboard swims, its hold and what lay on its deck become a wreck (the seed's
// `object.wreck` in the look of the vehicle) one rummages with E, which the save keeps. In a multiplayer game a vehicle another wanderer is on
// takes no blow without `pvp` (V-056, `tests/sicurezza/affondare.test.ts`). The pure functions first, then the boat of the tests in a pool.

import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { bundledFiles } from '../src/kernel/bundle';
import { Kernel } from '../src/kernel/kernel';
import { MockAiModels } from '../src/kernel/ai/mock';
import { memoryStore } from '../src/kernel/repo';
import { HULL, hullAfter, hullPace, LEAKING_PACE, newVehicle, readVehicles, VEHICLE_LIMITS, vehicleSpecErrors, vehicleSpecOf, vehicleStep } from '../src/kernel/vehicle';
import { vehicleFor } from '../src/kernel/vehicleclaim';
import { MAX_WRECKS, readWreckView, readWrecks, shownWreck, sunkShare, WRECK, wreckHeight, wreckOrigin } from '../src/kernel/wreck';
import type { FileMap } from '../src/kernel/types';

const BOAT_XML = readFileSync(new URL('./fixtures/barca-prova.xml', import.meta.url), 'utf8').replace(/\r\n/g, '\n');
const BOAT = 'veicolo.prova';

/** A system that strikes the first vehicle when the wanderer asks it (`cannon {amount}`), and writes what is left of the hull. */
const CANNON = `local M = {}
function M.update(dt)
  local me = world.player()
  local cmd = ecs.get(me, "cannon")
  if not cmd or cmd.done then return end
  local id = ecs.first("vehicle")
  local left = id and world.vehicle_damage(id, cmd.amount)
  local v = id and world.vehicle(id)
  ecs.set(me, "cannon", { done = true, left = left or -1, hull = v and v.hull or -1 })
end
return M
`;

function files(): FileMap {
  const index = JSON.parse(bundledFiles['models/index.json']);
  index['barca-prova'] = { class: 'object', name: 'Barca di prova' };
  const manifest = {
    id: BOAT,
    name: 'Barca',
    kind: 'entity',
    description: 'Una barca a vela per le prove.',
    appearance: { glyph: 'B', color: '#8a5a2b', model: 'barca-prova', class: 'object' },
    physics: { solid: true, radius: 0.5 },
    container: { size: 4, loot: 'cassa' },
    vehicle: { medium: 'water', speed: 3, accel: 2, turn: 1, toughness: 2, sink: 4 },
  };
  return {
    ...bundledFiles,
    'models/index.json': JSON.stringify(index, null, 1),
    'models/barca-prova.xml': BOAT_XML,
    [`modules/${BOAT}/manifest.json`]: JSON.stringify(manifest, null, 1),
    'modules/sys.cannone/manifest.json': JSON.stringify({ id: 'sys.cannone', name: 'Cannone', kind: 'system', logic: 'logic.lua', order: 90 }),
    'modules/sys.cannone/logic.lua': CANNON,
  };
}

async function boot(f: FileMap) {
  const k = await Kernel.boot({ files: f, store: memoryStore(), ai: new MockAiModels() });
  for (let i = 0; i < 120 && k.chunks.get('0,0')?.stage !== 'planned'; i++) {
    k.tick(1 / 60);
    await new Promise((r) => setTimeout(r, 25));
  }
  k.tick(1 / 60);
  return k;
}

/** The pool of `tests/veicolo.test.ts`: deep water 11 × 7 ringed by ground, the boat in its middle heading east, the wanderer at its helm. */
async function harbour() {
  const k = await boot(files());
  k.carpet()!.active = false;
  const c = k.wandererCarpet();
  const x0 = Math.floor(c.x) + 3, y0 = Math.floor(c.y) + 4;
  const ground = Object.keys(k.palette).find((t) => t !== '?' && !k.palette[t].solid && (k.palette[t].layer ?? 'ground') === 'ground')!;
  for (let r = 0; r <= 8; r++) for (let col = 0; col <= 12; col++) expect(k.setTile(x0 + col, y0 + r, r >= 1 && r <= 7 && col >= 1 && col <= 11 ? 'o' : ground)).toBe(true);
  for (const id of k.ecs.query('pos')) {
    const p = k.ecs.get(id, 'pos');
    if (id !== k.wandererEntity && Math.abs(p.x - (x0 + 6.5)) < 14 && Math.abs(p.y - (y0 + 4.5)) < 12) k.ecs.destroy(id);
  }
  const boat = k.spawnModuleEntity(k.modules.get(BOAT)!, x0 + 6.5, y0 + 4.5);
  k.ecs.get(boat, 'vehicle').heading = Math.PI / 2;
  const fc = k.ecs.get(boat, 'form');
  fc.yaw = Math.PI / 2;
  await k.forms.wait(fc.model, fc.seed, fc.tint);
  k.tick(1 / 60);
  const b = k.ecs.get(boat, 'pos');
  const { ox, oy } = k.offset();
  const p = k.wandererPos();
  delete p.z;
  Object.assign(p, { x: b.x - 0.75 - ox, y: b.y - oy });
  k.tick(1 / 60);
  expect(k.aboard()).toBe(boat);
  await k.perform(boat, 'helm');
  const said: string[] = [];
  k.bus.on('ui:message', (m: { text: string }) => said.push(m.text));
  /** The cannon of the system: what is left of the hull, as Lua sees it. */
  const fire = (amount: number) => {
    k.ecs.set(k.wandererEntity, 'cannon', { amount });
    k.tick(1 / 60);
    return k.ecs.get(k.wandererEntity, 'cannon') as { done: boolean; left: number; hull: number };
  };
  return { k, boat, said, fire };
}

describe('the hull, as data (T444)', () => {
  it('reads toughness and sinking within the kernel limits; the validator and the Forge keep them there', () => {
    expect(vehicleSpecOf({ medium: 'water', toughness: 9, sink: 0.5 })).toMatchObject({ toughness: VEHICLE_LIMITS.toughness[1], sink: VEHICLE_LIMITS.sink[0] });
    expect(vehicleSpecOf({ medium: 'land' })).toMatchObject({ toughness: 1, sink: 6 });
    expect(vehicleSpecErrors({ medium: 'water', toughness: 2, sink: 12 })).toEqual([]);
    expect(vehicleSpecErrors({ medium: 'water', toughness: 0 })).toHaveLength(1);
    expect(vehicleSpecErrors({ medium: 'water', sink: 'slowly' })).toHaveLength(1);
    // The Physicist's numbers, within the limits; what it does not say is the kernel's; sinking only on the water.
    expect(vehicleFor('water', { toughness: 10, sink: 15 })).toMatchObject({ toughness: 4, sink: 15 });
    expect(vehicleFor('land', { toughness: 0.5, sink: 15 })).toEqual(expect.not.objectContaining({ sink: expect.anything() }));
    expect(vehicleFor('water', {})).toEqual(expect.not.objectContaining({ toughness: expect.anything() }));
  });

  it('takes off a blow divided by its toughness, mends with a negative one, never out of 0…100; a damaged hull makes less way', () => {
    expect(hullAfter(HULL, 40, 2)).toBe(80);
    expect(hullAfter(30, 1000, 1)).toBe(0);
    expect(hullAfter(30, -50, 4)).toBe(80);
    expect(hullAfter(90, -50, 1)).toBe(HULL);
    expect([hullAfter(50, Number.NaN, 1), hullAfter(50, 'x', 1), hullAfter(Number.NaN, 10, 1)]).toEqual([50, 50, 90]);
    expect([hullPace(HULL), hullPace(0), hullPace(50)]).toEqual([1, LEAKING_PACE, (1 + LEAKING_PACE) / 2]);
    const spec = vehicleSpecOf({ medium: 'water', speed: 4, accel: 4 })!;
    const v = { ...newVehicle(0), anchored: false, thrust: 1 };
    for (let i = 0; i < 20; i++) Object.assign(v, vehicleStep(v, spec, 0.5, hullPace(0)));
    expect(v.speed).toBeCloseTo(4 * LEAKING_PACE);
  });

  it('reads the wrecks of a save and what the wire says of one without trusting them; goes down eased, then lies', () => {
    const list = [{ module: 'm', vessel: 'v1', x: 1, y: 2, heading: 7, water: true, bed: -3 }, { module: 'm', vessel: 'v1', x: 3, y: 3 }, { module: 'm', vessel: 'v2', x: Number.NaN, y: 0 }, { module: 2, vessel: 'v3', x: 0, y: 0 }, 'nonsense', { module: 'm', vessel: 'v4', x: 0, y: 0, bed: 1e9 }];
    expect(readWrecks(list)).toEqual([{ module: 'm', vessel: 'v1', x: 1, y: 2, heading: 7 % (2 * Math.PI), water: true, bed: -3 }, { module: 'm', vessel: 'v4', x: 0, y: 0, heading: 0, water: false }]);
    expect(readWrecks(Array.from({ length: 200 }, (_, i) => ({ module: 'm', vessel: `v${i}`, x: i, y: 0 })))).toHaveLength(MAX_WRECKS);
    expect(readWrecks({})).toEqual([]);
    expect(wreckOrigin('a#1')).toBe('wreck:a#1');
    // To a client: whether in the water, how long, what is left in half seconds; never what it was.
    expect(shownWreck({ of: 'segreto', vessel: 'o', water: true, sink: 4, left: 2.7 })).toEqual({ water: true, sink: 4, left: 2.5 });
    expect(readWreckView({ water: 'yes', sink: 1e9, left: -3 })).toEqual({ water: false, sink: 60, left: 0 });
    expect(readWreckView('x')).toBeUndefined();
    // Afloat at first, where it lies at the end; a wreck on land lies at once.
    expect(sunkShare({ water: true, sink: 4, left: 4 })).toBe(0);
    expect(sunkShare({ water: true, sink: 4, left: 2 })).toBeCloseTo(0.25);
    expect(sunkShare({ water: true, sink: 4, left: 0 })).toBe(1);
    expect(sunkShare({ water: false, sink: 4, left: 4 })).toBe(1);
    expect(wreckHeight({ water: true, sink: 4, left: 4 }, 0, -2)).toBe(0);
    expect(wreckHeight(undefined, 0, -2)).toBe(-2);
    expect(readVehicles([{ module: 'a', origin: 'o', x: 0, y: 0, hull: 37.5 }, { module: 'a', origin: 'p', x: 0, y: 0, hull: 100 }])).toEqual([
      { module: 'a', origin: 'o', x: 0, y: 0, heading: 0, anchored: true, hull: 37.5 },
      { module: 'a', origin: 'p', x: 0, y: 0, heading: 0, anchored: true },
    ]);
  });
});

describe('sinking, alone (T444)', () => {
  it('a blow from Lua takes off the hull by its toughness, said to who is aboard; the save keeps the hull; a bump never strikes', async () => {
    const { k, boat, said, fire } = await harbour();
    expect(k.hullLeft(boat)).toBe(HULL);
    const shot = fire(40);
    expect(shot).toMatchObject({ done: true, left: 80, hull: 80 });
    expect(k.hullLeft(boat)).toBe(80);
    expect(said).toContain('Lo scafo è colpito e scricchiola.');
    // Against the shore: it stops, its hull stays as it was.
    k.input.setHeld('right', true);
    for (let i = 0; i < 6 * 60; i++) k.tick(1 / 60);
    k.input.setHeld('right', false);
    expect(k.ecs.get(boat, 'vehicle').bumped).toBe(true);
    expect(k.hullLeft(boat)).toBe(80);
    k.saveState();
    expect(JSON.parse(k.repo.working['world/state.json']).vehicles[0].hull).toBe(80);
    const again = await Kernel.boot({ files: { ...k.repo.working }, store: memoryStore(), ai: new MockAiModels() });
    expect(again.hullLeft(again.ecs.query('vehicle')[0])).toBe(80);
  }, 60_000);

  it('at zero it goes down: who was aboard swims, the hold and the deck become a wreck one rummages, which goes down and lies', async () => {
    const { k, boat, said, fire } = await harbour();
    const origin = k.ecs.get(boat, 'origin').key;
    const at = { ...k.ecs.get(boat, 'pos') };
    const heading = k.ecs.get(boat, 'vehicle').heading;
    const look = { ...k.ecs.get(boat, 'form') };
    // A coin lying on the deck, beside the wanderer.
    const coin = k.spawnItem('item.moneta', at.x - 0.75, at.y + 0.3, 3);
    k.ecs.get(coin, 'pos').z = k.wandererPos().z;
    k.tick(1 / 60);
    const sunk: unknown[] = [];
    k.bus.on('vehicle:sunk', (e: unknown) => sunk.push(e));
    // At most a whole hull a blow, divided by the boat's toughness (2): two shots.
    expect(fire(500)).toMatchObject({ left: 50 });
    expect(sunk).toHaveLength(0);
    expect(fire(100)).toMatchObject({ left: 0 });
    expect(k.ecs.alive.has(boat)).toBe(false);
    expect(k.ecs.alive.has(coin)).toBe(false);
    expect(said).toContain('Lo scafo cede: la barca affonda.');
    expect(k.atHelm()).toBeUndefined();
    expect(sunk).toHaveLength(1);
    const [wreck] = k.ecs.query('wreck');
    expect(wreck).toBeDefined();
    expect(k.ecs.get(wreck, 'module').id).toBe(WRECK);
    expect(k.ecs.get(wreck, 'origin').key).toBe(wreckOrigin(origin));
    // In the look of the boat it was, turned as it headed; not solid: it shuts no way.
    expect(k.ecs.get(wreck, 'form')).toMatchObject({ model: look.model, seed: look.seed, yaw: heading });
    expect(k.ecs.get(wreck, 'body').solid).toBe(false);
    expect(k.ecs.get(wreck, 'wreck')).toMatchObject({ of: BOAT, vessel: origin, water: true, sink: 4, left: 4 });
    // Its height goes from where the boat floated down to where it lies, under the surface.
    const afloat = k.restsAt(wreck);
    expect(afloat).toBeCloseTo(k.groundAt(at.x, at.y) - 0.3, 3);
    for (let i = 0; i < 60; i++) k.tick(1 / 60);
    const going = k.restsAt(wreck);
    expect(going).toBeLessThan(afloat);
    for (let i = 0; i < 4 * 60; i++) k.tick(1 / 60);
    const lies = k.restsAt(wreck);
    expect(lies).toBeLessThan(going);
    expect(lies).toBeCloseTo(k.groundAt(at.x, at.y) - k.sunk(wreck), 5);
    expect(k.sunk(wreck)).toBeGreaterThan(0.3);
    // Who was aboard is in the water, and swims over it.
    expect(k.aboard()).toBeUndefined();
    expect(k.swimming()).toBe(true);
    // Rummaged with E: what the hold had and the coins of the deck.
    const menu = k.actionsFor(wreck);
    expect(menu.find((o) => o.id === 'apri')?.label).toBe('Fruga');
    // What the boat's model did (its sails) is gone with it.
    expect(menu.some((o) => o.id.startsWith('modello:'))).toBe(false);
    const box = k.openContainer(wreck)!;
    const items = box.inv.slots.filter(Boolean).map((s) => s!.item);
    expect(items).toContain('item.moneta');
    expect(box.inv.slots.length).toBeGreaterThanOrEqual(12);
    // The save keeps it where it lies, with what it holds; the boat is gone for good.
    k.saveState();
    const st = JSON.parse(k.repo.working['world/state.json']);
    expect(st.vehicles ?? []).toEqual([]);
    expect(st.wrecks).toEqual([{ module: BOAT, vessel: origin, x: expect.closeTo(at.x, 3), y: expect.closeTo(at.y, 3), heading: expect.closeTo(heading, 3), water: true }]);
    expect(st.consumed).toContain(origin);
    expect(st.containers[wreckOrigin(origin)].inv.slots.filter(Boolean).length).toBe(items.length);
    const again = await Kernel.boot({ files: { ...k.repo.working }, store: memoryStore(), ai: new MockAiModels() });
    expect(again.ecs.query('vehicle')).toHaveLength(0);
    const back = again.ecs.query('wreck');
    expect(back).toHaveLength(1);
    expect(again.ecs.get(back[0], 'wreck').left).toBe(0);
    expect(again.ecs.get(back[0], 'form')).toMatchObject({ model: look.model, yaw: expect.closeTo(heading, 3) });
    expect(again.openContainer(back[0])!.inv.slots.filter(Boolean).map((s) => s!.item)).toEqual(items);
  }, 60_000);

  it('the effect «destroy» sinks a vehicle whatever its toughness; Lua cannot write the wreck nor mend what went down', async () => {
    const { k, boat, fire } = await harbour();
    expect(fire(-30)).toMatchObject({ left: HULL });
    k.applyEffects([{ type: 'destroy' }], boat);
    expect(k.ecs.alive.has(boat)).toBe(false);
    const [wreck] = k.ecs.query('wreck');
    expect(wreck).toBeDefined();
    // Nothing to strike any more.
    expect(fire(10)).toMatchObject({ left: -1, hull: -1 });
  }, 60_000);
});
