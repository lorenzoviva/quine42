// T512: the motorino of `neapolis` is driven. In the second run of the beta (26/11) «Monta e accendi» gave only a message and a state of speed:
// the scooter stayed parked, a thing that looks like a vehicle and does not move (ADR-0244). It escaped for two reasons: its name is not among
// the words that say a vehicle (`vehicleMediumIn`), and it is written by hand for the kernel's bench (`lab/banco/universi-cloud`), with no
// origin, so the repair of T487 left it. Now the words of what rolls on its own wheels say land, the repair gives the bench's few their
// `vehicle` (`BENCH_RIDES`), the bench says it from now on; and since nowhere on its narrow form may a body stand, who rides it sits in its
// saddle, carried by it with the primitive of T511, at the controls: the keys drive it, the rider goes with it, «Scendi» puts them beside it.

import { describe, expect, it } from 'vitest';
import { Kernel } from '../src/kernel/kernel';
import { MockAiModels } from '../src/kernel/ai/mock';
import { memoryStore } from '../src/kernel/repo';
import { BENCH_RIDES, repairVehicleClaims, vehicleMediumIn } from '../src/kernel/vehicleclaim';
import { leggi, UNIVERSI } from '../lab/banco/universi-cloud/strumenti/cloud';
import { negozioMappe } from '../lab/banco/universi-cloud/strumenti/carica';
import type { FileMap } from '../src/kernel/types';

const MOTORINO = 'obj.motorino';
const PATH = `modules/${MOTORINO}/manifest.json`;

/** `neapolis` as the copies installed before T512 have it (the copy of the second run): the motorino without vehicle, mounted by its Lua. */
function copyBefore(): FileMap {
  const { files } = leggi(UNIVERSI.find((u) => u.nome === 'neapolis')!);
  const m = JSON.parse(files[PATH]);
  expect(m.vehicle).toBeDefined();
  delete m.vehicle;
  m.actions = [{ id: 'monta', label: 'Monta e accendi' }, { id: 'smonta', label: 'Scendi dal motorino' }, ...m.actions];
  return { ...files, [PATH]: JSON.stringify(m, null, 2) + '\n' };
}

describe('the words of what rolls on its own wheels (T512)', () => {
  it('say land: a motorino, a scooter, a bicycle, a car; not a model of one, not an engine, not what runs on rails', () => {
    for (const name of ['Motorino', 'Vecchio motorino del postino', 'Scooter rosso', 'Bicicletta del lattaio', 'Moto da corsa', 'Ciclomotore', 'Taxi giallo', 'Old red scooter', 'Rusty bicycle', 'Delivery van'])
      expect(vehicleMediumIn(name), name).toBe('land');
    for (const name of ['Modellino di motorino', 'Motore', 'Motorino arrugginito in miniatura', 'Tram', 'Cable car', 'Insegna della moto', 'Automa'])
      expect(vehicleMediumIn(name), name).toBeUndefined();
  });
});

describe('the repair of the bench’s motorino (T512)', () => {
  it('gives the motorino of a copy of neapolis a vehicle on land, without the actions that faked the ride, once', () => {
    const files = copyBefore();
    const { changes, repaired } = repairVehicleClaims(files);
    expect(repaired).toEqual([MOTORINO]);
    const m = JSON.parse(changes[PATH]);
    expect(m.vehicle).toEqual({ medium: 'land', kind: 'motorbike', ...BENCH_RIDES.neapolis[MOTORINO].vehicle });
    expect(m.physics).toMatchObject({ solid: true, pushable: false });
    expect(m.actions.map((a: { id: string }) => a.id)).toEqual(['rifornisci']);
    expect(repairVehicleClaims({ ...files, ...changes }).repaired).toEqual([]);
    // Only the bench's: another universe's motorino written by hand, or one the author made something else, is left as it is.
    const elsewhere = { ...files, 'universe.json': JSON.stringify({ ...JSON.parse(files['universe.json']), name: 'altrove' }) };
    expect(repairVehicleClaims(elsewhere).repaired).toEqual([]);
    const renamed = { ...files, [PATH]: JSON.stringify({ ...JSON.parse(files[PATH]), name: 'Motorino di Totò' }) };
    expect(repairVehicleClaims(renamed).repaired).toEqual([]);
    // One the Council forged takes it by its name, as the barge of orichalcum.
    const forged = { ...elsewhere, [PATH]: JSON.stringify({ ...JSON.parse(files[PATH]), origin: 'cartografo' }) };
    expect(JSON.parse(repairVehicleClaims(forged).changes[PATH]).vehicle.medium).toBe('land');
  });

  it('the bench itself says it: a universe installed now repairs nothing', () => {
    const { files } = leggi(UNIVERSI.find((u) => u.nome === 'neapolis')!);
    expect(JSON.parse(files[PATH]).vehicle).toMatchObject({ medium: 'land' });
    expect(repairVehicleClaims(files)).toMatchObject({ repaired: [], reclassed: [] });
  });
});

