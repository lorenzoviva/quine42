// What goes by land, in the world (T833, ADR-0453): a vehicle of each kind without a model of its own wears the seed's, is boarded from beside its tail, carries who drives it seated inside,
// goes where the keys say however the camera is turned, and is left beside; the real ones of the three worlds of T743 (`fixtures/mezzi-t743.json`, read of them once) are vehicles of their
// class from the first opening; a street parks a car and a lane does not; in a game of many who drives and who looks see the same car.

import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { bundledFiles } from '../src/kernel/bundle';
import type { Kernel } from '../src/kernel/kernel';
import type { FileMap, Manifest } from '../src/kernel/types';
import { helmCourse, turnBetween, vehicleSpecOf } from '../src/kernel/vehicle';
import { SessionServer } from '../src/session/server';
import type { ThinClient } from '../src/session/thin';
import { LAND_KINDS, LANDCRAFT, TILE, type LandKind } from '../src/mj/classes';
import { SEED_LANDCRAFT } from '../src/kernel/landcraft';
import { boot, clearField } from './carriers';
import { ask, avatarOf, DT, run, thin } from './fleet';
import { SAID } from './strade';

const idOf = (kind: LandKind) => `obj.prova-${kind}`;
const inner = (k: Kernel) =>
  k as unknown as {
    placeVehicle(ch: unknown, m: unknown, spec: unknown, origin: string, near?: number): number | undefined;
    hullAway(id: number, x: number, y: number): number;
    vehicleBox(m: Manifest): [number, number];
    axleOf(id: number): number;
  };

/** A vehicle of the Council of a kind, whose model the Sculptor has not made yet. */
const ride = (kind: LandKind) => ({
  id: idOf(kind),
  name: `Mezzo di prova ${kind}`,
  kind: 'entity',
  origin: 'agente',
  description: 'Un mezzo per le prove.',
  appearance: { glyph: 'M', color: '#888888', look: 'x', model: `obj-prova-${kind}`, class: 'landcraft' },
  physics: { solid: true, radius: 0.4, pushable: false },
  vehicle: { medium: 'land', kind, ...SAID[kind] },
});
const withModules = (list: Array<Record<string, unknown>>, files: FileMap = bundledFiles): FileMap => ({ ...files, ...Object.fromEntries(list.map((m) => [`modules/${m.id}/manifest.json`, JSON.stringify(m, null, 1)])) });

/** The seed alone, the places around its first laid and flattened: open ground as far as a car goes in some seconds, nothing on it but the wanderer. */
async function plain(files: FileMap): Promise<{ k: Kernel; middle: { x: number; y: number }; stand(x: number, y: number): void; ground: string; wall: string }> {
  const k = await boot(files);
  k.carpet()!.active = false;
  const S = k.config.chunkSize;
  for (let y = -1; y <= 1; y++) for (let x = -1; x <= 1; x++) await k.planAhead(x, y);
  const ground = 'g', wall = 'q';
  for (let y = -S; y < 2 * S; y++) for (let x = -S; x < 2 * S; x++) k.setTile(x, y, ground);
  for (const id of k.ecs.query('pos')) if (id !== k.wandererEntity && !k.ecs.has(id, 'player')) k.ecs.destroy(id);
  const stand = (x: number, y: number) => {
    const p = k.wandererPos();
    delete p.z;
    Object.assign(k.carpet()!, { ox: x - p.x, oy: y - p.y });
    k.tick(DT);
  };
  const middle = { x: S / 2, y: S / 2 };
  stand(middle.x, middle.y + 6);
  return { k, middle, stand, ground, wall };
}

/** Puts a vehicle down with its bow at a heading, its form ready. */
async function park(k: Kernel, module: string, x: number, y: number, heading: number): Promise<number> {
  const id = k.spawnModuleEntity(k.modules.get(module)!, x, y);
  k.ecs.get(id, 'vehicle').heading = heading;
  const f = k.ecs.get(id, 'form');
  f.yaw = heading;
  await k.forms.wait(f.model, f.seed, f.tint);
  k.tick(DT);
  return id;
}
const hold = (k: Kernel, keys: Array<'up' | 'down' | 'left' | 'right'>, s: number) => {
  for (const key of keys) k.input.setHeld(key, true);
  for (let i = 0; i < s * 60; i++) k.tick(DT);
  for (const key of keys) k.input.setHeld(key, false);
};

