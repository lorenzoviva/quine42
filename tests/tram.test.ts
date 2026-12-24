// T737 (ADR-0410), C15 of the chain of the scales: the vehicle on rails, alone. `rail` beside `water`, `land` and `void`: a thing of the
// world whose module says it runs along the track of the rails of its world (src/kernel/track.ts) and nowhere else. First as data (the
// manifest, the keys of the helmsman on a track, the words that say a tram where the world has rails); then in a world born with the
// railway of reference: a tram put on the track rides a line of more than six places, the wanderer at its controls, through a junction:
// from the straight onto the wide arc of its curve (radius six: its bow turns a little at every step, never at an elbow) by the switch the
// helmsman's course turns; the switch is turned by hand too, and not under the wheels; the save keeps the tram and the switch.
import { describe, expect, it } from 'vitest';
import { Kernel, type Chunk } from '../src/kernel/kernel';
import { memoryStore } from '../src/kernel/repo';
import { MemoryChunks } from '../src/kernel/chunks';
import { MockAiModels } from '../src/kernel/ai/mock';
import { bundledFiles } from '../src/kernel/bundle';
import { LEVEL } from '../src/kernel/relief';
import { NO_WORK } from '../src/kernel/seatworks';
import { SWITCH_ACTION, pointAt, type TrackPiece } from '../src/kernel/track';
import { carries, RAIL_ACROSS, railOrders, toWorld, turnBetween, VEHICLE_LIMITS, VEHICLE_MEDIA, VEHICLE_WORDS, vehicleSpecErrors, vehicleSpecOf } from '../src/kernel/vehicle';
import { laysRails, repairVehicleClaims, vehicleClaimErrors, vehicleFor, vehicleMediumIn, worldMedia } from '../src/kernel/vehicleclaim';
import type { Action } from '../src/kernel/input';
import type { Manifest, TerrainDef } from '../src/kernel/types';
import { chunkInput } from '../src/render/terrain';
import { chunkArrays, inputSource } from '../src/render/terrainmesh';
import { planAll, withNets } from './reti-luoghi-criteri';
import { wateredFiles } from './idrografia-mondo';
import { TRAM, keyOf, railFiles, rideOf, withTram, type Ride } from './tram-criteri';

