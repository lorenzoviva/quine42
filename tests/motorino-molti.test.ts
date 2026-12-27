// The saddle in a multiplayer game (T512, ADR-0300): Anna climbs onto the motorino of `neapolis` from her own client; the server puts her in its
// saddle and at its controls, her keys drive it there, her mirror shows her on it where its own motorino is; she gets off from its menu, beside
// it, and walks again. Bruno does not sit on it while she does: its saddle is taken.

import { describe, expect, it } from 'vitest';
import { SessionServer } from '../src/session/server';
import type { ThinClient } from '../src/session/thin';
import { leggi, UNIVERSI } from '../lab/banco/universi-cloud/strumenti/cloud';
import { boot, clearField, withCarriers } from './carriers';
import { ask, DT, run, thin } from './fleet';

const SCOOTER = 'prova.motorino';

/** The seed of the tests of «portato da», in a multiplayer game, with the motorino of the bench (its program, as the kernel reads it). */
function withScooter() {
  const files = withCarriers({ mode: 'multiplayer', death: 3 });
  const bench = leggi(UNIVERSI.find((u) => u.nome === 'neapolis')!).files;
  const index = JSON.parse(files['models/index.json']);
  index.motorino = JSON.parse(bench['models/index.json']).motorino;
  const m = JSON.parse(bench['modules/obj.motorino/manifest.json']);
  const manifest = { id: SCOOTER, name: 'Motorino', kind: 'entity', description: m.description, appearance: m.appearance, physics: m.physics, vehicle: m.vehicle };
  return { ...files, 'models/index.json': JSON.stringify(index, null, 1), 'models/motorino.xml': bench['models/motorino.xml'], [`modules/${SCOOTER}/manifest.json`]: JSON.stringify(manifest, null, 1) };
}

describe('the saddle in a multiplayer game (T512)', () => {
  it('Anna rides the motorino from her client: the server seats and carries her, her keys drive it, her mirror shows her on it', async () => {
    const k = await boot(withScooter());
    k.carpet()!.active = false;
    const server = new SessionServer(k);
    const anna = await thin(server, 'anna', 'Anna');
    const bruno = await thin(server, 'bruno', 'Bruno');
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
    put('anna', x0 + 3.5, y0 + 3.5);
    put('bruno', x0 + 3.5, y0 + 6.5);
    const moto = k.spawnModuleEntity(k.modules.get(SCOOTER)!, x0 + 3.5, y0 + 5);
    k.ecs.get(moto, 'vehicle').heading = Math.PI / 2;
    const fc = k.ecs.get(moto, 'form');
    fc.yaw = Math.PI / 2;
    await k.forms.wait(fc.model, fc.seed, fc.tint);
    run(server, all, 20);
    const motoIn = (c: ThinClient) => c.k.ecs.query('module').find((e) => c.k.ecs.get(e, 'module').id === SCOOTER)!;
    for (const c of all) {
      const f = c.k.ecs.get(motoIn(c), 'form');
      await c.k.forms.wait(f.model, f.seed, f.tint);
    }
    run(server, all, 20);
    const body = (id: string) => k.wandererAt(id)!.entity;
    // Her menu, in her mirror: «Sali».
    expect(anna.k.actionsFor(motoIn(anna)).map((o) => o.id)).toContain('board');
    await ask(server, all, anna.k.perform(motoIn(anna), 'board'));
    expect(k.carrierOf(body('anna'))?.by).toBe(moto);
    expect(k.ecs.get(moto, 'vehicle').helm).toBe('anna');
    run(server, all, 10);
    // Her mirror knows she rides it, and its menu is the one of who drives it.
    expect(anna.k.carrierOf(anna.k.wandererEntity)?.by).toBe(motoIn(anna));
    expect(anna.k.aboard()).toBe(motoIn(anna));
    // Astride of it (T832), in her mirror and in Bruno's.
    expect(anna.k.postureOf(anna.k.wandererEntity)).toMatchObject({ kind: 'straddle', seated: true });
    const annaIn = bruno.k.ecs.query('remote').find((e) => bruno.k.ecs.get(e, 'remote').id === 'anna')!;
    expect(bruno.k.postureOf(annaIn)).toMatchObject({ kind: 'straddle', seated: true, up: anna.k.postureOf(anna.k.wandererEntity).up });
    expect(anna.k.actionsFor(motoIn(anna)).map((o) => o.id)).toEqual(expect.arrayContaining(['unhelm', 'over']));
    // Bruno beside it: its saddle is taken, nothing to climb onto.
    expect(bruno.k.actionsFor(motoIn(bruno)).map((o) => o.id)).not.toContain('board');
    // Her keys drive it on the server; she goes with it there and in her mirror.
    const x = k.ecs.get(moto, 'pos').x;
    anna.k.input.setHeld('right', true);
    run(server, all, 60);
    anna.k.input.setHeld('right', false);
    run(server, all, 30);
    const p = k.ecs.get(moto, 'pos');
    expect(p.x - x).toBeGreaterThan(1);
    expect(k.wandererAt('anna')!.x).toBeCloseTo(p.x, 4);
    expect(k.wandererAt('anna')!.y).toBeCloseTo(p.y, 4);
    const mine = anna.k.wandererCarpet(), there = anna.k.ecs.get(motoIn(anna), 'pos');
    expect(Math.hypot(mine.x - there.x, mine.y - there.y)).toBeLessThan(0.05);
    expect(Math.hypot(mine.x - p.x, mine.y - p.y)).toBeLessThan(0.3);
    // Off, from her menu: beside it, on her feet.
    await ask(server, all, anna.k.perform(motoIn(anna), 'over'));
    run(server, all, 10);
    expect(k.carrierOf(body('anna'))).toBeUndefined();
    expect(k.ecs.get(moto, 'vehicle').helm).toBeUndefined();
    expect(anna.k.carrierOf(anna.k.wandererEntity)).toBeUndefined();
    const off = k.wandererAt('anna')!;
    expect(Math.hypot(off.x - p.x, off.y - p.y)).toBeGreaterThan(0.4);
    // And Bruno may climb on now, beside it.
    put('bruno', p.x, p.y + 1.5);
    run(server, all, 20);
    expect(bruno.k.actionsFor(motoIn(bruno)).map((o) => o.id)).toContain('board');
  }, 120_000);
});
