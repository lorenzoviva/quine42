// T678: more vehicles in every universe, and those of its age. In the fourth run of the beta every library had 0-1 vehicles (neapolis only a
// sledge, where the author expected scooters and motorbikes) and the composer put one in a settlement one time in two. Now the setting of a world
// says its vehicles (`settingRides`: in a modern city scooters, motorbikes, bicycles, small cars; in an old age carts and wagons; on the water
// boats), the Genesis asks the Forge for them and the director of the library for those a world of before lacks; and the composer puts one in
// every settlement, two or three in the centres and on the wide streets, which the kernel parks along the road by its kerb, never on another,
// never cutting the way (rule 10). Offline, the local models only.

import { describe, expect, it } from 'vitest';
import { MockAiModels } from '../src/kernel/ai/mock';
import { bundledFiles } from '../src/kernel/bundle';
import { MemoryChunks } from '../src/kernel/chunks';
import { Kernel } from '../src/kernel/kernel';
import { libraryDeficits, orderDeficits, type LibraryState } from '../src/kernel/library';
import { memoryStore } from '../src/kernel/repo';
import { asksRide, GENESIS_RIDES, isRide, RIDES_FLOOR, ridesLacking, SETTING_RIDES, settingRides } from '../src/kernel/rides';
import { WORLD_THEMES } from '../src/kernel/themes';
import { prepareUniverse } from '../src/kernel/universes';
import { COUNCIL_ORIGINS, PLACE_RIDES, spotTiles, vehicleMediumIn, vehicleSpot } from '../src/kernel/vehicleclaim';
import { isRoad } from '../src/kernel/streets';
import { settles } from '../src/kernel/complex';
import { MAX_PARKED } from '../src/kernel/vehicle';
import type { FileMap } from '../src/kernel/types';
import { STRIPS } from '../src/kernel/worldnet';
import { leggiUniverso } from '../lab/banco/universi-cloud/strumenti/carica';
import { libraryRoundSteps } from '../src/kernel/libraryround';
import { LIBRARY_STEP } from '../src/kernel/deferred';
import { parseArgs } from '../tools/generazione/genera';
import { withNets } from './reti-luoghi-criteri';

const theme = (id: string) => WORLD_THEMES.find((t) => t.id === id)!.text;

