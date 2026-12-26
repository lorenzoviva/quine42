// T743 (ADR-0440): an environment that stamps a dungeon digs halls and corridors in the rock; its box was read as the lot of a building, and a house set
// over it was shut by the rock left between the halls (four houses in eleven of the first places of a new orichalcum). Since T780 the halls are a
// program's, and the layout knows them by itself (tests/timbri-a-programma.test.ts); the places T743 marked keep the drawing they had and its rule.
import { describe, expect, it } from 'vitest';
import { MockAiModels } from '../src/kernel/ai/mock';
import { bundledFiles } from '../src/kernel/bundle';
import { MemoryChunks } from '../src/kernel/chunks';
import { Kernel, type Chunk } from '../src/kernel/kernel';
import { dugOut } from '../src/kernel/layout';
import { memoryStore } from '../src/kernel/repo';
import type { ChunkPlan } from '../src/kernel/agents/cartography';

const box = (w: number, h: number, floor: number) => ({ floor: Array.from({ length: floor }, (_, i) => i), x0: 0, y0: 0, x1: w - 1, y1: h - 1 });

describe('le sale scavate nella roccia non sono un lotto (T743)', () => {
  it('una casa è tutta pavimento dentro i muri, uno scavo no', () => {
    expect(dugOut(box(7, 8, 30))).toBe(false);
    // A partition wall is not a dig.
    expect(dugOut(box(7, 8, 26))).toBe(false);
    expect(dugOut(box(12, 12, 66))).toBe(true);
  });

  it('un luogo nuovo di quell’ambiente non ha case; un piano di prima tiene le sue', async () => {
    const atlas = { regions: [{ id: 'cripte', name: 'Le Cripte', description: 'sale scavate nella roccia', environment: 'dungeon', center: [0, -4], radius: 2 }] };
    const k = await Kernel.boot({ files: { ...bundledFiles, 'world/atlas.json': JSON.stringify(atlas, null, 1) + '\n' }, store: memoryStore(), ai: new MockAiModels(), chunks: new MemoryChunks() });
    for (const [cx, cy] of [[0, -4], [1, -4], [-1, -3]] as const) {
      await k.planAhead(cx, cy);
      const ch = k.chunks.get(`${cx},${cy}`) as Chunk;
      expect(ch.plan).toMatchObject({ layout: 'dungeon', carved: true, stampPrograms: true });
      expect(ch.lots).toEqual([]);
      expect((ch.plan!.structures ?? []).length).toBe(0);
      const lotsOf = (plan: Partial<ChunkPlan>) => (k as unknown as { layoutOf(c: Chunk, p: ChunkPlan, path: string): { result: { lots: unknown[] } } }).layoutOf(ch, plan as ChunkPlan, 'p').result.lots;
      const { stampPrograms: _p, ...marked } = ch.plan!;
      expect(lotsOf(marked)).toEqual([]);
      const { carved: _, footDoors: _d, ...before } = marked;
      expect(lotsOf(before).length).toBeGreaterThan(0);
    }
  }, 120_000);
});