describe('il mezzo su rotaia, come dato (T737)', () => {
  it('`rail` è un mezzo del kernel: il manifest letto entro i limiti, nessuna casella lo porta (lo porta il suo binario)', () => {
    expect(VEHICLE_MEDIA).toContain('rail');
    const spec = vehicleSpecOf({ medium: 'rail', speed: 4, accel: 2, turn: 0.3 })!;
    // Its track turns it: what a manifest says of its turn does not count.
    expect(spec).toMatchObject({ medium: 'rail', speed: 4, accel: 2, turn: VEHICLE_LIMITS.turn[1], sail: 0 });
    expect(vehicleSpecErrors({ medium: 'rail', speed: 4 })).toEqual([]);
    expect(vehicleSpecErrors({ medium: 'rail', draught: 'deep' })).toHaveLength(1);
    expect(vehicleSpecErrors({ medium: 'rail', sail: 0.5 })).toHaveLength(1);
    const ground: TerrainDef = { name: 'erba', color: '#3f3', solid: false };
    expect(carries({ medium: 'rail', draught: 'shallow' }, ground)).toBe(false);
    expect(VEHICLE_WORDS.rail.take).toBe('Mettiti ai comandi');
    expect(VEHICLE_WORDS.rail.end).toMatch(/binario finisce/);
  });

  it('i tasti dicono dove andare, e un binario va in due versi: avanti, indietro, di traverso la via che il binario prende poco oltre', () => {
    const keys = (...on: string[]) => (a: string) => on.includes(a);
    const east = Math.PI / 2;
    expect(railOrders(keys(), east, { speed: 0 })).toEqual({ thrust: 0 });
    expect(railOrders(keys('right'), east, { speed: 0 })).toMatchObject({ thrust: 1, course: [1, 0] });
    expect(railOrders(keys('left'), east, { speed: 0 })).toMatchObject({ thrust: -1 });
    // A course half along the track is along it.
    expect(railOrders(keys('right', 'down'), east, { speed: 0 }).thrust).toBe(1);
    expect(Math.SQRT1_2).toBeGreaterThan(RAIL_ACROSS);
    // Across the track, at rest: nothing, unless the track leads that way a little on (the arc of a curve ahead, a branch astern).
    expect(railOrders(keys('down'), east, { speed: 0 }).thrust).toBe(0);
    expect(railOrders(keys('down'), east, { speed: 0 }, (ahead) => (ahead ? [[1, 0], [0, 1]] : [[-1, 0]])).thrust).toBe(1);
    expect(railOrders(keys('down'), east, { speed: 0 }, (ahead) => (ahead ? [[1, 0]] : [[-1, 0], [0, 1]])).thrust).toBe(-1);
    expect(railOrders(keys('up'), east, { speed: 0 }, (ahead) => (ahead ? [[1, 0], [0, 1]] : [[-1, 0]])).thrust).toBe(0);
    // Under way, a course across the track keeps the way it has: a curve is ridden through without changing keys.
    expect(railOrders(keys('down'), east, { speed: 2 }).thrust).toBe(1);
    expect(railOrders(keys('up'), east, { speed: -1 }).thrust).toBe(-1);
    // What is not a number is no bow: north-south.
    expect(railOrders(keys('down'), Number.NaN, { speed: 0 }).thrust).toBe(1);
  });

  it('ciò che sembra un mezzo su rotaia si guida, dove il mondo ha binari; altrove resta una cosa', () => {
    expect(worldMedia('plain')).toEqual(['water', 'land']);
    expect(worldMedia('plain', true)).toEqual(['rail', 'water', 'land']);
    expect(worldMedia('void', true)).toEqual(['rail', 'water', 'land', 'void']);
    const rails = worldMedia('plain', true);
    for (const name of ['Tram della Riviera', 'Vecchio treno merci', 'Locomotiva a vapore', 'Vagoncino', 'Carrello da miniera', 'Carrelli minerari', 'Funicolare del colle', 'Littorina', 'Steam locomotive', 'Old tramcar', 'Mine cart', 'Streetcar of the hill']) {
      expect(vehicleMediumIn(name, [], rails), name).toBe('rail');
      // In a world without rails nothing of it runs: it is a thing, as before (but a «mine cart», a cart of the road there).
      if (!/mine cart/i.test(name)) expect(vehicleMediumIn(name, []), name).toBeUndefined();
    }
    expect(vehicleMediumIn('Mine cart', [])).toBe('land');
    // What only looks like one says so, as every vehicle; and a word that begins like one is not one.
    for (const name of ['Relitto di un tram', 'Trenino giocattolo', 'Modellino di locomotiva', 'Tramezzo di legno', 'Trenodia', 'Pensilina del tram', 'Carrello della spesa', 'Carro del fieno', 'Barca']) expect(vehicleMediumIn(name, [], rails) === 'rail', name).toBe(false);
    expect(vehicleMediumIn('Carro del fieno', [], rails)).toBe('land');
    // What the kernel writes for one, and what the validator of a forged module asks.
    expect(vehicleFor('rail', {}, 'Tram')).toEqual({ medium: 'rail', speed: 4, accel: 1, turn: 2 });
    const tram = { id: 'object.tram', name: 'Tram della Riviera', kind: 'entity', appearance: { class: 'railcar' } } as unknown as Manifest;
    expect(vehicleClaimErrors(tram, rails).join()).toMatch(/su rotaia.*non ha vehicle/);
    expect(vehicleClaimErrors(tram)).toEqual([]);
    expect(vehicleClaimErrors({ ...tram, vehicle: vehicleFor('rail') } as Manifest, rails)).toEqual([]);
    // Of the class of the railcars (T770): a piece of furniture is a tile long.
    expect(vehicleClaimErrors({ ...tram, vehicle: vehicleFor('rail'), appearance: { class: 'furniture' } } as unknown as Manifest, rails).join()).toMatch(/appearance\.class "railcar"/);
    expect(vehicleClaimErrors({ ...tram, vehicle: vehicleFor('rail'), appearance: { class: 'building' } } as unknown as Manifest, rails).join()).toMatch(/si disegna come ciò che è/);
  });

  it('un universo posa binari se un suo tipo di rete ha una fascia di binario; la riparazione dà `vehicle` ai tram del Concilio solo lì', () => {
    expect(laysRails(bundledFiles)).toBe(false);
    const railed = withNets(bundledFiles, ['net.rail']);
    expect(laysRails(railed)).toBe(true);
    expect(laysRails(withNets(bundledFiles, ['net.road', 'net.street']))).toBe(false);
    const forged = JSON.stringify({ id: 'object.tram-riviera', name: 'Tram della Riviera', kind: 'entity', origin: 'agente', description: 'Un tram giallo.', appearance: { glyph: 'T', color: '#dd3', class: 'furniture' }, physics: { solid: true } });
    const path = 'modules/object.tram-riviera/manifest.json';
    expect(repairVehicleClaims({ ...bundledFiles, [path]: forged }).repaired).toEqual([]);
    const got = repairVehicleClaims({ ...railed, [path]: forged });
    expect(got.repaired).toEqual(['object.tram-riviera']);
    expect(JSON.parse(got.changes[path])).toMatchObject({ vehicle: { medium: 'rail', speed: 4, accel: 1, turn: 2 }, appearance: { class: 'railcar' } });
  });
});

