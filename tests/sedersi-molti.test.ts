// The postures in a multiplayer game (T832, ADR-0451): the server seats, every mirror shows. Anna sits down from her own client; hers and Bruno's show her on the chair, and
// Bruno's menu says it is taken; a way she presses gets her up and she walks again. On the grass, in a carriage on its way, who of the world is in bed. Of a posture the wire
// says its kind, how high, how long, which way: nothing else.

import { beforeAll, describe, expect, it } from 'vitest';
import { POSTURE_SAYS } from '../src/kernel/posture';
import { SessionServer } from '../src/session/server';
import type { ThinClient } from '../src/session/thin';
import { boot, clearField } from './carriers';
import { ask, avatarOf, DT, run, thin } from './fleet';
import { moduleOf, withSeats } from './posti';

const CHAIR = moduleOf('obj-sedia-da-cucina-di-formi'), BUNK = moduleOf('obj-letto-a-castello-dei-fra'), COACH = moduleOf('obj-carrozza-verde-del-treno');

/** Two wanderers on a field, each from a client of their own; `put` stands a thing there, its form ready on the server and in the mirrors. */
async function meadow() {
  const k = await boot(withSeats({ mode: 'multiplayer', death: 3 }, { 'obj-carrozza-verde-del-treno': { vehicle: { medium: 'land', speed: 4, accel: 3, turn: 1.5 } } }));
  k.carpet()!.active = false;
  const server = new SessionServer(k);
  const anna = await thin(server, 'anna', 'Anna'), bruno = await thin(server, 'bruno', 'Bruno');
  const all: ThinClient[] = [anna, bruno];
  const { x0, y0 } = clearField(k);
  const stand = (id: string, x: number, y: number) => {
    k.as(id, () => {
      const p = k.wandererPos();
      delete p.z;
      Object.assign(k.carpet()!, { ox: x - p.x, oy: y - p.y });
    });
    k.tick(DT);
    k.bus.emit('wanderer:pushed', { id });
    run(server, all, 6);
  };
  const isIn = (c: ThinClient, module: string) => c.k.ecs.query('module').find((e) => c.k.ecs.get(e, 'module').id === module)!;
  const put = async (module: string, x: number, y: number) => {
    const id = k.spawnModuleEntity(k.modules.get(module)!, x, y), fc = k.ecs.get(id, 'form');
    fc.yaw = 0;
    const v = k.ecs.get(id, 'vehicle');
    if (v) v.heading = 0;
    await k.forms.wait(fc.model, fc.seed, fc.tint);
    run(server, all, 20);
    for (const c of all) {
      const f = c.k.ecs.get(isIn(c, module), 'form');
      await c.k.forms.wait(f.model, f.seed, f.tint);
    }
    run(server, all, 10);
    return id;
  };
  const body = (id: string) => k.wandererAt(id)!.entity;
  return { k, server, anna, bruno, all, x0, y0, stand, put, isIn, body };
}

