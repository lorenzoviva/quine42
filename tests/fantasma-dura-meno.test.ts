// T676b (causes 2 and 3 of T675): the ghost lasts less, and a thing does not stand inside the house beside it.
// (1) The program of another size of a structure (ADR-0160) or a model that came with the cards costs nothing: the `ModelDirector` copies it
// while the Sculptor is at work and offline too (orichalcum's «casa di ringhiera a tre piani», Huge, stayed a ghost though its Large was there).
// (2) A Large common house on a lot of 5 × 5 goes past it by 0.6 tiles: what a plan puts outside the lots avoids the box of the structures
// beside it (orichalcum's cast-iron pump at (-1.5; 0.5) inside a common house), from the plan and the classes only, so a place is the same
// before and after its models come.

import { describe, expect, it } from 'vitest';
import { bundledFiles } from '../src/kernel/bundle';
import { memoryStore } from '../src/kernel/repo';
import { MODELS_INDEX } from '../src/kernel/forms';
import { Kernel } from '../src/kernel/kernel';
import { structureModel } from '../src/kernel/modeldirector';
import { overhangCells, OVERHANG_MIN } from '../src/kernel/overhang';
import type { ChunkPlan } from '../src/kernel/agents/cartography';
import { classOf, tilesOf } from '../src/mj/classes';
import { bootComposing, develop, steady, withPlaces } from './world';

const CONCEPT = 'una casa di ringhiera a tre piani';
const LARGE = structureModel(CONCEPT);
const HUGE = structureModel(CONCEPT, 'huge');

/** The seed with the Large of the house of ringhiera in its library: the forge's program, which grows by rules and has no box of its own. */
function withLarge(): Record<string, string> {
  const index = JSON.parse(bundledFiles[MODELS_INDEX]);
  return { ...bundledFiles, [MODELS_INDEX]: JSON.stringify({ ...index, [LARGE]: { class: 'structure', name: CONCEPT, author: 'prova di T676b', seeds: 4 } }), [`models/${LARGE}.xml`]: bundledFiles['models/struttura-fucina.xml'] };
}

/** A Huge house of ringhiera standing in the world, waiting for its model (the composer offers the size the library serves another's program at). */
function standHuge(k: Kernel): void {
  k.ecs.spawn({ pos: { x: 0.5, y: 0.5 }, structure: { concept: CONCEPT, class: 'structure', size: 'huge', model: HUGE } });
}

describe('la copia gratuita di un’altra taglia (T676b, parte 1)', () => {
  it('una Enorme con la sua Grande in libreria non resta fantasma coi modelli locali, nemmeno mentre lo Scultore scolpisce', async () => {
    const k = await Kernel.boot({ files: withLarge(), store: memoryStore(), ai: steady() });
    expect(k.ai.name).toBe('offline');
    expect(k.sculpting.active).toBe(false);
    standHuge(k);
    expect(k.forms.info(HUGE)).toBeUndefined();
    // The Sculptor busy with something else (minutes in a run): what costs nothing does not wait for it.
    const d = k.sculpting as unknown as { busy: boolean; sculpting?: string };
    d.busy = true;
    d.sculpting = 'obj-altro';
    k.sculpting.pump();
    expect(k.forms.info(HUGE)?.size).toBe('huge');
    expect(k.files[`models/${HUGE}.xml`]).toBe(k.files[`models/${LARGE}.xml`]);
    // Its own commit, as the copies online had: the same program of another size, nobody called a model for it.
    expect(k.repo.head().message).toContain("lo stesso programma di un'altra taglia");
  }, 60_000);

  it('non copia ciò che lo Scultore sta scolpendo, né in un mondo fermo dal master o che si legge soltanto', async () => {
    const k = await Kernel.boot({ files: withLarge(), store: memoryStore(), ai: steady() });
    standHuge(k);
    const d = k.sculpting as unknown as { busy: boolean; sculpting?: string };
    d.busy = true;
    d.sculpting = HUGE;
    k.sculpting.pump();
    expect(k.forms.info(HUGE)).toBeUndefined();
    d.busy = false;
    d.sculpting = undefined;
    const pace = k as unknown as { paceHeld(): boolean; readOnly(): string | undefined };
    const held = pace.paceHeld;
    pace.paceHeld = () => true;
    k.sculpting.pump();
    expect(k.forms.info(HUGE)).toBeUndefined();
    pace.paceHeld = held;
    const read = pace.readOnly;
    pace.readOnly = () => 'universe:kernel';
    k.sculpting.pump();
    expect(k.forms.info(HUGE)).toBeUndefined();
    pace.readOnly = read;
    k.sculpting.pump();
    expect(k.forms.info(HUGE)?.size).toBe('huge');
  }, 60_000);
});