describe('i mezzi di un’ambientazione (T678)', () => {
  it('ogni tema della Genesi ne ha, del suo tempo, mai su rotaia né in volo; uno scritto a mano uno suo su terra e uno sull’acqua', () => {
    for (const t of WORLD_THEMES) {
      const rides = SETTING_RIDES[t.id];
      expect(rides.length, t.id).toBeGreaterThanOrEqual(2);
      expect(rides.length, t.id).toBeLessThanOrEqual(RIDES_FLOOR);
      // What the Forge is asked begins with a noun the kernel knows for a vehicle of that medium: even the local models name it so.
      for (const r of rides) expect(vehicleMediumIn(r.request, [], ['water', 'land', 'void']), `${t.id} ${r.key}`).toBe(r.medium);
    }
    expect(settingRides(theme('moderno'), 'continent').map((r) => r.key)).toEqual(['scooter', 'motorbike', 'bicycle', 'car', 'bus', 'boat']);
    expect(settingRides(theme('medievale'), 'continent').map((r) => r.key)).toEqual(['cart', 'wagon', 'boat', 'coach']);
    // The seed's world (no theme of its own) is the medieval one; the void only in a world of the void.
    expect(settingRides(undefined, 'continent').map((r) => r.key)).toEqual(['cart', 'wagon', 'boat', 'coach']);
    expect(settingRides(theme('space'), 'continent').map((r) => r.key)).toEqual(['rover']);
    expect(settingRides(theme('space'), 'void').map((r) => r.key)).toEqual(['shuttle', 'rover']);
    expect(settingRides('un regno di pastori sulle colline', 'continent').map((r) => r.key)).toEqual(['own-land', 'own-water']);
  });

  it('la libreria ne ha uno quando un suo veicolo dello stesso mezzo ha quel nome; ciò che manca nell’ordine dell’ambientazione', () => {
    const modern = settingRides(theme('moderno'), 'continent');
    const lib = [
      { name: 'Slittino di legno con le stecche rosse', medium: 'land' as const },
      { name: 'Vecchio motorino del postino', medium: 'land' as const },
      { name: 'Moto da corsa', medium: 'land' as const },
      // A boat on land is not one; a motorbike's model is no motorbike (the library would not have it as a vehicle).
      { name: 'Barca', medium: 'land' as const },
    ];
    expect(ridesLacking(modern, lib)).toEqual(['bicycle', 'car', 'bus', 'boat']);
    expect(isRide(modern.find((r) => r.key === 'car')!, { name: 'Utilitaria bianca parcheggiata', medium: 'land' })).toBe(true);
    expect(isRide(modern.find((r) => r.key === 'scooter')!, { name: 'Motocicletta', medium: 'land' })).toBe(false);
    // A theme written by hand: any vehicle of the medium.
    const own = settingRides('un regno di pastori sulle colline', 'continent');
    expect(ridesLacking(own, [{ name: 'Carro del fieno', medium: 'land' }])).toEqual(['own-water']);
    // What the cast of the Genesis already asks for (the first words of the request), not an object whose request only names one later.
    expect(asksRide(modern[0], 'un motorino rosso del fornaio')).toBe(true);
    expect(asksRide(modern[3], 'un autista di taxi che conosce ogni scorciatoia')).toBe(false);
    expect(asksRide(own[1], 'una barca a remi dei pescatori', ['water', 'land'])).toBe(true);
  });

  it('il direttore della libreria li chiede finché la libreria ne ha meno di quanti l’ambientazione ne vuole, il più comune prima', () => {
    const state: LibraryState = {
      wanderers: [[0, 0]], lands: [], regions: 0, rolesUsed: [], roleInteriors: [], furniture: false, structures: {}, kinds: 9, kindsWanted: 8, items: 200, itemsWanted: 120, session: false, promises: [],
      rides: 1, ridesWanted: 5, ridesLacking: ['scooter', 'motorbike', 'bicycle', 'car', 'boat'], things: 3, thingsWanted: 12,
    };
    const asked = orderDeficits(libraryDeficits(state)).map((d) => d.key);
    expect(asked.filter((k) => k.startsWith('rides:'))).toEqual(['rides:scooter', 'rides:motorbike', 'rides:bicycle', 'rides:car', 'rides:boat']);
    // Before the things of the catalogue: the vehicles lack more.
    expect(asked.indexOf('rides:boat')).toBeLessThan(asked.indexOf('things:world'));
    expect(libraryDeficits({ ...state, rides: 5 }).some((d) => d.genre === 'rides')).toBe(false);
    expect(libraryDeficits({ ...state, ridesWanted: 0 }).some((d) => d.genre === 'rides')).toBe(false);
  });
});

describe('dove un veicolo parcheggia (T678, vehicleSpot)', () => {
  // A place of 12: a road of four rows (4-7) with a sidewalk on each side (rows 3 and 8), grass elsewhere, a lot in the top left corner.
  const S = 12;
  const street = (_c: number, r: number): 0 | 1 | 2 => (r >= 4 && r <= 7 ? 2 : r === 3 || r === 8 ? 1 : 0);
  const lot = (c: number, r: number) => c <= 3 && r <= 2;
  const ground = (taken: Set<number> = new Set()) => ({
    side: S,
    carries: () => true,
    walks: () => true,
    taken: (c: number, r: number) => lot(c, r) || taken.has(c + r * S) || c === 0 || r === 0 || c === S - 1 || r === S - 1,
    street,
    way: () => true,
  });

  it('sulla strada, lungo di essa e contro il marciapiede; il secondo accanto al primo, mai sopra', () => {
    const box: [number, number] = [0.5, 1];
    const a = vehicleSpot(ground(), box, [5, 9])!;
    // Its bow along the road (toward +x), on the road, by a kerb.
    expect(a.heading).toBeCloseTo(Math.PI / 2);
    const tiles = spotTiles(a, box, S);
    expect(tiles.every((i) => street(i % S, Math.floor(i / S)) === 2)).toBe(true);
    expect(tiles.some((i) => Math.floor(i / S) === 4 || Math.floor(i / S) === 7)).toBe(true);
    const b = vehicleSpot(ground(new Set(tiles)), box, [5, 9])!;
    expect(spotTiles(b, box, S).some((i) => tiles.includes(i))).toBe(false);
    expect(b.heading).toBeCloseTo(Math.PI / 2);
  });

  it('non taglia la via: dove l’unico passaggio è largo quanto lui non si mette', () => {
    // A lane one tile wide (row 5) between two walls: whatever stands on it parts the place.
    const lane = { side: S, carries: (_c: number, r: number) => r === 5, walks: (_c: number, r: number) => r === 5, way: (_c: number, r: number) => r === 5 };
    expect(vehicleSpot(lane, [0.5, 1])).toBeDefined();
    expect(vehicleSpot({ ...lane, taken: (c: number) => c === 0 || c === S - 1 }, [0.5, 1])).toBeUndefined();
  });
});

