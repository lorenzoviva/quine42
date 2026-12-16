// The ghost of a building not made yet (T690, ADR-0366): what waits for its own model of class `structure` or `building` is a block of
// translucent cyan at its measures, never the seed's cottage of its class; it blocks as the building will, it has no door, and the model,
// when it arrives, takes its place without laying the place again. In a game of many the mirror wears the ghost the world sends.

import { describe, expect, it } from 'vitest';
import { classOf, tilesOf } from '../src/mj/classes';
import { MockAiModels } from '../src/kernel/ai/mock';
import { bundledFiles } from '../src/kernel/bundle';
import { ghostModelId, ghostProgram, GHOST_VPT, isGhostModel, readGhostId, type FormComp } from '../src/kernel/forms';
import { Kernel } from '../src/kernel/kernel';
import { GENERIC } from '../src/kernel/modeldirector';
import { memoryStore } from '../src/kernel/repo';
import type { FileMap } from '../src/kernel/types';
import { KERNEL_VERSION } from '../src/kernel/version';
import { SessionClient } from '../src/session/client';
import { fakeLink } from '../src/session/protocol';
import { SessionServer } from '../src/session/server';
import { ThinClient } from '../src/session/thin';
import { boot, BAKERY, withBakery } from './world';

/** The structures of a planned chunk with their lot (by the index in their origin). */
function lotsOf(k: Kernel, key: string) {
  const ch = k.chunks.get(key)!;
  const out: Array<{ id: number; lot: (typeof ch.lots)[number] | undefined }> = [];
  for (const id of k.ecs.query('structure', 'origin')) {
    const m = new RegExp(`^${key}#s(\\d+)$`).exec(k.ecs.get(id, 'origin').key);
    if (m) out.push({ id, lot: ch.lots[Number(m[1])] });
  }
  return out;
}