describe('una cosa fuori dai lotti non entra nella casa accanto (T676b, parte 2)', () => {
  it('l’impronta visibile: la Grande di 6,25 caselle su un lotto di 5 × 5 prende l’anello attorno, su un lotto di 7 × 7 solo i suoi muri', () => {
    const S = 18;
    const large = Math.max(...tilesOf(classOf('structure')!, 'large').slice(0, 2));
    expect(large).toBe(6.25);
    // orichalcum's lot of (-1,0): cells 2..6, its floor inside the walls.
    const floor = new Set<number>();
    for (let r = 3; r <= 5; r++) for (let c = 3; c <= 5; c++) floor.add(r * S + c);
    const hang = overhangCells([{ x0: 2, y0: 2, x1: 6, y1: 6, side: large }], S, floor);
    // The ring past the lot (the pump stood on its row above), its corners too; the walls under the box; never the floor; nothing farther.
    for (let c = 1; c <= 7; c++) expect(hang.has(1 * S + c) && hang.has(7 * S + c), `${c}`).toBe(true);
    for (let r = 1; r <= 7; r++) expect(hang.has(r * S + 1) && hang.has(r * S + 7), `${r}`).toBe(true);
    expect(hang.has(2 * S + 4)).toBe(true);
    for (const i of floor) expect(hang.has(i)).toBe(false);
    expect([...hang].every((i) => i % S >= 1 && i % S <= 7 && Math.floor(i / S) >= 1 && Math.floor(i / S) <= 7)).toBe(true);
    // On a lot of 7 × 7 it stays on it; a box as wide as its lot covers nothing past it; a complex (side 0) nothing.
    const seven = overhangCells([{ x0: 2, y0: 2, x1: 8, y1: 8, side: large }], S);
    expect([...seven].every((i) => i % S >= 2 && i % S <= 8 && Math.floor(i / S) >= 2 && Math.floor(i / S) <= 8)).toBe(true);
    const onLot = (h: Set<number>) => [...h].every((i) => i % S >= 2 && i % S <= 6 && Math.floor(i / S) >= 2 && Math.floor(i / S) <= 6);
    expect(onLot(overhangCells([{ x0: 2, y0: 2, x1: 6, y1: 6, side: 5 }], S))).toBe(true);
    expect(onLot(overhangCells([{ x0: 2, y0: 2, x1: 6, y1: 6, side: 5 + OVERHANG_MIN / 2 }], S))).toBe(true);
    expect(overhangCells([{ x0: 2, y0: 2, x1: 6, y1: 6, side: 0 }], S).size).toBe(0);
    // At the edge of the place: only its own cells.
    expect([...overhangCells([{ x0: 0, y0: 0, x1: 4, y1: 4, side: large }], S)].every((i) => i >= 0 && i < S * S)).toBe(true);
  });

  /**
   * Places of houses on lots of 3 × 3 with a tile of street around, as thalassa's and aurora's houses of before: the common house is the Medium
   * from the metre (T718, ADR-0377), whose 4 tiles jut out half a tile a side. Before T718 the test stood on orichalcum's lots of 5 × 5, where
   * the common house was a Large jutting out 0.6; there the Medium juts out no more (`tests/media-dal-metro.test.ts`).
   */
  function houseWorld(seed: number): Record<string, string> {
    const layouts = JSON.parse(bundledFiles['modules/world.layouts/manifest.json']);
    layouts.layouts.bricks = {
      name: 'Borgo di mattoni',
      description: 'case strette attorno a una piazza',
      environment: 'mixed',
      program: {
        type: 'sequence',
        children: [
          { type: 'prl', rules: [...'tpsmnrjkw'].map((c) => ({ in: c, out: 'g', p: 1 })) },
          { type: 'one', rules: [{ in: 'ggggg/ggggg/ggggg/ggggg/ggggg', out: '*****/*hhh*/*hfh*/*hdh*/*****' }], steps: 4 },
          { type: 'path', from: 'd', to: 'g', on: 'gp', color: 'p', steps: 4 },
        ],
      },
    };
    const cfg = JSON.parse(bundledFiles['universe.json']);
    return withPlaces({ ...bundledFiles, 'universe.json': JSON.stringify({ ...cfg, seed }), 'modules/world.layouts/manifest.json': JSON.stringify(layouts) }, PLACES, 'bricks');
  }
  const PLACES = ['0,0', '1,0', '0,1', '1,1'];
  /** Many things outside: the pump of orichalcum is one of the plan's objects outside the lots. */
  const crowd = (plan: ChunkPlan): ChunkPlan => ({ ...plan, structures: [], objects: [...plan.objects, ...Array.from({ length: 14 }, () => ({ module: 'obj.chest', where: 'outside' as const })), ...Array.from({ length: 6 }, () => ({ module: 'obj.chest', where: 'anywhere' as const }))] });

  it('su più semi nessuna cosa del piano dentro l’impronta di una casa comune, e il luogo tornato ha le cose dove le aveva', async () => {
    let lots3 = 0, ring = 0, placed = 0;
    for (const seed of [1337, 4242, 90210]) {
      const files = houseWorld(seed);
      const k = await bootComposing({ files, store: memoryStore() }, PLACES, crowd);
      await develop(k);
      const self = k as unknown as { structureBoxes(ch: unknown, plan: ChunkPlan): Array<{ x0: number; y0: number; x1: number; y1: number; side: number }> };
      const S = k.config.chunkSize;
      const where = new Map<string, string>();
      for (const key of PLACES) {
        const ch = k.chunks.get(key)!;
        expect(ch.plan, key).toBeDefined();
        const boxes = self.structureBoxes(ch, ch.plan!);
        lots3 += boxes.filter((b) => b.x1 - b.x0 === 2 && b.side > 3).length;
        const hang = overhangCells(boxes, S, new Set(ch.lots.flatMap((b) => b.floor)));
        const lot = new Set(ch.lots.flatMap((b) => [...b.floor, ...b.walls, ...b.doors]));
        ring += hang.size;
        for (const id of k.ecs.query('origin', 'pos')) {
          const o = (k.ecs.get(id, 'origin') as { key: string }).key;
          if (!o.startsWith(`${key}#o`)) continue;
          const p = k.ecs.get(id, 'pos') as { x: number; y: number };
          const cell = (Math.floor(p.y) - ch.cy * S) * S + (Math.floor(p.x) - ch.cx * S);
          // What the plan asks inside and went into a house stands on its floor: the seed's cottage, 4 tiles on a lot of 3 since T720 (the
          // Medium from the metre), has its floor over the ring too.
          const inside = ch.plan!.objects[Number(o.split('#o')[1])]?.where === 'inside' && k.structureAt(p.x, p.y) !== undefined;
          if (!inside) expect(hang.has(cell), `seme ${seed}, ${o} a ${p.x},${p.y}`).toBe(false);
          // What went into a house waits for its form (`placeInside`): only what stands outside the lots is compared.
          if (!lot.has(cell)) where.set(o, `${p.x},${p.y}`);
          placed++;
        }
      }
      // The same plans laid again, by a kernel on the same universe: every thing where it was (ADR-0353).
      const again = await bootComposing({ files: { ...k.repo.working }, store: memoryStore() }, PLACES, crowd);
      await develop(again);
      for (const id of again.ecs.query('origin', 'pos')) {
        const o = (again.ecs.get(id, 'origin') as { key: string }).key;
        const p = again.ecs.get(id, 'pos') as { x: number; y: number };
        if (where.has(o) && PLACES.some((key) => o.startsWith(`${key}#o`))) expect(`${p.x},${p.y}`, o).toBe(where.get(o));
      }
    }
    // The check means something: lots of 3 × 3 with a Medium past them, and things on the places.
    expect(lots3).toBeGreaterThan(0);
    expect(ring).toBeGreaterThan(0);
    expect(placed).toBeGreaterThan(20);
  }, 240_000);
});
