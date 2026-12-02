// «Portato da» in a multiplayer game (T511, ADR-0298): the server carries, the clients show. Anna hangs from a drone by her own action from her
// client; the server carries her where its drone goes, and her mirror puts her where its own drone is (the prediction, as for a deck: `step.on`),
// so she does not tremble on it; Bruno's mirror shows her there too. While carried her client sends no step, and a step it claims moves her
// nowhere: the server checks it once she is let go. She gets off from the menu (the message `release`) and walks again.

import { describe, expect, it } from 'vitest';
import { carriedAt } from '../src/kernel/carrier';
import { crowd } from './carriers';
import { ask, run } from './fleet';

describe('carried by, in a multiplayer game (T511)', () => {
  it('the server carries Anna where its drone goes, her mirror and Bruno’s show her on theirs; her steps wait; she gets off and walks', async () => {
    const { k, server, anna, bruno, all, drone, fly, droneIn, avatar, body } = await crowd();
    const steps: Array<[number, number]> = [];
    const move = anna.session.move.bind(anna.session);
    anna.session.move = (x, y, deck) => {
      steps.push([x, y]);
      return move(x, y, deck);
    };
    // Her own action, from her client: the drone's code carries the one who acts.
    await ask(server, all, anna.k.perform(droneIn(anna), 'act:aggancia'));
    expect(k.carrierOf(body('anna'))?.by).toBe(drone);
    run(server, all, 6);
    // Her mirror knows: who carries her, here.
    expect(anna.k.carrierOf(anna.k.wandererEntity)?.by).toBe(droneIn(anna));
    const off = k.carrierOf(body('anna'))!;
    steps.length = 0;
    fly(0.03, 0.01, 90);
    // A frame with the drone still: the server has carried her where it is now.
    run(server, all, 1);
    // On the server: at her point of the drone.
    const at = carriedAt(k.carrierPose(drone)!, off);
    expect(k.wandererAt('anna')!.x).toBeCloseTo(at.x, 5);
    expect(k.wandererAt('anna')!.y).toBeCloseTo(at.y, 5);
    // In her mirror: at her point of the drone as the mirror has it (as the wire says it, to a thousandth), near where the server has her;
    // no step sent meanwhile.
    const mine = anna.k.wandererCarpet(), seen = carriedAt(anna.k.carrierPose(droneIn(anna))!, off);
    expect(mine.x).toBeCloseTo(seen.x, 3);
    expect(mine.y).toBeCloseTo(seen.y, 3);
    expect(Math.hypot(mine.x - k.wandererAt('anna')!.x, mine.y - k.wandererAt('anna')!.y)).toBeLessThan(0.3);
    expect(anna.k.wandererPos().z).toBeCloseTo(anna.k.carrierPose(droneIn(anna))!.z + 1.5, 3);
    expect(steps).toEqual([]);
    // In Bruno's: her body at her point of his drone.
    const her = bruno.k.ecs.get(avatar(bruno, 'anna'), 'pos'), his = carriedAt(bruno.k.carrierPose(droneIn(bruno))!, off);
    expect(her.x).toBeCloseTo(his.x, 3);
    expect(her.y).toBeCloseTo(his.y, 3);
    // A step claimed while carried moves her nowhere: the drone holds her.
    const held = { ...k.wandererAt('anna')! };
    anna.session.move(held.x + 1.2, held.y);
    run(server, all, 2);
    const now = carriedAt(k.carrierPose(drone)!, off);
    expect(k.wandererAt('anna')!.x).toBeCloseTo(now.x, 5);
    expect(k.carrierOf(body('anna'))?.by).toBe(drone);
    // Her keys do not walk her mirror either: she stays at her point of its drone.
    anna.k.input.setHeld('left', true);
    run(server, all, 10);
    anna.k.input.setHeld('left', false);
    const dr = anna.k.carrierPose(droneIn(anna))!, back = carriedAt(dr, off);
    expect(anna.k.wandererCarpet().x).toBeCloseTo(back.x, 3);
    expect(anna.k.wandererCarpet().y).toBeCloseTo(back.y, 3);
    // She gets off from the menu of the drone: the server lets go of her, her client is where the server has her.
    await ask(server, all, anna.k.perform(droneIn(anna), 'release'));
    run(server, all, 6);
    expect(k.carrierOf(body('anna'))).toBeUndefined();
    expect(anna.k.carrierOf(anna.k.wandererEntity)).toBeUndefined();
    const free = k.wandererAt('anna')!;
    expect(Math.hypot(anna.k.wandererCarpet().x - free.x, anna.k.wandererCarpet().y - free.y)).toBeLessThan(0.05);
    // And walks again: her steps count.
    anna.k.input.setHeld('left', true);
    run(server, all, 20);
    anna.k.input.setHeld('left', false);
    run(server, all, 4);
    expect(k.wandererAt('anna')!.x).toBeLessThan(free.x - 0.3);
    expect(Math.abs(anna.k.wandererCarpet().x - k.wandererAt('anna')!.x)).toBeLessThan(0.2);
  }, 120_000);

  it('a rule of the Council carries from a client too; let go by the world (what carries her gone), her client hears where she is', async () => {
    const { k, server, anna, all, x0, y0, droneIn, body } = await crowd();
    const mule = k.spawnModuleEntity(k.modules.get('prova.mulo')!, x0 + 2.5, y0 + 3.5);
    run(server, all, 8);
    const muleIn = anna.k.ecs.query('module').find((e) => anna.k.ecs.get(e, 'module').id === 'prova.mulo')!;
    expect(muleIn).toBeDefined();
    await ask(server, all, anna.k.perform(muleIn, 'act:monta'));
    expect(k.carrierOf(body('anna'))?.by).toBe(mule);
    run(server, all, 6);
    expect(anna.k.actionsFor(muleIn)[0]).toMatchObject({ id: 'release', label: 'Scendi dal mulo' });
    // The mule goes away (its place, its code): the server lets go of her where she is, and her client is put there.
    k.ecs.destroy(mule);
    run(server, all, 8);
    expect(k.carrierOf(body('anna'))).toBeUndefined();
    expect(anna.k.carrierOf(anna.k.wandererEntity)).toBeUndefined();
    const at = k.wandererAt('anna')!;
    expect(Math.hypot(anna.k.wandererCarpet().x - at.x, anna.k.wandererCarpet().y - at.y)).toBeLessThan(0.05);
    expect(droneIn(anna)).toBeDefined();
  }, 120_000);
});
