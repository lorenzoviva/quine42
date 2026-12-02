// V-052 (T511, ADR-0298): «portato da», a body anchored to another's motion. What carries a body takes it where it goes: a carry that the
// world's code could give another wanderer would take them anywhere (the kidnapping of ADR-0232), one that went through walls would make what
// seems impassable passable (rule 10), a circle or an endless chain would stop the tick (rule 7). So: Lua asks (`world.carry`), the kernel checks;
// the component is never Lua's to write or to make, what is carried is where the kernel puts it (a copy for Lua); in a multiplayer game a wanderer
// is carried only by their own doing, and gets off whenever they want; a client's step while carried moves nobody; the wire is read
// without trusting it.

import { describe, expect, it } from 'vitest';
import { carriedAt, CARRY_REACH, MAX_CARRIED, MAX_CHAIN, readCarrierView } from '../../src/kernel/carrier';
import { CRATE, DRONE, crowd, field } from '../carriers';
import { ask, run } from '../fleet';

describe('V-052 · carried by: what the world’s code asks, and the wanderers', () => {
  it('V-052 Lua never writes nor makes the component, and what is carried is a copy for it: only the kernel moves it', async () => {
    const { k, x0, y0, spawn, said } = await field();
    const drone = spawn(DRONE, x0 + 3.5, y0 + 4.5);
    await k.perform(drone, 'act:aggancia');
    await k.perform(drone, 'act:prova');
    // `ecs.set` refused, the entity made without it, the copy changed in Lua is Lua's, a circle refused, beyond the reach refused, itself refused.
    expect(said.at(-1)).toBe('false|true|1.5|Lasciati cadere|1|false|false|false');
    expect(k.ecs.query('carrier')).toEqual([k.wandererEntity]);
    expect(k.carrierOf(k.wandererEntity)?.lz).toBe(1.5);
    // A thing carried: its position for Lua is a copy, writing it moves nothing.
    const crate = spawn(CRATE, x0 + 4.5, y0 + 4.5);
    expect(k.carry(crate, drone)).toBe(true);
    const at = { ...k.ecs.get(crate, 'pos') };
    await k.perform(drone, 'act:sposta');
    expect(said.at(-1)).toBe('spostato');
    expect(k.ecs.get(crate, 'pos').x).toBeCloseTo(at.x, 6);
    k.tick(1 / 60);
    expect(k.carrierOf(crate)?.by).toBe(drone);
  }, 60_000);

  it('V-052 no circle, no chain longer than the kernel’s, no more carried than the kernel keeps, nothing beyond the reach', async () => {
    const { k, x0, y0, spawn } = await field();
    const things = Array.from({ length: MAX_CARRIED + 2 }, (_, i) => spawn(CRATE, x0 + 1.5 + (i % 12), y0 + 1.5 + Math.floor(i / 12) * 0.6));
    const root = spawn(CRATE, x0 + 8, y0 + 4);
    let n = 0;
    for (const t of things) if (k.carry(t, root, { lx: 0, ly: 0, lz: 0 })) n++;
    // Within the reach only those near it, and never more than the kernel keeps.
    expect(n).toBeLessThanOrEqual(MAX_CARRIED);
    expect(k.ecs.query('carrier').length).toBeLessThanOrEqual(MAX_CARRIED);
    for (const e of k.ecs.query('carrier')) expect(Math.hypot(k.ecs.get(e, 'pos').x - k.ecs.get(root, 'pos').x, k.ecs.get(e, 'pos').y - k.ecs.get(root, 'pos').y)).toBeLessThanOrEqual(CARRY_REACH + 1e-9);
    for (const e of k.ecs.query('carrier')) k.release(e, 'lua');
    // A chain of wagons a step apart: at most the kernel's length, and never closed.
    const chain = [root, ...Array.from({ length: MAX_CHAIN + 1 }, (_, i) => spawn(CRATE, x0 + 7.5 - i * 0.5, y0 + 6))];
    for (let i = 1; i < chain.length; i++) k.carry(chain[i], chain[i - 1]);
    expect(k.carrierOf(chain[MAX_CHAIN])?.by).toBe(chain[MAX_CHAIN - 1]);
    expect(k.carrierOf(chain[MAX_CHAIN + 1])).toBeUndefined();
    expect(k.carry(root, chain[3])).toBe(false);
    expect(k.carry(chain[2], chain[2])).toBe(false);
    for (let i = 0; i < 5; i++) k.tick(1 / 60);
    expect(k.carrierOf(chain[MAX_CHAIN])?.by).toBe(chain[MAX_CHAIN - 1]);
  }, 60_000);

  it('V-052 in a multiplayer game the world’s code carries only the wanderer who acts: another is never seized, and gets off when they want', async () => {
    const { k, server, anna, bruno, all, drone, droneIn, body } = await crowd();
    // Bruno's action, whose code tries to carry Anna: refused.
    const r = await ask(server, all, bruno.k.perform(droneIn(bruno), 'act:afferra'));
    void r;
    run(server, all, 4);
    expect(k.carrierOf(body('anna'))).toBeUndefined();
    // Out of anyone's action (a system of the world, a tick): nobody's body.
    expect(k.carry(body('anna'), drone)).toBe(false);
    expect(k.carry(body('bruno'), drone)).toBe(false);
    // Her own: yes; and she gets off whenever she wants, from her client.
    await ask(server, all, anna.k.perform(droneIn(anna), 'act:aggancia'));
    expect(k.carrierOf(body('anna'))?.by).toBe(drone);
    await ask(server, all, anna.k.perform(droneIn(anna), 'release'));
    expect(k.carrierOf(body('anna'))).toBeUndefined();
  }, 120_000);

  it('V-052 a step a client claims while carried moves nobody; once let go, the server puts the client where it has them', async () => {
    const { k, server, anna, all, drone, droneIn, body, fly } = await crowd();
    await ask(server, all, anna.k.perform(droneIn(anna), 'act:aggancia'));
    const off = k.carrierOf(body('anna'))!;
    fly(0.02, 0, 30);
    run(server, all, 1);
    const at = { ...k.wandererAt('anna')! };
    // A burst of steps far from the drone, and one on a «deck» that is the drone: none of them moves her.
    for (let i = 0; i < 6; i++) anna.session.move(at.x + 0.4 * (i + 1), at.y - 0.3 * (i + 1));
    anna.session.move(0.5, 0.5, { on: drone, lx: 0.5, ly: 0.5 });
    run(server, all, 2);
    const now = carriedAt(k.carrierPose(drone)!, off);
    expect(k.wandererAt('anna')!.x).toBeCloseTo(now.x, 6);
    expect(k.wandererAt('anna')!.y).toBeCloseTo(now.y, 6);
    // Let go by the world (its code): her client is put where the server has her.
    const corrections = anna.session.corrections;
    expect(k.release(body('anna'), 'lua')).toBe(true);
    run(server, all, 4);
    expect(anna.session.corrections).toBeGreaterThan(corrections);
    const free = k.wandererAt('anna')!;
    expect(Math.hypot(anna.k.wandererCarpet().x - free.x, anna.k.wandererCarpet().y - free.y)).toBeLessThan(0.05);
  }, 120_000);

  it('V-052 what the wire says of a carrier is read without trusting it', () => {
    expect(readCarrierView({ by: 5, lx: 'x', ly: Number.NaN, lz: 1e9, yaw: 'a', leave: 3 })).toEqual({ by: 5, lx: 0, ly: 0, lz: 4, yaw: 0 });
    expect(readCarrierView({ by: '__proto__'.repeat(20) })).toBeUndefined();
    expect(readCarrierView({ by: 2 ** 60 })).toBeUndefined();
    expect(readCarrierView(undefined)).toBeUndefined();
  });
});
