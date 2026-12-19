// V-059 (T726, ADR-0393): the real doors in a multiplayer game. A client says only the tile of the door it turns (an action of `tile`): the
// server turns the door of a complex its wanderer reaches there, on its own world, never one far away nor one it names; at most
// `LIMITS.doorRate` a second (each makes the collision of a complex again). Of the state only a list of keys goes out, which the mirror reads
// without trusting it; what a module of Lua writes into a form's doors never stops the kernel (rule 7).

import { afterEach, describe, expect, it } from 'vitest';
import { DOOR_ACTION, readFlips } from '../../src/kernel/doors';
import { Kernel } from '../../src/kernel/kernel';
import { LIMITS } from '../../src/session/server';
import type { EntityView } from '../../src/session/protocol';
import { ask, run } from '../fleet';
import { doorsCrowd, spotsOf } from '../porte';

describe('V-059 · le porte vere in molti', () => {
  const chance = Kernel.COMPLEX_CHANCE, blocks = Kernel.COMPLEX_BLOCKS;
  afterEach(() => {
    Kernel.COMPLEX_CHANCE = chance;
    Kernel.COMPLEX_BLOCKS = blocks;
  });

  it('V-059 una porta solo a portata del viandante sul server, cercata dalla casella; un diluvio di porte ha il suo ritmo', async () => {
    const { k, server, anna, all, sid, sp, index } = await doorsCrowd();
    const tile = { t: 'tile' as const, col: Math.floor(sp.x), row: Math.floor(sp.y), action: DOOR_ACTION };
    // A tile out of reach: refused before the kernel; a tile in reach with no door the wanderer reaches: refused by the kernel.
    expect(await ask(server, all, anna.session.act({ ...tile, col: tile.col + 40 }))).toMatchObject({ ok: false });
    expect(await ask(server, all, anna.session.act({ ...tile, col: tile.col - 2, row: tile.row - 2 }))).toMatchObject({ ok: false });
    expect(spotsOf(k, sid)[index].open).toBe(true);
    // What else a message carries names no door: the server looks only at the tile.
    expect(await ask(server, all, anna.session.act({ ...tile, key: '0,0,0,0', sid: 1 } as typeof tile))).toMatchObject({ ok: true });
    expect(spotsOf(k, sid)[index].open).toBe(false);
    // A flood at once: past the door's own burst the world is not even asked.
    const flood = await ask(server, all, Promise.all(Array.from({ length: 30 }, () => anna.session.act(tile))));
    const slowed = flood.filter((r) => r.reason === 'stai andando troppo in fretta: aspetta un momento');
    expect(slowed.length).toBeGreaterThanOrEqual(30 - LIMITS.doorBurst);
    expect(flood.filter((r) => r.ok).length).toBeLessThanOrEqual(LIMITS.doorBurst);
    expect(LIMITS.doorRate).toBeLessThanOrEqual(5);
  }, 600_000);

  it('V-059 dello stato esce solo un elenco di chiavi, letto senza fidarsi; ciò che un modulo scrive nelle porte di una forma non ferma il kernel', async () => {
    const { k, server, bruno, all, sid, sp, complexIn } = await doorsCrowd();
    // What the server sends of the complex: its form's doors a list of keys and nothing else of their state.
    const fc = k.ecs.get(sid, 'form');
    fc.doors = [`${sp.key}@0`, 7, { x: 1 }, '../x', 'a'.repeat(40)] as unknown as string[];
    run(server, all, 6);
    const view: EntityView | undefined = [...bruno.session.entities.values()].find((t) => t.form?.model === fc.model);
    expect(view!.form!.doors).toEqual([`${sp.key}@0`]);
    expect(Object.keys(view!.form!).filter((key) => /door|leaf|flip/i.test(key))).toEqual(['doors']);
    expect(bruno.k.ecs.get(complexIn(bruno), 'form').doors).toEqual([`${sp.key}@0`]);
    // Junk where the doors are (a module of Lua writes forms): the kernel ticks on, the doors as the rule says.
    for (const junk of [5, 'abc', { 0: 'x' }, null, [[1]]]) {
      fc.doors = junk as unknown as string[];
      expect(() => run(server, all, 3)).not.toThrow();
      expect(spotsOf(k, sid).length).toBeGreaterThan(0);
    }
    for (const bad of [5, 'abc', { 0: 'x' }, null, [[1]], ['1,2,3'], ['1,2,3,9']]) expect(readFlips(bad)).toBeUndefined();
  }, 600_000);
});