describe('chi si siede si vede seduto in ogni specchio (T832)', () => {
  let w: Awaited<ReturnType<typeof meadow>>;
  beforeAll(async () => {
    w = await meadow();
  }, 120_000);

  it('Anna dal suo client: sulla sedia nel mondo, nel suo specchio e in quello di Bruno; il posto è preso; una direzione la rialza, e cammina', async () => {
    const { k, server, anna, bruno, all, x0, y0, stand, put, isIn, body } = w;
    const chair = await put(CHAIR, x0 + 5.5, y0 + 4.5);
    stand('anna', x0 + 5.5, y0 + 5.7);
    stand('bruno', x0 + 6.6, y0 + 5.2);
    expect(anna.k.actionsFor(isIn(anna, CHAIR))[0]).toMatchObject({ id: 'sit', enabled: true });
    await ask(server, all, anna.k.perform(isIn(anna, CHAIR), 'sit'));
    run(server, all, 8);
    const seat = k.seatsAt(chair)[0];
    expect(seat.taken).toBe(body('anna'));
    const mine = anna.k.postureOf(anna.k.wandererEntity), hers = bruno.k.postureOf(avatarOf(bruno, 'anna'));
    expect(mine).toMatchObject({ kind: 'sit', seated: true });
    expect(hers).toMatchObject({ kind: 'sit', seated: true });
    expect(mine.up).toBeCloseTo(k.postureOf(body('anna')).up, 3);
    for (const at of [anna.k.wandererCarpet(), bruno.k.ecs.get(avatarOf(bruno, 'anna'), 'pos')]) {
      expect(at.x).toBeCloseTo(seat.x, 2);
      expect(at.y).toBeCloseTo(seat.y, 2);
    }
    expect(anna.k.actionsFor(isIn(anna, CHAIR))[0]).toMatchObject({ id: 'release', label: 'Alzati' });
    expect(bruno.k.actionsFor(isIn(bruno, CHAIR)).find((o) => o.id === 'sit')).toMatchObject({ enabled: false, reason: POSTURE_SAYS.taken });
    // Asked all the same, the server says no.
    await ask(server, all, bruno.k.perform(isIn(bruno, CHAIR), 'sit'));
    run(server, all, 4);
    expect(k.postureOf(body('bruno')).kind).toBe('stand');
    // She presses a way: up, and she walks.
    anna.k.input.setHeld('right', true);
    run(server, all, 40);
    anna.k.input.setHeld('right', false);
    run(server, all, 20);
    expect(k.postureOf(body('anna')).kind).toBe('stand');
    expect(anna.k.postureOf(anna.k.wandererEntity).kind).toBe('stand');
    expect(bruno.k.postureOf(avatarOf(bruno, 'anna')).kind).toBe('stand');
    const here = anna.k.wandererCarpet(), there = k.wandererAt('anna')!;
    expect(there.x).toBeGreaterThan(seat.x + 0.3);
    expect(Math.hypot(here.x - there.x, here.y - there.y)).toBeLessThan(0.1);
    k.ecs.destroy(chair);
    run(server, all, 4);
  }, 120_000);

  it('per terra: dal menu di una casella, visto da tutti e due; camminando è in piedi, da lei subito', async () => {
    const { k, server, anna, bruno, all, x0, y0, stand, body } = w;
    stand('anna', x0 + 3.5, y0 + 7.5);
    stand('bruno', x0 + 5.5, y0 + 7.5);
    const at = [x0 + 4, y0 + 7] as const;
    expect(anna.k.tileMenu(...at).options.map((o) => o.id)).toEqual(expect.arrayContaining(['t:sit', 't:lie']));
    await ask(server, all, anna.k.performMenu('t:lie', -1, ...at));
    run(server, all, 8);
    const how = k.postureOf(body('anna'));
    expect(how).toMatchObject({ kind: 'lie', seated: false, up: 0 });
    for (const seen of [anna.k.postureOf(anna.k.wandererEntity), bruno.k.postureOf(avatarOf(bruno, 'anna'))]) {
      expect(seen).toMatchObject({ kind: 'lie', seated: false });
      expect(seen.yaw).toBeCloseTo(how.yaw!, 2);
    }
    // Getting up is in her menu, whatever tile it is of.
    expect(anna.k.tileMenu(...at).options[0]).toMatchObject({ id: 't:stand', label: 'Alzati' });
    anna.k.input.setHeld('left', true);
    run(server, all, 3);
    expect(anna.k.postureOf(anna.k.wandererEntity).kind).toBe('stand');
    run(server, all, 20);
    anna.k.input.setHeld('left', false);
    run(server, all, 10);
    expect(k.postureOf(body('anna')).kind).toBe('stand');
    expect(bruno.k.postureOf(avatarOf(bruno, 'anna')).kind).toBe('stand');
  }, 120_000);

  it('chi del mondo dorme sta sul suo letto in ogni specchio, lungo quanto lui; e sul filo della posa non esce altro', async () => {
    const { k, server, anna, bruno, all, x0, y0, stand, put, isIn } = w;
    stand('anna', x0 + 5.5, y0 + 7.5);
    const bunk = await put(BUNK, x0 + 8.5, y0 + 4.5);
    const gino = k.spawnModuleEntity(k.modules.get(moduleOf('npc-gino-bertolazzi-pensiona'))!, x0 + 8.5, y0 + 5.7);
    k.tick(DT);
    const wire: string[] = [];
    const receive = (anna as unknown as { receive(m: unknown): void }).receive.bind(anna);
    (anna as unknown as { receive(m: unknown): void }).receive = (m) => (wire.push(JSON.stringify(m)), receive(m));
    anna.session.onMessage = (m) => (anna as unknown as { receive(m: unknown): void }).receive(m);
    expect(k.takeSeat(gino, bunk, { postures: ['lie'] })).toBeUndefined();
    run(server, all, 12);
    const bed = k.seatsAt(bunk).find((s) => s.posture === 'lie')!;
    for (const c of all) {
      const him = isIn(c, moduleOf('npc-gino-bertolazzi-pensiona')), how = c.k.postureOf(him), p = c.k.ecs.get(him, 'pos');
      expect(how).toMatchObject({ kind: 'lie', seated: true });
      expect(how.long).toBeCloseTo(bed.long!, 2);
      expect(Math.cos(how.yaw! - bed.yaw)).toBeCloseTo(1, 3);
      expect(p.x).toBeCloseTo(bed.x, 2);
      expect(p.y).toBeCloseTo(bed.y, 2);
      expect(c.k.seatsAt(isIn(c, BUNK)).find((s) => s.posture === 'lie')?.taken).toBe(him);
    }
    const said = wire.flatMap((t) => (JSON.parse(t).entities ?? []) as Array<Record<string, any>>).filter((e) => e.id === gino && e.posture);
    expect(said.length).toBeGreaterThan(0);
    for (const e of said) {
      expect(Object.keys(e.posture).sort()).toEqual(['kind', 'long', 'up']);
      expect(Object.keys(e.carrier).sort()).toEqual(['by', 'lx', 'ly', 'lz', 'seat', 'yaw']);
    }
    k.standUp(gino);
    run(server, all, 12);
    expect(bruno.k.postureOf(isIn(bruno, moduleOf('npc-gino-bertolazzi-pensiona'))).kind).toBe('stand');
    k.ecs.destroy(gino);
    k.ecs.destroy(bunk);
    run(server, all, 4);
  }, 120_000);

  it('in una carrozza in corsa: seduta sulla sua panca nel suo specchio mentre va, e in piedi sul pianale quando si alza', async () => {
    const { k, server, anna, all, x0, y0, stand, put, isIn, body } = w;
    const coach = await put(COACH, x0 + 7.5, y0 + 4.5);
    stand('anna', x0 + 5.7, y0 + 4.5);
    await ask(server, all, anna.k.perform(isIn(anna, COACH), 'board'));
    run(server, all, 8);
    expect(anna.k.aboard()).toBe(isIn(anna, COACH));
    await ask(server, all, anna.k.perform(isIn(anna, COACH), 'sit'));
    run(server, all, 8);
    expect(anna.k.postureOf(anna.k.wandererEntity)).toMatchObject({ kind: 'sit', seated: true });
    expect(k.seatsAt(coach).some((s) => s.taken === body('anna'))).toBe(true);
    const v = k.ecs.get(coach, 'vehicle');
    Object.assign(v, { anchored: false, thrust: 1 });
    const from = k.ecs.get(coach, 'pos').y;
    let worst = 0;
    run(server, all, 80, () => {
      const mine = anna.k.wandererCarpet(), taken = anna.k.seatsAt(isIn(anna, COACH)).find((s) => s.taken === anna.k.wandererEntity);
      if (taken) worst = Math.max(worst, Math.hypot(mine.x - taken.x, mine.y - taken.y));
      else worst = Infinity;
    });
    expect(k.ecs.get(coach, 'pos').y - from).toBeGreaterThan(0.8);
    // She does not tremble on her bench: the two are drawn by the same mirror.
    expect(worst).toBeLessThan(0.02);
    await ask(server, all, anna.k.perform(isIn(anna, COACH), 'release'));
    Object.assign(v, { thrust: 0, speed: 0, anchored: true });
    run(server, all, 20);
    expect(k.postureOf(body('anna')).kind).toBe('stand');
    expect(k.as('anna', () => k.aboard())).toBe(coach);
    expect(anna.k.aboard()).toBe(isIn(anna, COACH));
  }, 120_000);
});