/** A world of the cloud as the pages load it, with the scooters and the motorbikes the Council forged for it (they wear the bench's motorino). */
function modernWithScooters(): FileMap {
  const files = prepareUniverse(leggiUniverso('lab/banco/universi-cloud/neapolis').files, bundledFiles).files;
  const ride = (id: string, name: string, model: string) => ({
    id, name, kind: 'entity', version: '0.1.0', description: `${name} parcheggiato a bordo strada`, origin: 'cartografo', logic: 'logic.lua',
    appearance: { glyph: 'm', color: '#d83a3a', model, class: 'furniture' }, physics: { solid: true, radius: 0.42, pushable: false },
    vehicle: { medium: 'land', speed: 5, accel: 2.5, turn: 1.6 }, actions: [], tags: ['metallo'],
  });
  const out: FileMap = { ...files };
  for (const m of [ride('obj.motorino-rosso', 'Motorino rosso', 'motorino'), ride('obj.moto-nera', 'Moto nera', 'motorino')]) {
    out[`modules/${m.id}/manifest.json`] = JSON.stringify(m, null, 2) + '\n';
    out[`modules/${m.id}/logic.lua`] = 'local M = {}\n\nreturn M\n';
  }
  return out;
}

/** The parts of the tiles one walks joined side by side, without `cut`: each still one part (the check of `vehicleSpot`, again). */
function wayKept(reach: Uint8Array, S: number, cut: ReadonlySet<number>): boolean {
  const label = (without: ReadonlySet<number>) => {
    const part = new Int32Array(S * S).fill(-1);
    let n = 0;
    for (let i = 0; i < S * S; i++) {
      if (!reach[i] || part[i] >= 0 || without.has(i)) continue;
      const queue = [i];
      part[i] = n;
      for (let q = 0; q < queue.length; q++) {
        const j = queue[q], c = j % S, r = Math.floor(j / S);
        for (const [dc, dr] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
          const nc = c + dc, nr = r + dr, k = nc + nr * S;
          if (nc < 0 || nr < 0 || nc >= S || nr >= S || !reach[k] || part[k] >= 0 || without.has(k)) continue;
          part[k] = n;
          queue.push(k);
        }
      }
      n++;
    }
    return part;
  };
  const before = label(new Set()), after = label(cut);
  const of = new Map<number, number>();
  for (let i = 0; i < S * S; i++) {
    if (after[i] < 0) continue;
    if (!of.has(before[i])) of.set(before[i], after[i]);
    else if (of.get(before[i]) !== after[i]) return false;
  }
  return true;
}