/** The copy booted with its maps (repaired), the place where the wanderer starts planned, a field of open ground with the motorino in its middle and the wanderer beside it. */
async function street() {
  const files = copyBefore();
  const { maps } = leggi(UNIVERSI.find((u) => u.nome === 'neapolis')!);
  const k = await Kernel.boot({ files, store: memoryStore(), ai: new MockAiModels(), chunks: negozioMappe(files, maps) });
  const S = k.config.chunkSize;
  const at = k.wandererCarpet();
  const key = `${Math.floor(at.x / S)},${Math.floor(at.y / S)}`;
  for (let i = 0; i < 400 && k.chunks.get(key)?.stage !== 'planned'; i++) {
    k.tick(1 / 60);
    await new Promise((r) => setTimeout(r, 25));
  }
  k.tick(1 / 60);
  k.carpet()!.active = false;
  expect(k.chunks.get(key)?.stage).toBe('planned');
  // Inside the place where the wanderer starts, the first planned.
  const x0 = Math.floor(at.x / S) * S + 2, y0 = Math.floor(at.y / S) * S + 2;
  const ground = Object.keys(k.palette).find((t) => t !== '?' && !k.palette[t].solid && (k.palette[t].layer ?? 'ground') === 'ground')!;
  for (let r = 0; r <= 10; r++) for (let col = 0; col <= 10; col++) expect(k.setTile(x0 + col, y0 + r, ground)).toBe(true);
  for (const id of k.ecs.query('pos')) {
    const p = k.ecs.get(id, 'pos');
    if (id !== k.wandererEntity && Math.abs(p.x - (x0 + 5)) < 14 && Math.abs(p.y - (y0 + 5)) < 14) k.ecs.destroy(id);
  }
  const moto = k.spawnModuleEntity(k.modules.get(MOTORINO)!, x0 + 3.5, y0 + 5.5);
  // Its bow toward the east (+x).
  k.ecs.get(moto, 'vehicle').heading = Math.PI / 2;
  const fc = k.ecs.get(moto, 'form');
  fc.yaw = Math.PI / 2;
  await k.forms.wait(fc.model, fc.seed, fc.tint);
  k.tick(1 / 60);
  const { ox, oy } = k.offset();
  const p = k.wandererPos();
  delete p.z;
  Object.assign(p, { x: x0 + 3.5 - ox, y: y0 + 4 - oy });
  k.tick(1 / 60);
  const said: string[] = [];
  k.bus.on('ui:message', (m: { text: string }) => said.push(m.text));
  const me = k.wanderer().id;
  // The universe of the bench is a multiplayer game: what a wanderer does, they do as themselves (the session's `act`).
  const perform = (action: string) => k.as(me, () => k.perform(moto, action));
  const hold = (key: 'up' | 'down' | 'left' | 'right', s: number) => {
    k.input.setHeld(key, true);
    for (let i = 0; i < s * 60; i++) k.tick(1 / 60);
    k.input.setHeld(key, false);
  };
  return { k, moto, x0, y0, said, perform, hold };
}