describe('un mezzo di terra nel mondo', () => {
  it.each(LAND_KINDS.map((x) => [x]))('%s: veste il suo generico, si sale dal fianco della coda, chi guida ci sta seduto, va dove dice il tasto a ogni giro di camera, si scende accanto', async (kind) => {
    const { k, middle, stand } = await plain(withModules([ride(kind)]));
    const [w, l, h] = LANDCRAFT[kind].tiles, how = LANDCRAFT[kind].ride;
    const id = await park(k, idOf(kind), middle.x, middle.y, 0);
    expect(k.ecs.get(id, 'form')).toMatchObject({ model: SEED_LANDCRAFT[kind]!.model, wanted: `obj-prova-${kind}` });
    expect(inner(k).vehicleBox(k.modules.get(idOf(kind))!.manifest)).toEqual([w, l]);
    // As large as its kind: a point by its bow is a step from it, whatever its middle.
    expect(inner(k).hullAway(id, middle.x, middle.y + l / 2 - 0.5)).toBe(0);
    expect(inner(k).hullAway(id, middle.x + w / 2 + 1, middle.y + l / 2 - 0.5)).toBeLessThan(1.6);
    // From beside its tail.
    stand(middle.x + w / 2 + 0.8, middle.y - l / 2 + 0.4);
    expect(k.actionsFor(id)[0]).toMatchObject({ id: 'board', label: how === 'afoot' ? 'Prendi le stanghe' : 'Sali' });
    await k.perform(id, 'board');
    expect(k.atHelm(), kind).toBe(id);
    const sits = k.postureOf(k.wandererEntity);
    expect(sits.kind).toBe(how === 'astride' ? 'straddle' : 'drive');
    expect(sits.yaw).toBeCloseTo(k.ecs.get(id, 'vehicle').heading, 6);
    // Inside it: the seat over the ground, the head (1.2 tiles over it) under the top of the box; who pushes is on their feet.
    const ground = k.groundAt(k.ecs.get(id, 'pos').x, k.ecs.get(id, 'pos').y), seat = k.wandererPos().z! + sits.up - ground;
    if (how === 'afoot') expect(sits).toMatchObject({ seated: false });
    else {
      expect(sits.seated).toBe(true);
      expect(seat).toBeGreaterThan(0.2);
      if (how === 'inside') expect(seat + 1.15).toBeLessThan(h);
      expect(inner(k).hullAway(id, k.wandererCarpet().x, k.wandererCarpet().y)).toBe(0);
    }
    // The four keys, the camera turned a quarter more each time: it ends going there, bow first.
    const speed = SAID[kind].speed, s = speed < 2 ? 14 : l >= 6 ? 10 : speed < 5 ? 8 : 5;
    for (const [i, key] of (['right', 'up', 'left', 'down'] as const).entries()) {
      const at = { ...k.ecs.get(id, 'pos') };
      k.input.setHeld(key, true);
      const course = helmCourse((a) => k.input.isHeld(a))!;
      k.input.setHeld(key, false);
      hold(k, [key], s);
      const v = k.ecs.get(id, 'vehicle'), p = k.ecs.get(id, 'pos');
      const said = `${kind} «${key}», camera ${i}: ${JSON.stringify({ at, p, heading: v.heading, course, speed: v.speed })}`;
      expect((p.x - at.x) * Math.sin(course) + (p.y - at.y) * Math.cos(course), said).toBeGreaterThan(0.5);
      expect(Math.abs(turnBetween(v.heading, course)), said).toBeLessThan(0.35);
      // Back to the middle for the next, still.
      Object.assign(p, { x: middle.x, y: middle.y });
      Object.assign(v, { speed: 0, turn: 0, thrust: 0, steer: 0 });
      k.input.rotate(1);
      k.tick(DT);
    }
    expect(k.atHelm()).toBe(id);
    await k.perform(id, 'over');
    expect(k.atHelm()).toBeUndefined();
    expect(k.carrierOf(k.wandererEntity)).toBeUndefined();
    const off = k.wandererCarpet();
    expect(inner(k).hullAway(id, off.x, off.y)).toBeGreaterThan(0.1);
    expect(inner(k).hullAway(id, off.x, off.y)).toBeLessThan(2.5);
    expect(k.postureOf(k.wandererEntity).kind).toBe('stand');
  }, 120_000);

  it('l’impronta vera urta: contro un muro si ferma col muso, detto; e un mezzo rimasto a metà in un muro (un salvataggio di prima) ne esce, mai attraverso', async () => {
    const { k, middle, stand, wall } = await plain(withModules([ride('car')]));
    const said: string[] = [];
    k.bus.on('ui:message', (m: { text: string }) => said.push(m.text));
    const car = await park(k, idOf('car'), middle.x, middle.y, Math.PI / 2);
    for (let y = -4; y <= 4; y++) for (let x = 9; x <= 11; x++) k.setTile(Math.floor(middle.x) + x, Math.floor(middle.y) + y, wall);
    stand(middle.x, middle.y + 1.7);
    await k.perform(car, 'board');
    hold(k, ['right'], 4);
    const p = k.ecs.get(car, 'pos'), nose = p.x + LANDCRAFT.car.tiles[1] / 2;
    expect(nose).toBeLessThan(Math.floor(middle.x) + 9.1);
    expect(nose).toBeGreaterThan(Math.floor(middle.x) + 8.4);
    expect(said).toContain('Le ruote urtano e si fermano.');
    // Left half a tile in the wall, as a save made when it was a tile long would: out of it, back; never further in.
    p.x += 0.6;
    k.tick(DT);
    const stuck = p.x;
    hold(k, ['right'], 1);
    expect(p.x).toBeLessThan(stuck + 0.3);
    hold(k, ['left'], 3);
    expect(p.x).toBeLessThan(stuck - 1.5);
  }, 120_000);
});

