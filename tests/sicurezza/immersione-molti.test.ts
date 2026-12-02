// V-055 (T481, ADR-0323): the dive in a multiplayer game. A client says only that its wanderer dives or comes up (an action of `tile` on its own
// tile): the server dives on its world, where it has the wanderer, with its rules (a seabed deep enough, the breath, the energy), keeps the
// depth and decides the reach by it: what lies on the bed is reached only by who the server has down there, whatever the client claims, and
// a refused dive ends in the mirror. Of the others the wire says only how deep they dive, a number the mirror reads without trusting it.

import { describe, expect, it } from 'vitest';
import { DIVE_ACTION, DIVE_WORDS, MAX_DIVE, readDive, SURFACE_ACTION } from '../../src/kernel/dive';
import type { OtherView } from '../../src/session/protocol';
import { many } from '../cala';

describe('V-055 · the dive in a multiplayer game', () => {
  it('V-055 the bed only for who the server has down there: from the surface the chest is refused, a dive refused on the server ends in the mirror', async () => {
    const w = await many();
    // The chest on the bed from the surface: open, take, act on it, all refused by the server, whatever the mirror would do.
    for (const m of [{ t: 'container', entity: w.chest, op: 'open' }, { t: 'container', entity: w.chest, op: 'take', slot: 0 }, { t: 'action', entity: w.chest, action: 'apri' }] as const) {
      const r = await w.ask(m);
      expect(r, JSON.stringify(m)).toMatchObject({ ok: false, reason: DIVE_WORDS.beneath });
    }
    // The mirror thinks itself at the bottom (a dive of its own, deep): the server, which has Anna at the surface, still refuses.
    w.mirror.ecs.set(w.mirror.wandererEntity, 'dive', { depth: MAX_DIVE });
    w.frames(3);
    expect(await w.ask({ t: 'container', entity: w.chest, op: 'open' })).toMatchObject({ ok: false });
    w.mirror.ecs.remove(w.mirror.wandererEntity, 'dive');
    // A dive the server refuses (out of breath there): the mirror's ends.
    w.k.as('anna', () => (w.k.needs()!.oxygen = 5));
    w.frames(1);
    w.mirror.needs()!.oxygen = 100;
    const asked = w.mirror.performMenu(`t:${DIVE_ACTION}`, -1, w.col, w.row);
    expect(w.mirror.diving()).toBeDefined();
    w.frames(2);
    await asked;
    expect(w.mirror.diving()).toBeUndefined();
    expect(w.k.as('anna', () => w.k.diving())).toBeUndefined();
    // Coming up when the server has no dive does nothing; a dive asked from a tile out of reach is refused before the kernel sees it.
    expect(await w.ask({ t: 'tile', col: w.col, row: w.row, action: SURFACE_ACTION })).toMatchObject({ ok: false });
    expect(await w.ask({ t: 'tile', col: w.col + 40, row: w.row, action: DIVE_ACTION })).toMatchObject({ ok: false });
    expect(w.k.as('anna', () => w.k.diving())).toBeUndefined();
  }, 180_000);

  it('V-055 of the others the wire says only how deep they dive, in levels, and the mirror reads it without trusting it', async () => {
    const w = await many();
    w.k.as('anna', () => (w.k.needs()!.oxygen = 100));
    expect(w.k.as('anna', () => w.k.dive())).toBe(true);
    w.frames(60 * 3);
    const seen = w.toldBruno() as OtherView;
    expect(seen.dive).toBeGreaterThan(0);
    expect(Number.isInteger(seen.dive! * 4)).toBe(true);
    // Nothing else of the dive goes out: no flag, no height of the feet, no breath.
    expect(Object.keys(seen).filter((key) => /dive|oxygen|needs|z$/.test(key))).toEqual(['dive']);
    for (const bad of [-1, 0, MAX_DIVE + 0.5, NaN, Infinity, '3', { depth: 3 }, [3], null, undefined]) expect(readDive(bad)).toBeUndefined();
  }, 180_000);
});
