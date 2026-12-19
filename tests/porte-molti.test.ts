// The real doors in a multiplayer game (T726, ADR-0393; criterion 12 of the chain, docs/design/catena-delle-scale.md § 8.1): a door of a
// complex opened or shut by one wanderer from their client is turned on the server's world, and the other wanderer's client sees it so —
// its leaf and its collision — with the next update; the client that turned it showed it at once. The door is found by its tile within the
// wanderer's reach on the server: a client names no door.

import { afterEach, describe, expect, it } from 'vitest';
import { Kernel } from '../src/kernel/kernel';
import { BODY_R } from '../src/kernel/forms';
import type { ThinClient } from '../src/session/thin';
import { ask, run } from './fleet';
import { doorsCrowd, spotsOf } from './porte';

describe('le porte vere in molti (T726)', () => {
  const chance = Kernel.COMPLEX_CHANCE, blocks = Kernel.COMPLEX_BLOCKS;
  afterEach(() => {
    Kernel.COMPLEX_CHANCE = chance;
    Kernel.COMPLEX_BLOCKS = blocks;
  });

  it('Anna chiude la bottega dal suo client: il server la chiude, Bruno la vede chiusa e non ci passa; lui la riapre, Anna la vede aperta', async () => {
    const { k, server, anna, bruno, all, sid, sp, index, ends, face, complexIn, put } = await doorsCrowd();
    expect(sp.open).toBe(true);
    const inAnna = complexIn(anna), inBruno = complexIn(bruno);
    expect(anna.k.doorsNow(inAnna)?.open[index]).toBe(true);
    expect(bruno.k.doorsNow(inBruno)?.open[index]).toBe(true);
    face(anna, ends[0]);
    expect(anna.k.doorInFront()?.key).toBe(sp.key);
    // E on her client: shown at once in her mirror, made on the server.
    const asked = anna.k.interact();
    expect(anna.k.doorsNow(inAnna)?.open[index]).toBe(false);
    await ask(server, all, asked);
    expect(spotsOf(k, sid)[index].open).toBe(false);
    expect(k.ecs.get(sid, 'form').doors).toEqual([`${sp.key}@0`]);
    run(server, all, 6);
    // Bruno's mirror: the leaf and the collision of the door shut.
    expect(bruno.k.ecs.get(inBruno, 'form').doors).toEqual([`${sp.key}@0`]);
    expect(bruno.k.doorsNow(inBruno)?.open[index]).toBe(false);
    const through = (c: ThinClient) => {
      const a = { x: sp.x - sp.nx, y: sp.y - sp.ny }, b = { x: sp.x + sp.nx, y: sp.y + sp.ny };
      return Array.from({ length: 21 }, (_v, t) => ({ x: a.x + ((b.x - a.x) * t) / 20, y: a.y + ((b.y - a.y) * t) / 20 })).every((q) => c.k.free(q.x, q.y, BODY_R, c.k.floorAt(q.x, q.y, sp.floor)));
    };
    expect(through(bruno)).toBe(false);
    // Bruno where Anna was, she a step back: his E opens it again, for Anna too.
    const back = { x: sp.x + (ends[0].x - sp.x) * 1.8, y: sp.y + (ends[0].y - sp.y) * 1.8 };
    put('anna', back.x, back.y);
    put('bruno', ends[0].x, ends[0].y);
    run(server, all, 8);
    face(bruno, ends[0]);
    expect(bruno.k.doorInFront()?.key).toBe(sp.key);
    await ask(server, all, bruno.k.interact());
    run(server, all, 6);
    expect(spotsOf(k, sid)[index].open).toBe(true);
    expect(k.ecs.get(sid, 'form').doors).toBeUndefined();
    expect(anna.k.ecs.get(inAnna, 'form').doors).toBeUndefined();
    expect(anna.k.doorsNow(inAnna)?.open[index]).toBe(true);
    expect(through(anna)).toBe(true);
  }, 600_000);

  it('una porta che il server non gira torna, nel client che l’aveva girata, come il server la ha', async () => {
    const { k, server, anna, bruno, all, sid, sp, index, ends, face, complexIn, put } = await doorsCrowd();
    const inAnna = complexIn(anna);
    // Bruno stands in the doorway on the server: the door does not shut on him.
    put('bruno', sp.x, sp.y);
    run(server, all, 6);
    face(anna, ends[0]);
    const asked = anna.k.interact();
    await ask(server, all, asked);
    run(server, all, 6);
    expect(spotsOf(k, sid)[index].open).toBe(true);
    expect(anna.k.doorsNow(inAnna)?.open[index]).toBe(true);
    expect(bruno.k.doorsNow(complexIn(bruno))?.open[index]).toBe(true);
  }, 600_000);
});