/** The real vehicles of T743, each with its code and the model the Sculptor made of it as a piece of furniture. */
const T743 = JSON.parse(readFileSync(new URL('./fixtures/mezzi-t743.json', import.meta.url), 'utf8')) as Record<string, { world: string; manifest: Manifest; logic: string; entry: Record<string, unknown>; xml: string }>;
function worldOfT743(): FileMap {
  const index = JSON.parse(bundledFiles['models/index.json']!), files: Record<string, string> = { ...bundledFiles };
  for (const [id, { manifest, logic, entry, xml }] of Object.entries(T743)) {
    files[`modules/${id}/manifest.json`] = JSON.stringify(manifest, null, 2);
    files[`modules/${id}/logic.lua`] = logic;
    files[`models/${manifest.appearance!.model}.xml`] = xml;
    index[manifest.appearance!.model!] = entry;
  }
  // A thing of the world that hears of every vehicle one gets on and does not look at whose it is (the steamboat of `orichalcum`).
  files['modules/obj.battello/manifest.json'] = JSON.stringify({ id: 'obj.battello', name: 'Cartello del battello', kind: 'entity', origin: 'genesi', logic: 'logic.lua', events: ['vehicle:boarded'], appearance: { glyph: 'b', color: '#445566', class: 'object' }, physics: { solid: false } });
  files['modules/obj.battello/logic.lua'] = 'local M = {}\nfunction M.on_event(name, data)\n  world.vehicle_set(data.target, { power = 0, anchored = true })\nend\nreturn M\n';
  files['models/index.json'] = JSON.stringify(index, null, 1);
  return files;
}

