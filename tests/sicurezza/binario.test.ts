// V-061 (T737, ADR-0408): the rails. What is new on the wire is the tracks of a place (`ChunkView.track`: pieces of geometry and the states
// of its switches), read by a client as a stranger's (rule 7: bounded, within reach of the place, nothing but straights of the lattice and
// quarters of a circle); and one action of a tile's menu (`_switch`), which the server does on its own world as the wanderer: only from
// beside the switch, never under a vehicle, at the pace of the doors (rule 8e). The states of the switches are of the world's save and go
// to a client only with the tracks of the places it sees (rule 8f). Lua has no new name: what it asks of a vehicle on rails is what it asks
// of any vehicle, and the kernel keeps it on its track (rule 1).

import { describe, expect, it } from 'vitest';
import { LUA_API } from '../../src/kernel/validator';
import { SWITCH_ACTION, SWITCH_HAND, TRACK_LIMITS, readSwitches, readTrack } from '../../src/kernel/track';
import { LIMITS } from '../../src/session/server';
import { playerFiles, publicFiles } from '../../src/session/files';
import { ask } from '../fleet';
import { run, tramFleet } from '../tram-criteri';

describe('V-061 · i binari: il filo, gli scambi', () => {
  it('V-061 ciò che il filo dice dei binari si legge senza fidarsi: entro i tetti, entro il luogo, solo rettilinei e quarti di cerchio', () => {
    const S = 18;
    const hostile: unknown[] = [null, 0, 'x', [], { p: null }, { p: [null, 7, 'x', {}, []] }, { p: [[1, 0, 0, 18, 0]] }, { p: [[1, 0, 0, 18, 0, '4', 0]] }, { p: [[1.5, 0, 0, 18, 0, '4']] }, { p: [[1, 0.5, 0, 18, 0, '4']] }, { p: [[1, 0, 0, Infinity, 0, '4']] }, { p: [[1, 0, 0, Number.NaN, 0, '4']] }, { p: [[1, -19, 0, 0, 0, '4']] }, { p: [[1, 0, 0, 37, 0, '4']] }, { p: [[4, 0, 0, 18, 0, '4']] }, { p: [[-1, 0, 0, 18, 0, '4']] }, { p: [[1, 0, 0, 18, 0, '4'.repeat(500)]] }, { p: [[1, 0, 0, 18, 0, '4*99']] }, { p: [[1, 0, 0, 18, 0, '4*0']] }, { p: [[1, 0, 0, 18, 0, '9999']] }, { p: [[1, 0, 0, 18, 0, '4;5']] }, { p: [[1, 0, 0, 6, 6, '4', 0, 0]] }, { p: [[1, 0, 0, 6, 6, '4', 0, 5]] }, { p: [[1, 0, 0, 6, 6, '4*2', 0, 6]] }, { p: [[1, 12, 0, 18, 6, '4', '12', 6]] }];
    for (const raw of hostile) expect(() => readTrack(raw, S, 0, 0)).not.toThrow();
    for (const raw of hostile) expect(readTrack(raw, S, 0, 0).track, JSON.stringify(raw)).toBeUndefined();
    expect(() => readTrack({ get p() { throw new Error('no'); } }, S, 0, 0)).toThrow();
    // A place that is not one, a side that is not one: nothing.
    for (const [side, cx, cy] of [[0, 0, 0], [-18, 0, 0], [18.5, 0, 0], [1e9, 0, 0], [18, 0.5, 0], [18, Number.NaN, 0]] as const) expect(readTrack({ p: [[1, 0, 0, 18, 0, '4']] }, side, cx, cy).track).toBeUndefined();
    // A flood of pieces is cut at the ceiling; the states of the switches only of the vertices of its own pieces, a small index each.
    const many = { p: Array.from({ length: 100_000 }, (_, k) => [1, 0, k % 19, 18, k % 19, '4']), s: Array.from({ length: 100_000 }, (_, k) => [k % 19, k % 19, 0, 1, 1]) };
    const got = readTrack(many, S, 0, 0);
    expect(got.track!.pieces.length).toBeLessThanOrEqual(TRACK_LIMITS.pieces);
    expect(got.states.length).toBeLessThanOrEqual(TRACK_LIMITS.pieces);
    for (const [key, state] of readTrack({ p: [[1, 0, 0, 18, 0, '4']], s: [[0, 0, 0, 1, 1], [18, 0, 0, 1, 3], [18, 0, 0, 1, 4], [18, 0, 0, 1, 0], [18, 0, 0, 1, -1], [18, 0, 0, 1, 1.5], [9, 0, 0, 1, 1], [0, 0, 1, 1, 1], [0, 0, 0, 2, 1], [0, 0, 0, 1, '1']] }, S, 0, 0).states) {
      expect(['1:0,0:0', '1:18,0:0']).toContain(key);
      expect([1, 3]).toContain(state);
    }
    // The save of the switches: only vertices, a small index, at most the ceiling.
    const flood = Object.fromEntries(Array.from({ length: 5000 }, (_, k) => [`1:${k},0:0`, 1]));
    expect(readSwitches(flood).size).toBe(TRACK_LIMITS.switches);
    expect([...readSwitches({ '1:0,0:0': 9, '1:0,0:1': -1, '1:0,0:0 ': 1, __proto__: 1, constructor: 2, '5:0,0:0': 1, '1:99999999,0:0': 1 })]).toEqual([]);
    expect(readSwitches([['1:0,0:0', 1]]).size).toBe(0);
  });

  it('V-061 nessun nome nuovo per Lua, e gli scambi del mondo non sono fra i file che un client riceve', async () => {
    for (const name of [...LUA_API.world, ...Object.keys(LUA_API)]) expect(name).not.toMatch(/switch|rail|track/i);
    const { k } = await tramFleet();
    k.saveState();
    expect(k.repo.working['world/state.json']).toBeDefined();
    for (const files of [publicFiles(k.repo.working), playerFiles(k.repo.working, 'bruno')]) expect(Object.keys(files)).not.toContain('world/state.json');
  }, 900_000);

  it('V-061 uno scambio si gira solo da accanto, mai sotto un mezzo, al ritmo delle porte; ciò che un client manda di storto costa la sua risposta', async () => {
    const { k, server, anna, bruno, all, ride, tram, put } = await tramFleet();
    const sw = ride.sw;
    const col = Math.floor(sw.x), row = Math.floor(sw.y);
    const state = () => k.switchesNear(sw.x, sw.y, 0.5)[0].state;
    const turn = (c: typeof anna, x: unknown = col, y: unknown = row) => ask(server, all, c.session.act({ t: 'tile', col: x as number, row: y as number, action: SWITCH_ACTION }));
    // Far from it: the server's reach of a tile's action, whatever the client says of where it is.
    await put('anna', sw.x + 30.5, sw.y + 1.5);
    expect(await turn(anna)).toMatchObject({ ok: false });
    expect(state()).toBe(0);
    // A tile that is not one: an answer, never the tick it came in.
    for (const bad of [0.5, Number.NaN, Infinity, '12', null, undefined, {}, [], 1e12]) {
      expect(await turn(anna, bad, bad)).toMatchObject({ ok: false });
      expect(await turn(anna, col, bad)).toMatchObject({ ok: false });
    }
    expect(state()).toBe(0);
    // (What was refused was counted at the pace of the doors too: the credit comes back with the seconds.)
    await run(server, all, 300);
    // Within the reach of a tile's action but too far to lay a hand on it: the kernel says so.
    const [ax, ay] = sw.axis === 0 ? [1, 0] : [0, 1];
    await put('anna', sw.x + ax * (SWITCH_HAND + 0.5) + ay * 0.5, sw.y + ay * (SWITCH_HAND + 0.5) + ax * 0.5);
    const near = await turn(anna, Math.floor(sw.x + ax * 1.2), Math.floor(sw.y + ay * 1.2));
    expect(near).toMatchObject({ ok: false });
    expect(JSON.stringify(near)).toMatch(/più in là/);
    expect(state()).toBe(0);
    // Under the wheels of a vehicle: not turned, said.
    const before = ride.points[ride.toSwitch - 1];
    Object.assign(k.ecs.get(tram, 'pos'), { x: before.x, y: before.y });
    k.ecs.get(tram, 'vehicle').heading = before.heading;
    k.ecs.get(tram, 'form').yaw = before.heading;
    await put('bruno', sw.x + 0.5, sw.y + 1.5);
    await run(server, all, 120);
    const busy = await turn(bruno);
    expect(busy).toMatchObject({ ok: false });
    expect(JSON.stringify(busy)).toMatch(/occupato/);
    expect(state()).toBe(0);
    // A mirror never turns one by itself: its kernel refuses, whatever its menu was made to say.
    expect(bruno.k.throwSwitchAt(col, row)).toBe(false);
    expect(bruno.k.switchesNear(sw.x, sw.y, 0.5)[0].state).toBe(0);
    // Away from it, beside it: it turns; a burst of turns beyond what the doors allow is refused, and never turns it more than it answered.
    Object.assign(k.ecs.get(tram, 'pos'), { x: ride.points[0].x, y: ride.points[0].y });
    k.ecs.get(tram, 'vehicle').heading = ride.points[0].heading;
    await run(server, all, 20);
    expect(await turn(bruno)).toMatchObject({ ok: true });
    expect(state()).toBe(1);
    await run(server, all, 400);
    const burst = Array.from({ length: 40 }, () => bruno.session.act({ t: 'tile', col, row, action: SWITCH_ACTION }));
    await ask(server, all, Promise.all(burst));
    const answers = await Promise.all(burst);
    const turned = answers.filter((a) => a.ok).length;
    expect(turned).toBeLessThanOrEqual(LIMITS.doorBurst);
    expect(turned).toBeGreaterThan(0);
    expect(answers.some((a) => !a.ok && /troppo in fretta/.test(JSON.stringify(a)))).toBe(true);
    expect(state()).toBe((1 + turned) % sw.branches.length);
    expect(k.faults.list()).toEqual([]);
  }, 900_000);

  it('V-061 un client non muove un mezzo su rotaia se non coi tasti del suo viandante ai comandi, e i tasti non lo portano fuori dal binario', async () => {
    const { k, server, anna, bruno, all, ride, tram, tramIn, board } = await tramFleet();
    await board(anna, 'anna', 1.4);
    await board(bruno, 'bruno', -1.4);
    await ask(server, all, anna.k.perform(tramIn(anna), 'helm') as Promise<void>);
    expect(k.ecs.get(tram, 'vehicle').helm).toBe('anna');
    // Bruno is aboard and not at the controls: his keys move nothing.
    const at = { ...k.ecs.get(tram, 'pos') };
    for (const key of ['right', 'left', 'up', 'down'] as const) bruno.k.input.setHeld(key, true);
    await run(server, all, 60);
    for (const key of ['right', 'left', 'up', 'down'] as const) bruno.k.input.setHeld(key, false);
    expect(k.ecs.get(tram, 'pos')).toMatchObject(at);
    // Anna's keys, every way and all at once: the tram is on its track at every step, wherever it gets to.
    let off = 0;
    const each = () => {
      const p = k.vehiclePose(tram)!;
      if (!ride.index.locate(p.x, p.y, { reach: 0.02, layer: 'ground' })) off++;
    };
    const keys = ['right', 'down', 'left', 'up'] as const;
    for (let n = 0; n < 24; n++) {
      const held = keys.filter((_, i) => (n >> i) & 1 || i === n % 4);
      for (const key of held) anna.k.input.setHeld(key, true);
      await run(server, all, 20, each);
      for (const key of held) anna.k.input.setHeld(key, false);
    }
    expect(off).toBe(0);
    // What a client says it holds beyond the four directions is not heard; a list that is not one moves nothing.
    for (const held of [['fly'], ['right', 'right', 'right', '__proto__'], 'right', null, [{}], Array.from({ length: 1000 }, () => 'right')]) anna.session.send?.({ t: 'keys', held } as never);
    await run(server, all, 10, each);
    expect(off).toBe(0);
    expect(k.faults.list()).toEqual([]);
  }, 900_000);
});