/** A world born with the railway, the places of a ride planned, the tram on its track at the start of the ride and the wanderer aboard. */
async function tramWorld(seed = 42) {
  const store = memoryStore(), chunks = new MemoryChunks();
  const k = await Kernel.boot({ files: railFiles(seed), store, ai: new MockAiModels(), chunks });
  const ride = rideOf(k);
  if (!ride) throw new Error('nessuna corsa sul grafo');
  await planAll(k, ride.places);
  k.carpet()!.active = false;
  /** Ticks of the world, its places loaded as the wanderer goes, the middle of the carpet kept on the wanderer. */
  const settle = async (n: number, each?: () => void) => {
    for (let i = 0; i < n; i++) {
      k.tick(1 / 60);
      if (i % 10 === 0) await new Promise((r) => setTimeout(r, 0));
      const w = k.wandererPos(), c = k.carpet()!;
      (c.ox += w.x), (c.oy += w.y), (w.x = 0), (w.y = 0);
      each?.();
    }
  };
  /** Puts the wanderer at a point of the carpet, on the floor there. */
  const standAt = async (x: number, y: number) => {
    const p = k.wandererPos();
    Object.assign(k.carpet()!, { ox: x - p.x, oy: y - p.y });
    delete p.z;
    await settle(1);
  };
  const first = ride.points[0];
  await standAt(first.x + 0.5, first.y + 2.5);
  // The places around the start loaded again from their plans.
  for (let i = 0; i < 40 && ride.places.some(([cx, cy]) => Math.hypot(cx * 18 + 9 - first.x, cy * 18 + 9 - first.y) < 30 && k.chunks.get(`${cx},${cy}`)?.stage !== 'planned'); i++) await settle(10);
  const tram = k.spawnModuleEntity(k.modules.get(TRAM)!, first.x, first.y);
  k.ecs.get(tram, 'vehicle').heading = first.heading;
  const fc = k.ecs.get(tram, 'form');
  fc.yaw = first.heading;
  await k.forms.wait(fc.model, fc.seed, fc.tint);
  await settle(2);
  /** The wanderer beside the tram, at the gap of its side, climbs aboard from its menu («Sali»). */
  const board = async () => {
    const b = k.ecs.get(tram, 'pos');
    const [wx, wy] = toWorld(1.4, 0, k.ecs.get(tram, 'vehicle').heading);
    await standAt(b.x + wx, b.y + wy);
    await k.perform(tram, 'board');
    await settle(1);
  };
  const hold = async (keys: Action[], ticks: number, each?: () => void) => {
    for (const key of keys) k.input.setHeld(key, true);
    await settle(ticks, each);
    for (const key of keys) k.input.setHeld(key, false);
  };
  return { k, ride, tram, settle, standAt, board, hold, store, chunks };
}

/** The key that says the way a ride goes at one of its points. */
const keyAt = (ride: Ride, d: number): Action => {
  const h = ride.points[Math.min(ride.points.length - 1, Math.max(0, Math.round(d)))].heading;
  return keyOf(Math.sin(h), Math.cos(h));
};