describe('un mondo di T743 aperto coi generici', () => {
  const KIND: Record<string, LandKind> = { 'obj.utilitaria-parcheggiata-': 'car', 'obj.bicicletta-da-citta-sul-': 'bicycle', 'obj.carrozza-di-citta-con-le': 'carriage', 'obj.carro-del-fieno': 'cart', 'obj.carretto-a-mano': 'handcart' };

  it('ogni mezzo prende classe, genere e misura in un commit, veste il generico del suo genere e si guida; il suo modello lo si chiede allo Scultore; quando c’è, lo veste', async () => {
    const { k, middle, stand } = await plain(worldOfT743());
    expect(k.repo.log().some((c) => c.message.startsWith('riparazione:') && c.message.includes('si disegnano come mezzi'))).toBe(true);
    const asked = k.sculpting.missing(true);
    for (const [id, kind] of Object.entries(KIND)) {
      const man = k.modules.get(id)!.manifest;
      expect(man.vehicle, id).toMatchObject({ medium: 'land', kind });
      expect(man.appearance, id).toMatchObject({ class: 'landcraft' });
      expect(man.appearance, id).not.toHaveProperty('taglia');
      expect(k.landStandIn(man), id).toBe(SEED_LANDCRAFT[kind]!.model);
      expect(asked.find((r) => r.id === man.appearance!.model), id).toMatchObject({ classe: 'landcraft', land: { kind, like: SEED_LANDCRAFT[kind]!.model } });
      expect(asked.find((r) => r.id === man.appearance!.model), id).not.toHaveProperty('taglia');
    }
    // The car and the carriage, driven at once.
    for (const id of ['obj.utilitaria-parcheggiata-', 'obj.carrozza-di-citta-con-le']) {
      const car = await park(k, id, middle.x, middle.y, 0);
      expect(k.ecs.get(car, 'form').model).toBe(SEED_LANDCRAFT[KIND[id]]!.model);
      stand(middle.x + 1.8, middle.y);
      await k.perform(car, 'board');
      expect(k.atHelm(), id).toBe(car);
      for (let i = 0; i < 20; i++) k.tick(DT);
      // Whoever else hears of it does not brake it: its own code alone, and who drives it, say how it goes.
      expect(k.ecs.get(car, 'vehicle'), id).toMatchObject({ anchored: false, power: 1 });
      const y = k.ecs.get(car, 'pos').y;
      hold(k, ['down'], 3);
      expect(k.ecs.get(car, 'pos').y - y, id).toBeGreaterThan(4);
      await k.perform(car, 'over');
      k.ecs.destroy(car);
      k.tick(DT);
    }
    // Its own model of the class, once the Sculptor has made it: it is no longer asked for, and the next is born with it.
    const own = k.modules.get('obj.utilitaria-parcheggiata-')!.manifest.appearance!.model!;
    expect(k.addModel(own, bundledFiles['models/landcraft-car.xml']!, { class: 'landcraft', name: 'Utilitaria', author: 'prova' }, 'scultore: prova')).toBe(true);
    expect(k.sculpting.missing(true).some((r) => r.id === own)).toBe(false);
    expect(k.ecs.get(await park(k, 'obj.utilitaria-parcheggiata-', middle.x, middle.y, 0), 'form').model).toBe(own);
  }, 180_000);

  it('in una strada di città un’auto parcheggia lungo la via e lascia passare; in un vicolo non nasce, e la bicicletta sì; il secondo non sta sul primo', async () => {
    const path = 'modules/world.terrain/manifest.json', terrain = JSON.parse(bundledFiles[path]!);
    Object.assign(terrain.tiles, { S: { id: 'road', name: 'strada', color: '#777777', solid: false }, M: { id: 'sidewalk', name: 'marciapiede', color: '#aaaaaa', solid: false } });
    const { k, wall } = await plain({ ...withModules([ride('car'), ride('bicycle')]), [path]: JSON.stringify(terrain) });
    const S = k.config.chunkSize, ch = k.chunks.get('0,0')!;
    Object.assign(ch, { lots: [], blockLot: undefined, seat: undefined, network: undefined });
    /** Walls everywhere but a street along y, its sidewalks and its road so wide, from a column. */
    const draw = (x0: number, walk: number, road: number) => {
      for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) k.setTile(x, y, x < x0 || x >= x0 + 2 * walk + road ? wall : x < x0 + walk || x >= x0 + walk + road ? 'M' : 'S');
      k.tick(DT);
    };
    const put = (kind: LandKind, origin: string) => ((m) => inner(k).placeVehicle(ch, m, vehicleSpecOf(m.manifest.vehicle), origin))(k.modules.get(idOf(kind))!);
    draw(5, 2, 4);
    const cars = [put('car', 'prova#1'), put('car', 'prova#2')];
    for (const [n, id] of cars.entries()) {
      expect(id, `auto ${n}`).toBeDefined();
      const p = k.ecs.get(id!, 'pos'), v = k.ecs.get(id!, 'vehicle');
      expect(Math.abs(Math.sin(v.heading)), 'lungo la via').toBeLessThan(1e-9);
      // Two wheels on the sidewalk, two and a half tiles of road beside it.
      expect(Math.min(Math.abs(p.x - 7.5), Math.abs(p.x - 10.5)), `auto ${n} a ${p.x}`).toBeLessThan(1e-9);
    }
    const [a, b] = cars.map((id) => k.ecs.get(id!, 'pos'));
    expect(Math.abs(a.y - b.y) >= 4 || Math.abs(a.x - b.x) >= 2).toBe(true);
    for (const id of cars) k.ecs.destroy(id!);
    draw(7, 1, 2);
    expect(put('car', 'prova#3')).toBeUndefined();
    expect(put('bicycle', 'prova#4')).toBeDefined();
  }, 120_000);
});