describe('i veicoli dei luoghi composti, nel kernel (T678)', () => {
  it('un luogo abitato di un mondo moderno con la libreria dei motorini ne ha, parcheggiati lungo la strada, uno per casella, e si guidano', async () => {
    const k = await Kernel.boot({ files: modernWithScooters(), store: memoryStore(), ai: new MockAiModels(), chunks: new MemoryChunks() });
    const S = k.config.chunkSize;
    const placed: Array<{ id: number; place: string }> = [];
    k.bus.on('vehicle:placed', (e: { id: number; place: string }) => placed.push(e));
    let settled = 0, settledWith = 0, two = 0;
    for (let cy = -3; cy <= 3; cy++)
      for (let cx = -3; cx <= 3; cx++) {
        await k.planAhead(cx, cy);
        const ch = k.chunks.get(`${cx},${cy}`)!;
        const plan = ch.plan;
        if (!plan?.layout || plan.block) continue;
        const rides = plan.objects.filter((o) => k.modules.get(o.module)?.manifest.vehicle);
        expect(rides.length, ch.key).toBeLessThanOrEqual(PLACE_RIDES);
        if (!settles(k.content.layouts[plan.layout]) || !k.ridesFor(ch).length) continue;
        settled++;
        if (rides.length) settledWith++;
        if (rides.length >= 2) two++;
      }
    // Every settlement where one can move has one (the author: «almeno uno in ogni luogo abitato»), many two or more.
    expect(settled).toBeGreaterThan(3);
    expect(settledWith).toBe(settled);
    expect(two).toBeGreaterThan(0);
    // Parked: in the world, at most `PLACE_RIDES` a place, never two on one tile, never on a lot, the way of the place whole, many on the road.
    expect(placed.length).toBeGreaterThan(3);
    expect(placed.length).toBeLessThanOrEqual(MAX_PARKED);
    let onRoad = 0;
    const byPlace = new Map<string, number[]>();
    for (const e of placed) byPlace.set(e.place, [...(byPlace.get(e.place) ?? []), e.id]);
    for (const [key, ids] of byPlace) {
      const ch = k.chunks.get(key)!;
      expect(ids.length, key).toBeLessThanOrEqual(PLACE_RIDES);
      const lots = new Set(ch.lots.flatMap((l) => [...l.floor, ...l.walls]));
      const cut = new Set<number>();
      for (const id of ids) {
        expect(COUNCIL_ORIGINS.has(k.modules.get(k.ecs.get(id, 'module').id)!.manifest.origin!)).toBe(true);
        const p = k.ecs.get(id, 'pos');
        const box = (k as any).vehicleBox(k.modules.get(k.ecs.get(id, 'module').id)!.manifest) as [number, number];
        const tiles = spotTiles({ x: p.x - ch.cx * S, y: p.y - ch.cy * S, heading: k.ecs.get(id, 'vehicle').heading }, box, S);
        for (const t of tiles) {
          expect(cut.has(t), `${key}: due veicoli sulla casella ${t}`).toBe(false);
          expect(lots.has(t), `${key}: un veicolo su un lotto`).toBe(false);
          cut.add(t);
        }
        const code = k.tileAt(Math.floor(p.x), Math.floor(p.y))!;
        if (isRoad(k.palette[code], code)) onRoad++;
      }
      if (ch.network) expect(wayKept(ch.network.reach, S, cut), `${key}: la via`).toBe(true);
    }
    expect(onRoad).toBeGreaterThan(0);
    // One of them is driven: beside it, «Sali» puts the wanderer in its saddle at the controls.
    const id = placed[0].id;
    const p = k.ecs.get(id, 'pos');
    k.carpet()!.active = false;
    const { ox, oy } = k.offset();
    const w = k.wandererPos();
    delete w.z;
    let near: [number, number] | undefined;
    for (const [dx, dy] of [[0, 1], [0, -1], [1, 0], [-1, 0], [1, 1], [-1, -1], [1, -1], [-1, 1]])
      if (!near && k.free(p.x + dx, p.y + dy, 0.3)) near = [p.x + dx, p.y + dy];
    Object.assign(w, { x: near![0] - ox, y: near![1] - oy });
    k.tick(1 / 60);
    expect(k.actionsFor(id)[0]).toMatchObject({ id: 'board', label: 'Sali' });
    await k.as(k.wanderer().id, () => k.perform(id, 'board'));
    expect(k.aboard()).toBe(id);
    expect(k.atHelm()).toBe(id);
  }, 240_000);
});

describe('la Genesi chiede i mezzi del suo tempo (T678)', () => {
  it('un mondo moderno nasce coi primi motorini, moto e biciclette, che si guidano; il resto lo chiede il direttore della libreria', async () => {
    const k = await Kernel.boot({ files: bundledFiles, store: memoryStore(), ai: new MockAiModels() });
    expect(await k.runGenesis(theme('moderno'))).toBe(true);
    // What runs on the rails of its line is beside them (T770, tests/treno-libreria.test.ts).
    const rides = [...k.modules.values()].filter((m) => m.manifest.vehicle && m.manifest.vehicle.medium !== 'rail' && COUNCIL_ORIGINS.has(m.manifest.origin ?? ''));
    expect(rides.map((m) => m.manifest.name).sort()).toEqual(['Bicicletta', 'Moto', 'Motorino']);
    expect(rides.every((m) => m.manifest.vehicle!.medium === 'land' && m.manifest.origin === 'genesi')).toBe(true);
    expect(rides.length).toBe(GENESIS_RIDES);
    const state = k.libraryState();
    expect(state).toMatchObject({ rides: 3, ridesWanted: 6, ridesLacking: ['car', 'bus', 'boat'] });
  }, 240_000);
});