describe('il fantasma di ciò che non è ancora fatto (T690)', () => {
  it("l'id dice le misure, e si legge senza fidarsi", () => {
    expect(ghostModelId([5, 4, 3.75])).toBe('ghost-20-16-15');
    expect(readGhostId('ghost-20-16-15')).toEqual([20, 16, 15]);
    expect(ghostModelId([Number.NaN, -3, 1e9])).toBe('ghost-4-1-256');
    for (const bad of ['ghost-0-1-1', 'ghost-257-1-1', 'ghost-1-1', 'ghost-01-1-1', 'ghost-1-1-1x', '../ghost-1-1-1', 'structure', undefined]) expect(readGhostId(bad), String(bad)).toBeUndefined();
    // One program for every universe: the block, translucent, its edges, no action, no door, nothing that glows.
    const xml = ghostProgram([20, 16, 15]);
    expect(xml).toMatch(/size="20 16 15"/);
    expect(xml).toMatch(/alpha="0\.\d+"/);
    expect(xml).not.toMatch(/<action|glow|door|porta/i);
  });

  it('una cosa di classe edificio che aspetta il suo modello è il fantasma della sua taglia; le altre classi il loro generico', async () => {
    const k = await Kernel.boot({ files: bundledFiles, store: memoryStore(), ai: new MockAiModels() });
    expect(k.forms.resolve('casa-che-non-c-e', 'building', { size: 'medium' })).toBe(ghostModelId(tilesOf(classOf('building')!, 'medium')));
    expect(k.forms.resolve('casa-che-non-c-e', 'structure', { tiles: [5, 6, 4] })).toBe('ghost-20-24-16');
    // What waits for nothing wears the generic as ever (aurora's common houses are the seed's cottages, ADR-0134).
    expect(k.forms.resolve(undefined, 'building')).toBe('building');
    expect(k.forms.resolve(undefined, 'structure')).toBe('structure');
    // A thing, a piece of furniture, a monument: their generic.
    expect(k.forms.resolve('vaso-che-non-c-e', 'object')).toBe('object');
    expect(k.forms.resolve('botte-che-non-c-e', 'furniture')).toBe('furniture');
    expect(k.forms.resolve('statua-che-non-c-e', 'monument')).toBe('monument');
    // A ghost is a building of the kernel, its form a block of its measures with no action.
    const id = 'ghost-12-8-10';
    expect(k.forms.info(id)).toMatchObject({ class: 'building', author: 'kernel', vpt: GHOST_VPT });
    expect(k.forms.usable(id)).toBe(true);
    const f = await k.forms.settled(id, 1);
    expect(f?.status).toBe('ready');
    expect([f!.result!.grid.X, f!.result!.grid.Y, f!.result!.grid.Z]).toEqual([12, 8, 10]);
    expect(Object.keys(f!.result!.actions ?? {})).toEqual([]);
    expect(f!.foot!.every((v) => v === 1)).toBe(true);
    expect(k.forms.compiled(id)).toBeUndefined();
  }, 30_000);

  it('un lotto la cui struttura manca veste il fantasma del lotto, che blocca e non si apre; il modello vero lo sostituisce', async () => {
    const k = await boot();
    const all = lotsOf(k, '0,0');
    const waiting = all.filter(({ id }) => (k.ecs.get(id, 'form') as FormComp).wanted);
    expect(waiting.length).toBeGreaterThan(0);
    for (const { id, lot } of waiting) {
      const fc = k.ecs.get(id, 'form') as FormComp;
      const s = k.ecs.get(id, 'structure') as { class: string; size?: string; concept: string };
      // Never the seed's cottage: the ghost, the lot's footprint as the model looks, the height of the box of its size.
      expect(isGhostModel(fc.model), s.concept).toBe(true);
      const w = lot!.x1 - lot!.x0 + 1, h = lot!.y1 - lot!.y0 + 1;
      const turned = Math.abs(Math.sin(fc.yaw)) > 0.5;
      expect(readGhostId(fc.model)).toEqual([(turned ? h : w) * GHOST_VPT, (turned ? w : h) * GHOST_VPT, Math.round(tilesOf(classOf(s.class)!, s.size)[2] * GHOST_VPT)]);
    }
    // What waits for nothing (the seed's world has no common house of its own) wears the seed's cottage as before.
    for (const { id } of all.filter(({ id }) => !(k.ecs.get(id, 'form') as FormComp).wanted)) expect(GENERIC.has(k.ecs.get(id, 'form').model)).toBe(true);
    const { id: sid } = waiting.find(({ id }) => k.ecs.get(id, 'structure').concept === BAKERY)!;
    const fc = k.ecs.get(sid, 'form') as FormComp;
    const own = fc.wanted!;
    // Its form blocks where the building will stand (rule 10), and its menu has no door to open.
    const form = await k.forms.settled(fc.model, fc.seed);
    expect(form?.status).toBe('ready');
    k.tick(1 / 60);
    const p = k.ecs.get(sid, 'pos');
    expect(k.bodyFree(p.x, p.y, 0.2)).toBe(false);
    expect(k.forms.compiled(fc.model)).toBeUndefined();
    // The Sculptor's program enters the library: the structure wears it, in the same place, without the place laid again.
    const ghost = fc.model;
    expect(k.addModel(own, bundledFiles['models/struttura-fucina.xml'], { class: 'structure', name: BAKERY }, `scultore: ${own}`)).toBe(true);
    expect(k.ecs.alive.has(sid)).toBe(true);
    expect(fc.model).toBe(own);
    expect(fc.wanted).toBeUndefined();
    expect(ghost).not.toBe(own);
  }, 60_000);

  it('in molti lo specchio del client veste il fantasma che il mondo manda, e ne fa la forma da sé', async () => {
    const files: FileMap = { ...bundledFiles, 'universe.json': JSON.stringify({ ...JSON.parse(bundledFiles['universe.json']), kernel: KERNEL_VERSION, game: { mode: 'multiplayer', master: 'me' } }, null, 2) + '\n' };
    const world = await Kernel.boot({ files, store: memoryStore(), ai: new MockAiModels() });
    withBakery(world);
    const server = new SessionServer(world);
    const { server: s, client: c } = fakeLink();
    server.connect(s);
    const session = new SessionClient(c, { id: 'me' });
    await session.ready;
    const mirror = await Kernel.boot({ files: session.files, store: memoryStore(), ai: new MockAiModels(), mirror: true });
    const client = new ThinClient(mirror, session);
    let seen: { model: string; seed: number } | undefined;
    for (let i = 0; i < 400 && !seen; i++) {
      mirror.tick(1 / 60);
      client.frame(1 / 60);
      server.tick(1 / 60);
      await new Promise((r) => setTimeout(r, 5));
      for (const e of mirror.ecs.query('form')) {
        const fc = mirror.ecs.get(e, 'form') as FormComp;
        if (isGhostModel(fc.model)) seen = { model: fc.model, seed: fc.seed };
      }
    }
    expect(seen, 'il fantasma arriva allo specchio').toBeDefined();
    // The world wears the same ghost, and nobody in the mirror wears the seed's cottage in its place.
    expect(world.ecs.query('form').some((e) => world.ecs.get(e, 'form').model === seen!.model)).toBe(true);
    const f = await mirror.forms.settled(seen!.model, seen!.seed);
    expect(f?.status).toBe('ready');
    expect([f!.result!.grid.X, f!.result!.grid.Y, f!.result!.grid.Z]).toEqual(readGhostId(seen!.model));
  }, 120_000);
});