describe('un tram sul binario, da soli (T737)', () => {
  it('percorre una linea di più di sei luoghi con una curva ampia e uno scambio, il viandante ai comandi; il salvataggio tiene il tram e lo scambio', async () => {
    const { k, ride, tram, settle, standAt, board, hold } = await tramWorld();
    expect(ride.through.length).toBeGreaterThanOrEqual(6);
    expect(k.faults.list()).toEqual([]);
    const pos = () => k.ecs.get(tram, 'pos') as { x: number; y: number };
    const heading = () => k.ecs.get(tram, 'vehicle').heading as number;
    // Put on its track: on the rails of the ride's first point, its bow along them.
    expect(k.railAt(tram)).toBeDefined();
    expect(Math.hypot(pos().x - ride.points[0].x, pos().y - ride.points[0].y)).toBeLessThan(1e-6);
    // Beside it: its menu offers to climb aboard; aboard, its controls, its brake, getting off.
    const b0 = pos();
    const [sx, sy] = toWorld(1.4, 0, heading());
    await standAt(b0.x + sx, b0.y + sy);
    expect(k.actionsFor(tram).map((o) => o.label)).toContain('Sali');
    await board();
    expect(k.aboard()).toBe(tram);
    expect(k.actionsFor(tram).map((o) => o.label)).toEqual(expect.arrayContaining(['Mettiti ai comandi', 'Togli il freno', 'Scendi']));
    await k.perform(tram, 'helm');
    expect(k.atHelm()).toBe(tram);
    const switched: Array<{ key: string; state: number }> = [];
    k.bus.on('track:switched', (e: { key: string; state: number }) => switched.push(e));
    // What every step is checked for: on the track of the ride, the bow turning a little at a time, the wanderer aboard.
    let last = heading(), sharpest = 0, onArc = 0, off = 0, fastest = 0;
    const places = new Set<string>();
    const each = () => {
      const p = pos();
      const at = ride.index.locate(p.x, p.y, { heading: heading(), reach: 0.05, layer: 'ground' });
      if (!at) off++;
      sharpest = Math.max(sharpest, Math.abs(turnBetween(last, heading())));
      last = heading();
      if (k.railAt(tram)?.arc) onArc++;
      fastest = Math.max(fastest, Math.abs(k.ecs.get(tram, 'vehicle').speed));
      places.add(`${Math.floor(p.x / 18)},${Math.floor(p.y / 18)}`);
      expect(k.aboard()).toBe(tram);
      expect(k.ecs.get(tram, 'vehicle').bumped).toBeFalsy();
    };
    const sw = ride.sw;
    const toSwitch = () => Math.hypot(pos().x - sw.x, pos().y - sw.y);
    // Along the straight toward the junction, the key of the way the track runs.
    const along = keyAt(ride, 0);
    for (let n = 0; n < 60 && toSwitch() > 3; n++) await hold([along], 30, each);
    expect(toSwitch()).toBeLessThanOrEqual(3.2);
    expect(k.switchesNear(sw.x, sw.y, 0.5)).toEqual([{ key: sw.key, x: sw.x, y: sw.y, state: 0, branches: sw.branches.length }]);
    // At the switch the course says the branch: the key of the way the arc leads. The driver sets the points from the cab.
    const [lx, ly] = ride.index.lead(sw, ride.branch);
    const turn = keyOf(lx, ly);
    expect(turn).not.toBe(along);
    const end = ride.points[ride.points.length - 1];
    const toEnd = () => Math.hypot(pos().x - end.x, pos().y - end.y);
    for (let n = 0; n < 120 && toEnd() > 1; n++) await hold([turn], 30, each);
    expect(toEnd()).toBeLessThanOrEqual(1.2);
    expect(switched).toEqual([{ key: sw.key, x: sw.x, y: sw.y, state: ride.branch }]);
    expect(k.switchesNear(sw.x, sw.y, 0.5)[0].state).toBe(ride.branch);
    // Never off the track; on the arc for as long as a quarter of a circle of radius six takes; never an elbow: at four tiles a second on a
    // radius of six the bow turns two thirds of a radian a second, a hundredth of a radian a step.
    expect(off).toBe(0);
    expect(onArc).toBeGreaterThan(100);
    expect(fastest).toBeCloseTo(4, 1);
    expect(sharpest).toBeLessThan((4 / 6 / 60) * 1.5);
    expect(sharpest).toBeGreaterThan((4 / 6 / 60) * 0.5);
    expect(places.size).toBeGreaterThanOrEqual(4);
    // No key: it rolls to a stop, on its track.
    await settle(240);
    expect(k.ecs.get(tram, 'vehicle').speed).toBe(0);
    const at = { ...pos() }, h = heading();
    expect(ride.index.locate(at.x, at.y, { reach: 0.05 })).toBeDefined();
    // The save: the tram of no place where it stands, the switch as it was left; a world opened again has both.
    k.saveState();
    const saved = JSON.parse(k.repo.working['world/state.json']);
    expect(saved.vehicles).toEqual([expect.objectContaining({ module: TRAM, x: expect.closeTo(at.x, 3), y: expect.closeTo(at.y, 3) })]);
    expect(saved.switches).toEqual({ [sw.key]: ride.branch });
    const again = await Kernel.boot({ files: { ...k.repo.working }, store: memoryStore(), ai: new MockAiModels(), chunks: new MemoryChunks() });
    const back = again.ecs.query('vehicle');
    expect(back).toHaveLength(1);
    expect(again.ecs.get(back[0], 'pos').x).toBeCloseTo(at.x, 3);
    expect(again.ecs.get(back[0], 'vehicle').heading).toBeCloseTo(h, 3);
    expect([...again.switchesTurned()]).toEqual([[sw.key, ride.branch]]);
    // Turned back by hand, from beside it: a switch as it lies by itself is not kept, and the save forgets it (found in the browser: the
    // field stayed in the file as one the kernel did not know, and the switch came back turned).
    await k.perform(tram, 'over');
    await standAt(sw.x + 0.5, sw.y + 1.5);
    for (let n = ride.branch; n < sw.branches.length; n++) expect(k.throwSwitchAt(Math.floor(sw.x), Math.floor(sw.y))).toBe(true);
    expect([...k.switchesTurned()]).toEqual([]);
    k.saveState();
    expect(JSON.parse(k.repo.working['world/state.json']).switches).toBeUndefined();
    const plain = await Kernel.boot({ files: { ...k.repo.working }, store: memoryStore(), ai: new MockAiModels(), chunks: new MemoryChunks() });
    expect([...plain.switchesTurned()]).toEqual([]);
  }, 900_000);

  it('lo scambio si gira a mano dal menu della casella, non sotto le ruote; senza timoniere `steer` sceglie il ramo; dove il binario finisce ci si ferma', async () => {
    const { k, ride, tram, settle, standAt, board } = await tramWorld();
    const sw = ride.sw;
    const stateOf = () => k.switchesNear(sw.x, sw.y, 0.5)[0].state;
    const col = Math.floor(sw.x), row = Math.floor(sw.y);
    // Beside the switch: its menu offers the turn, toward the way its next branch leads; turned, the next is the straight again.
    await standAt(sw.x + 0.5, sw.y + 1.5);
    const option = () => k.tileMenu(col, row).options.find((o) => o.id === `t:${SWITCH_ACTION}`);
    expect(option()).toMatchObject({ enabled: true });
    expect(option()!.label).toMatch(/^Gira lo scambio verso (nord|sud|est|ovest)$/);
    const said: string[] = [];
    k.bus.on('ui:message', (m: { text: string }) => said.push(m.text));
    await k.performMenu(`t:${SWITCH_ACTION}`, -1, col, row);
    expect(stateOf()).toBe(1);
    expect(said.at(-1)).toMatch(/^Giri lo scambio: ora porta verso /);
    expect(option()!.label).toBe(sw.branches.length === 2 ? 'Gira lo scambio dritto' : option()!.label);
    for (let n = stateOf(); n < sw.branches.length; n++) expect(k.throwSwitchAt(col, row)).toBe(true);
    expect(stateOf()).toBe(0);
    // The rails are drawn in the terrain of the places (their mesh as the worker makes it, from the copy of what it reads): sleepers and
    // rails where the place has its track, and another mesh when a switch turns (its blades, the board of its stand).
    const place = [...k.chunks.values()].find((c) => c.track && Math.floor((sw.x + 0.5) / 18) === c.cx && Math.floor((sw.y + 0.5) / 18) === c.cy)!;
    const drawn = () => chunkArrays(inputSource(structuredClone(chunkInput(k, place)))).solid?.position ?? new Float32Array(0);
    const straight = drawn();
    const kept = place.track;
    place.track = undefined;
    const bare = drawn().length;
    place.track = kept;
    expect(straight.length - bare).toBeGreaterThan(2000);
    expect([...straight].some(Number.isNaN)).toBe(false);
    expect(k.trackIn(place)!.switches.find((s) => s.x === sw.x && s.y === sw.y)).toMatchObject({ set: sw.branches[0].id, straight: true });
    expect(k.throwSwitchAt(col, row)).toBe(true);
    const turned = drawn();
    expect(k.trackIn(place)!.switches.find((s) => s.x === sw.x && s.y === sw.y)).toMatchObject({ set: sw.branches[1].id, straight: false });
    expect(Buffer.from(turned.buffer).equals(Buffer.from(straight.buffer))).toBe(false);
    for (let n = stateOf(); n < sw.branches.length; n++) expect(k.throwSwitchAt(col, row)).toBe(true);
    expect(Buffer.from(drawn().buffer).equals(Buffer.from(straight.buffer))).toBe(true);
    // No switch near: nothing to turn; too far from it: said.
    expect(k.throwSwitchAt(col + 40, row + 40)).toBe(false);
    expect(k.tileMenu(col + 40, row + 40).options.some((o) => o.id === `t:${SWITCH_ACTION}`)).toBe(false);
    // The tram on the switch: it does not turn under its wheels, and the menu says why.
    const tp = k.ecs.get(tram, 'pos'), tv = k.ecs.get(tram, 'vehicle');
    const before = ride.points[ride.toSwitch - 1];
    Object.assign(tp, { x: before.x, y: before.y });
    tv.heading = before.heading;
    k.ecs.get(tram, 'form').yaw = before.heading;
    await settle(2);
    expect(option()).toMatchObject({ enabled: false, reason: 'Lo scambio è occupato: qualcosa ci sta sopra.' });
    expect(k.throwSwitchAt(col, row)).toBe(false);
    expect(stateOf()).toBe(0);
    // Aboard and nobody at the controls: what a module asks of it. `steer` below zero is the branch to the right of its way, above zero to
    // the left; the switch turns with it. Here the arc turns off to one side of the straight.
    await board();
    expect(k.aboard()).toBe(tram);
    const ask = (o: Record<string, unknown>) => (k as unknown as { askVehicle(id: number, o: Record<string, unknown>): boolean }).askVehicle(tram, o);
    const [lx, ly] = ride.index.lead(sw, ride.branch);
    const side = Math.sign(turnBetween(before.heading, Math.atan2(lx, ly)));
    expect(ask({ anchored: false, thrust: 1, steer: side })).toBe(true);
    await settle(360);
    expect(stateOf()).toBe(ride.branch);
    expect(k.railAt(tram)!.piece).not.toBe(sw.branches[0].id);
    const p = k.ecs.get(tram, 'pos');
    expect(ride.index.locate(p.x, p.y, { reach: 0.05 })).toBeDefined();
    // The other way at the same switch: back before it, `steer` to the other side keeps the straight.
    Object.assign(tp, { x: before.x, y: before.y });
    tv.heading = before.heading;
    k.ecs.get(tram, 'form').yaw = before.heading;
    Object.assign(tv, { speed: 0 });
    await board();
    expect(ask({ anchored: false, thrust: 1, steer: -side })).toBe(true);
    await settle(240);
    expect(stateOf()).toBe(0);
    // Where its track ends it stops, and says it is stopped: here the track of every place but the two it stands between is taken away, as
    // where the places beyond are not loaded; astern, it reaches the end of what is left and stays there, on its track.
    const here = k.ecs.get(tram, 'pos');
    for (const ch of k.chunks.values()) if (Math.hypot(ch.cx * 18 + 9 - here.x, ch.cy * 18 + 9 - here.y) > 14) ch.track = undefined;
    expect(ask({ thrust: -1, steer: 0 })).toBe(true);
    for (let n = 0; n < 40 && !k.ecs.get(tram, 'vehicle').bumped; n++) await settle(30);
    expect(k.ecs.get(tram, 'vehicle').bumped).toBe(true);
    expect(k.ecs.get(tram, 'vehicle').speed).toBe(0);
    expect(k.railAt(tram)).toBeDefined();
  }, 900_000);

  it('in galleria: sul Far West il tram entra nello scavo coperto della ferrovia alla quota del binario, il viandante a bordo, e ne esce', async () => {
    // The Far West of the seed 1337 with the railway and the highroad of reference: the tunnels of the railway along x = −144 (tests/reti-opere.test.ts).
    const k = await Kernel.boot({ files: withTram(withNets(wateredFiles('true', 1337, 'western'), ['net.rail', 'net.road'])), store: memoryStore(), ai: new MockAiModels(), chunks: new MemoryChunks() });
    const places: Array<[number, number]> = [];
    for (let y = -7; y <= -3; y++) for (let x = -10; x <= -6; x++) places.push([x, y]);
    await planAll(k, places);
    const S = 18;
    const boreAt = (x: number, y: number): number | undefined => {
      const ch = k.chunks.get(`${Math.floor(x / S)},${Math.floor(y / S)}`) as Chunk | undefined;
      const i = (Math.floor(y) - Math.floor(y / S) * S) * S + (Math.floor(x) - Math.floor(x / S) * S);
      return ch?.works && ch.works.bore[i] !== NO_WORK ? ch.works.bore[i] : undefined;
    };
    // A straight of the track that runs on the ground and then into a bore: the tram starts on the ground, three tiles before the portal.
    let start: { piece: TrackPiece; s: number } | undefined;
    for (const ch of k.chunks.values())
      for (const p of (ch as Chunk).track?.pieces ?? []) {
        if (start || p.arc || p.layer !== 'ground' || p.len < 14) continue;
        let text = '';
        for (let s = 0.5; s < p.len; s++) text += boreAt(pointAt(p, s).x + 0.01, pointAt(p, s).y + 0.01) !== undefined ? 'B' : 'g';
        if (text.includes('gggB')) start = { piece: p, s: text.indexOf('gggB') + 0.5 };
      }
    expect(start, 'nessun rettilineo entra in una galleria').toBeDefined();
    k.carpet()!.active = false;
    const settle = async (n: number, each?: () => void) => {
      for (let i = 0; i < n; i++) {
        k.tick(1 / 60);
        if (i % 10 === 0) await new Promise((r) => setTimeout(r, 0));
        const w = k.wandererPos(), c = k.carpet()!;
        (c.ox += w.x), (c.oy += w.y), (w.x = 0), (w.y = 0);
        each?.();
      }
    };
    const standAt = async (x: number, y: number) => {
      const p = k.wandererPos();
      Object.assign(k.carpet()!, { ox: x - p.x, oy: y - p.y });
      delete p.z;
      await settle(1);
    };
    const t0 = pointAt(start!.piece, start!.s);
    await standAt(t0.x + 1.5, t0.y + 1.5);
    await settle(60);
    const tram = k.spawnModuleEntity(k.modules.get(TRAM)!, t0.x, t0.y);
    const heading = Math.atan2(t0.tx, t0.ty);
    k.ecs.get(tram, 'vehicle').heading = heading;
    const fc = k.ecs.get(tram, 'form');
    fc.yaw = heading;
    await k.forms.wait(fc.model, fc.seed, fc.tint);
    await settle(3);
    const [wx, wy] = toWorld(1.4, 0, heading);
    await standAt(t0.x + wx, t0.y + wy);
    await k.perform(tram, 'board');
    await settle(1);
    expect(k.aboard()).toBe(tram);
    await k.perform(tram, 'helm');
    let inBore = 0, deepest = 0;
    k.input.setHeld(keyOf(t0.tx, t0.ty), true);
    await settle(420, () => {
      const p = k.ecs.get(tram, 'pos');
      expect(k.aboard()).toBe(tram);
      expect(k.ecs.get(tram, 'vehicle').bumped).toBeFalsy();
      const bore = boreAt(p.x + 0.01, p.y + 0.01);
      if (bore === undefined) return;
      inBore++;
      // In the bore it stands at the level of its track (the highest under its length: within a level of the floor of the bore there), the
      // hill over it, and who is aboard on its floor, a fifth of a tile over that.
      const rests = k.restsAt(tram);
      expect(rests).toBeGreaterThanOrEqual(bore * LEVEL - 1e-6);
      expect(rests).toBeLessThanOrEqual((bore + 1) * LEVEL + 1e-6);
      expect(k.wandererPos().z).toBeCloseTo(rests + 0.2, 3);
      deepest = Math.max(deepest, k.groundAt(p.x, p.y) - rests);
    });
    k.input.setHeld(keyOf(t0.tx, t0.ty), false);
    expect(inBore).toBeGreaterThan(60);
    // More than a tile of hill over its floor: under the ground, not on it.
    expect(deepest).toBeGreaterThan(1);
    expect(k.faults.list()).toEqual([]);
  }, 900_000);
});