/** The local models as the generator's queue: not offline (the director asks only with models). */
class Queue extends MockAiModels {
  readonly name = 'differita' as 'offline';
}

describe('dove si lascia un mezzo in città', () => {
  it('mai sui binari né sulla banchina di una sede, anche se la via del tram è una strada (T743); né su una strada maestra, dove si passa (T839), se non dove ha i suoi posti', async () => {
    const k = await Kernel.boot({ files: withNets(bundledFiles as Record<string, string>, ['net.road', 'net.street']), store: memoryStore(), ai: new MockAiModels(), chunks: new MemoryChunks() });
    const S = k.config.chunkSize;
    const strips = new Uint8Array(S * S), net = new Uint8Array(S * S).fill(1);
    const at = { road: 5 * S + 5, track: 6 * S + 5, platform: 7 * S + 5, main: 9 * S + 5, verge: 10 * S + 5, lay: 11 * S + 5 };
    strips[at.road] = STRIPS.indexOf('roadway') + 1;
    strips[at.track] = STRIPS.indexOf('track') + 1;
    strips[at.platform] = STRIPS.indexOf('platform') + 1;
    strips[at.main] = STRIPS.indexOf('roadway') + 1;
    strips[at.verge] = STRIPS.indexOf('verge') + 1;
    strips[at.lay] = STRIPS.indexOf('parking') + 1;
    net[at.main] = net[at.verge] = net[at.lay] = 2;
    const ch = { cx: 50, cy: 50, key: '50,50', lots: [], seat: { held: new Set(Object.values(at)), strips, net, nets: ['net.street', 'net.road'] } };
    const ground = (k as unknown as { parkingGround(c: typeof ch, spec: { medium: string }, code: () => string): { taken(c: number, r: number): boolean } }).parkingGround(ch, { medium: 'land' }, () => 'p');
    const taken = (i: number) => ground.taken(i % S, Math.floor(i / S));
    expect([taken(at.road), taken(at.track), taken(at.platform)]).toEqual([false, true, true]);
    expect([taken(at.main), taken(at.verge), taken(at.lay)]).toEqual([true, true, false]);
  });
});

describe('il generatore chiede solo i mezzi (T678, --rigenera libreria --generi rides)', () => {
  it('i passi del direttore dei soli mezzi che mancano, senza i quattro passi del giro; scritti, la libreria li ha', async () => {
    expect(parseArgs(['neapolis', '--rigenera', 'libreria', '--generi', 'rides', '--giro', 'mezzi'], 'H:/x')).toMatchObject({ mode: 'libreria', generi: ['rides'], giro: 'mezzi' });
    expect(parseArgs(['neapolis', '--rigenera', 'libreria', '--generi', 'veicoli'], 'H:/x')).toMatch(/generi: uno o più/);
    expect(parseArgs(['neapolis', '--rigenera', 'modelli', '--generi', 'rides'], 'H:/x')).toMatch(/opzione sconosciuta/);
    const k = await Kernel.boot({ files: bundledFiles, store: memoryStore(), ai: new Queue() });
    expect(k.libraryState()).toMatchObject({ rides: 0, ridesWanted: 4, ridesLacking: ['cart', 'wagon', 'boat', 'coach'] });
    const ids: string[] = [];
    for await (const s of libraryRoundSteps(k, { genres: ['rides'] }, new Set())) {
      ids.push(s.id);
      expect(await s.run()).toBe(true);
    }
    expect(ids).toEqual([`${LIBRARY_STEP}rides:cart`, `${LIBRARY_STEP}rides:wagon`, `${LIBRARY_STEP}rides:boat`, `${LIBRARY_STEP}rides:coach`]);
    expect(k.libraryState()).toMatchObject({ rides: 4, ridesLacking: [] });
    const made = [...k.modules.values()].filter((m) => m.manifest.vehicle && COUNCIL_ORIGINS.has(m.manifest.origin ?? ''));
    expect(made.map((m) => `${m.manifest.name} ${m.manifest.vehicle!.medium}`).sort()).toEqual(['Barca water', 'Carretto land', 'Carro land', 'Diligenza land']);
    // What carries people along the main roads is one of the world's own from now on (T839), no more the seed's.
    expect((k as unknown as { lineRide(): string | undefined }).lineRide()).toBe(made.find((m) => m.manifest.name === 'Diligenza')!.manifest.id);
  }, 240_000);
});