describe('in molti', () => {
  it('Anna guida un’auto e Bruno guarda: la stessa auto allo stesso posto anche in curva, Anna seduta dentro; Bruno sale su un autobus dal fianco della coda', async () => {
    const cfg = JSON.parse(bundledFiles['universe.json']!);
    const k = await boot({ ...withModules([ride('car'), ride('bus')]), 'universe.json': JSON.stringify({ ...cfg, game: { ...cfg.game, mode: 'multiplayer', death: 3 } }, null, 2) });
    k.carpet()!.active = false;
    const server = new SessionServer(k);
    const anna = await thin(server, 'anna', 'Anna'), bruno = await thin(server, 'bruno', 'Bruno');
    const all: ThinClient[] = [anna, bruno];
    const { x0, y0 } = clearField(k);
    const put = (id: string, x: number, y: number) => {
      k.as(id, () => {
        const p = k.wandererPos();
        delete p.z;
        Object.assign(k.carpet()!, { ox: x - p.x, oy: y - p.y });
      });
      k.tick(DT);
      k.bus.emit('wanderer:pushed', { id });
    };
    put('anna', x0 + 3, y0 + 4.4);
    put('bruno', x0 + 3, y0 + 8.5);
    const car = await park(k, idOf('car'), x0 + 3, y0 + 2.5, Math.PI / 2);
    run(server, all, 20);
    const mirrored = (c: ThinClient, kind: LandKind) => c.k.ecs.query('module').find((e) => c.k.ecs.get(e, 'module').id === idOf(kind))!;
    const ready = async (c: ThinClient, kind: LandKind) => ((f) => c.k.forms.wait(f.model, f.seed, f.tint))(c.k.ecs.get(mirrored(c, kind), 'form'));
    for (const c of all) await ready(c, 'car');
    run(server, all, 20);
    // The kind reaches the client with the few fields of its vehicle: it swings round the same axle.
    expect(bruno.k.modules.get(idOf('car'))!.manifest.vehicle).toMatchObject({ medium: 'land', kind: 'car' });
    expect(inner(bruno.k).axleOf(mirrored(bruno, 'car'))).toBeCloseTo(inner(k).axleOf(car), 2);
    await ask(server, all, anna.k.perform(mirrored(anna, 'car'), 'board'));
    expect(k.ecs.get(car, 'vehicle').helm).toBe('anna');
    run(server, all, 10);
    // Right along the field, then down round a corner: where each has it, at every frame.
    let worst = 0, turned = 0;
    const watch = () => {
      const p = k.ecs.get(car, 'pos'), h = k.ecs.get(car, 'vehicle').heading;
      for (const c of all) {
        const q = c.k.vehiclePose(mirrored(c, 'car'))!;
        worst = Math.max(worst, Math.hypot(q.x - p.x, q.y - p.y));
        turned = Math.max(turned, Math.abs(turnBetween(q.heading, h)));
      }
    };
    anna.k.input.setHeld('right', true);
    run(server, all, 75, watch);
    anna.k.input.setHeld('right', false);
    anna.k.input.setHeld('down', true);
    run(server, all, 60, watch);
    anna.k.input.setHeld('down', false);
    const p = k.ecs.get(car, 'pos');
    expect(p.x).toBeGreaterThan(x0 + 5);
    expect(p.y).toBeGreaterThan(y0 + 3.5);
    expect(worst).toBeLessThan(1);
    expect(turned).toBeLessThan(0.4);
    // It stops, and everybody has it where it is.
    run(server, all, 60);
    worst = 0;
    watch();
    expect(worst).toBeLessThan(0.05);
    // In Bruno's eyes Anna sits inside it, at the wheel.
    const seen = avatarOf(bruno, 'anna'), body = bruno.k.ecs.get(seen, 'pos');
    expect(bruno.k.postureOf(seen)).toMatchObject({ kind: 'drive', seated: true });
    expect(inner(bruno.k).hullAway(mirrored(bruno, 'car'), body.x, body.y)).toBe(0);
    await ask(server, all, anna.k.perform(mirrored(anna, 'car'), 'over'));
    k.ecs.destroy(car);
    // A bus, its tail beside Bruno and its middle four tiles away: his client offers it, the server lets him on.
    const bus = await park(k, idOf('bus'), x0 + 8, y0 + 3, Math.PI / 2);
    run(server, all, 20);
    await ready(bruno, 'bus');
    put('bruno', x0 + 4.6, y0 + 5.3);
    run(server, all, 20);
    expect(Math.hypot(4.6 - 8, 5.3 - 3)).toBeGreaterThan(3);
    expect(bruno.k.actionsFor(mirrored(bruno, 'bus')).map((o) => o.id)).toContain('board');
    await ask(server, all, bruno.k.perform(mirrored(bruno, 'bus'), 'board'));
    expect(k.as('bruno', () => k.aboard())).toBe(bus);
    // From across the field, no.
    put('anna', x0 + 14.5, y0 + 9);
    run(server, all, 10);
    expect(anna.k.actionsFor(mirrored(anna, 'bus')).map((o) => o.id)).not.toContain('board');
    expect(TILE).toBe(20);
  }, 180_000);
});