describe('the motorino in the kernel (T512)', () => {
  it('the copy, booted, is repaired in a commit of the kernel; its deck holds nobody, so it has a saddle', async () => {
    const { k, moto } = await street();
    expect(k.repo.log().some((c) => c.message.startsWith('riparazione:') && c.message.includes(`si guidano ${MOTORINO}`))).toBe(true);
    expect(k.modules.get(MOTORINO)!.manifest.vehicle?.medium).toBe('land');
    // Offline over a world of the Council there is no «Altro…» (T665, ADR-0349): the Council is not there to judge it.
    expect(k.actionsFor(moto).map((o) => o.id)).toEqual(['board', 'act:rifornisci', 'esamina']);
    expect(k.actionsFor(moto)[0].label).toBe('Sali');
  }, 120_000);

  it('«Sali»: in the saddle and at the controls; the keys drive it on the ground, the rider goes with it; «Scendi» beside it', async () => {
    const { k, moto, said, perform, hold } = await street();
    await perform('board');
    expect(said).toEqual(['Sali.', 'Ti metti alla guida.']);
    expect(k.carrierOf(k.wandererEntity)).toMatchObject({ by: moto, lx: 0, ly: 0, leave: 'Scendi' });
    expect(k.aboard()).toBe(moto);
    expect(k.atHelm()).toBe(moto);
    // Astride of it (T832), its feet at the ground: the seat as high as the top of its form over its middle.
    const ground = k.groundAt(k.ecs.get(moto, 'pos').x, k.ecs.get(moto, 'pos').y);
    expect(k.wandererPos().z!).toBeCloseTo(ground, 3);
    const how = k.postureOf(k.wandererEntity);
    expect(how).toMatchObject({ kind: 'straddle', seated: true });
    expect(how.up).toBeGreaterThan(0.2);
    expect(how.up).toBeLessThan(0.7);
    expect(how.yaw).toBeCloseTo(k.ecs.get(moto, 'vehicle').heading, 6);
    expect(k.actionsFor(moto).map((o) => o.id)).toEqual(['unhelm', 'anchor', 'over', 'act:rifornisci', 'esamina']);
    const b0 = { ...k.ecs.get(moto, 'pos') };
    // Its bow toward +x: right goes there (T677: the keys say where to go).
    hold('right', 1);
    const b1 = { ...k.ecs.get(moto, 'pos') };
    expect(b1.x - b0.x).toBeGreaterThan(1);
    expect(Math.abs(b1.y - b0.y)).toBeLessThan(0.05);
    // The rider where its saddle is, facing its bow.
    const w = k.wandererCarpet();
    expect(w.x).toBeCloseTo(b1.x, 4);
    expect(w.y).toBeCloseTo(b1.y, 4);
    expect(k.wandererComp().facing).toBe('right');
    // It turns, and the rider with it.
    const h0 = k.ecs.get(moto, 'vehicle').heading;
    hold('up', 0.5);
    expect(k.ecs.get(moto, 'vehicle').heading).not.toBeCloseTo(h0, 2);
    expect(k.wandererCarpet().x).toBeCloseTo(k.ecs.get(moto, 'pos').x, 4);
    // Off, beside it, on the ground, walking again.
    await perform('over');
    expect(k.carrierOf(k.wandererEntity)).toBeUndefined();
    expect(k.postureOf(k.wandererEntity).kind).toBe('stand');
    expect(k.aboard()).toBeUndefined();
    expect(k.atHelm()).toBeUndefined();
    const b2 = k.ecs.get(moto, 'pos'), w2 = k.wandererCarpet();
    expect(Math.hypot(w2.x - b2.x, w2.y - b2.y)).toBeGreaterThan(0.4);
    expect(k.wandererPos().z).toBeCloseTo(k.groundAt(w2.x, w2.y), 2);
    expect(said.slice(-2)).toEqual(['Lasci la guida.', 'Scendi.']);
    expect(k.actionsFor(moto)[0].id).toBe('board');
  }, 120_000);

  it('goes only on what one walks: the water ahead stops its wheels, said, and the rider stays in the saddle', async () => {
    const { k, moto, x0, y0, said, perform, hold } = await street();
    expect(k.palette.o).toBeDefined();
    for (let r = 0; r <= 10; r++) expect(k.setTile(x0 + 8, y0 + r, 'o')).toBe(true);
    expect(k.tileAt(x0 + 8, y0 + 5)).toBe('o');
    await perform('board');
    hold('right', 3);
    const p = k.ecs.get(moto, 'pos');
    expect(p.x).toBeLessThan(x0 + 8);
    expect(p.x).toBeGreaterThan(x0 + 6.5);
    expect(said).toContain('Le ruote urtano e si fermano.');
    expect(k.carrierOf(k.wandererEntity)?.by).toBe(moto);
  }, 120_000);
});
