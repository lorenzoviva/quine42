// One surface for every body of still water (T687, ADR-0358, rules 10 and 0 of the world's physics).
//
// In the paid run 4 of the beta the author saw, in thalassa, bodies of water whose parts ended at different heights. The data: the generator
// draws its ponds with the surface of their banks (`relief_at`: "surface stays continuous with its banks"), on an island's dome one of
// thalassa's from 2 to 14 levels. The simulation: since T504 (ADR-0258) the true relief levels each place alone, every body of water at the
// lowest of its own tiles, so a pond two places share had one surface in each, and a step of up to 10 levels on their border, where the relief
// has none. The drawing only showed it (`terrainmesh`: the side of the higher water). Now the relief gives its still water a surface that is
// a property of the world (`Relief.still`): a body is its water joined where the surfaces are within a step, at the lowest of them (the sea's
// if it meets the sea within a step); the field, the network of a place alone and a thin client all pin it. A cascade stays only where the
// relief has a cliff between two tiles of its water.

import { describe, expect, it } from 'vitest';
import { bundledFiles } from '../src/kernel/bundle';
import { Kernel } from '../src/kernel/kernel';
import { MockAiModels } from '../src/kernel/ai/mock';
import { memoryStore } from '../src/kernel/repo';
import { chunkLevels, laidStill, LEVEL, STILL_REACH, TrueRelief, worldLevels, type ChunkReliefData, type WaterChunk } from '../src/kernel/relief';
import { STEP, type Network } from '../src/kernel/network';
import { WORLD_THEMES } from '../src/kernel/themes';
import { bornBefore } from './idrografia-mondo';

/** A true relief of chunks of side `S` from a function of the world's tile: (surface, bed). */
function reliefOf(S: number, at: (col: number, row: number) => [number, number]): TrueRelief {
  const source = (cx: number, cy: number): ChunkReliefData => {
    const levels = new Int16Array(S * S), bed = new Int16Array(S * S);
    for (let i = 0; i < S * S; i++) [levels[i], bed[i]] = at(cx * S + (i % S), cy * S + Math.floor(i / S));
    return { levels, bed };
  };
  return new TrueRelief(1, S, source, () => {
    throw new Error('no fallback');
  }, false);
}

describe('the still water of the true relief (Relief.still)', () => {
  const S = 6;
  // A pond on a slope across the border of (0,0) and (1,0) (columns 2-9, rows 1-3): its surface 11 at the west, 4 at the east, a level
  // every tile, the bed 4 under it; land all around at its surface plus one.
  const slope = (col: number, row: number): [number, number] => {
    const surf = 11 - Math.max(0, Math.min(7, col - 2));
    return col >= 2 && col <= 9 && row >= 1 && row <= 3 ? [surf, surf - 4] : [surf + 1, surf + 1];
  };

  it('gives a pond two places share one surface, the lowest of its tiles, whichever place is asked first', () => {
    const a = reliefOf(S, slope), b = reliefOf(S, slope);
    // One asks the west place first, the other the east one: the same surfaces.
    const west = [2, 3, 4, 5].map((c) => a.still(c, 2));
    const east = [9, 8, 7, 6].map((c) => b.still(c, 2));
    expect(west).toEqual([4, 4, 4, 4]);
    expect(east).toEqual([4, 4, 4, 4]);
    expect(b.still(2, 1)).toBe(4);
    // Land, and a tile with no water over its bed, have none.
    expect(a.still(0, 0)).toBeUndefined();
    expect(a.still(2, 0)).toBeUndefined();
  });

  it('keeps a cascade where the relief has a cliff between two tiles of its water, and lays a body that meets the sea at the sea', () => {
    // Columns 0-2 a pond at 20-21, columns 3-5 one at 10-11, columns 6-7 at 1-2, beside the shallows (column 8, surface 0) and the sea;
    // its banks (the other rows) a level over it, as the generator has them.
    const water = (col: number): [number, number] => {
      if (col < 0) return [30, 30];
      if (col <= 2) return [20 + (col % 2), 15];
      if (col <= 5) return [10 + (col % 2), 5];
      if (col <= 7) return [col - 5, -2];
      if (col === 8) return [0, -3];
      return [-12, -12];
    };
    const at = (col: number, row: number): [number, number] => {
      if (row === 0) return water(col);
      const bank = Math.max(1, water(col)[0] + 1);
      return col <= 8 ? [bank, bank] : water(col);
    };
    const r = reliefOf(S, at);
    expect([0, 1, 2].map((c) => r.still(c, 0))).toEqual([20, 20, 20]);
    expect([3, 4, 5].map((c) => r.still(c, 0))).toEqual([10, 10, 10]);
    // Within a step of the shallows: the sea's level.
    expect([6, 7, 8].map((c) => r.still(c, 0))).toEqual([0, 0, 0]);
    // The open sea is the sea, levelled as ever.
    expect(r.still(9, 0)).toBeUndefined();
    // A body larger than STILL_REACH (here a river with no end to the west) keeps its tiles' own surfaces.
    expect(STILL_REACH).toBeGreaterThan(2088);
    const endless = reliefOf(S, (col, row) => (row === 0 && col <= 2 ? [20 + Math.abs(col % 2), 15] : [30, 30]));
    expect([0, 1, 2].map((c) => endless.still(c, 0))).toEqual([20, 21, 20]);
  });

  it('pins the same surface in two places levelled alone, and the levels of a place keep it', () => {
    const r = reliefOf(S, slope);
    const wet = (code: string) => code === 'w';
    const tiles = (cx: number) => Array.from({ length: S * S }, (_, i) => (slope(cx * S + (i % S), Math.floor(i / S))[1] < slope(cx * S + (i % S), Math.floor(i / S))[0] ? 'w' : '.')).join('');
    const place = (cx: number): WaterChunk => ({ cx, cy: 0, tiles: tiles(cx) });
    const still = (cx: number) => (_k: number, i: number) => r.still(cx * S + (i % S), Math.floor(i / S));
    const alone = [0, 1].map((cx) => worldLevels([place(cx)], S, wet, (c, row) => r.level(c, row), 0, still(cx), true)[0]);
    // Without the still water each place lay its part at its own lowest tile: 8 at the west, 4 at the east, a step of 4 on the border.
    const before = [0, 1].map((cx) => worldLevels([place(cx)], S, wet, (c, row) => r.level(c, row), 0, undefined, true)[0]);
    expect([before[0][2 * S + 5], before[1][2 * S + 0]]).toEqual([8, 4]);
    expect([alone[0][2 * S + 5], alone[1][2 * S + 0]]).toEqual([4, 4]);
    // The levels of the place (lots and all) hold it: no body of the place flattens it again.
    const held = (cx: number) => (i: number) => tiles(cx)[i] === 'w' && still(cx)(0, i) !== undefined;
    const levels = chunkLevels(tiles(0), S, wet, (c, row) => alone[0][row * S + c], [], true, held(0));
    expect(levels[2 * S + 2]).toBe(4);
  });

  it('lays it on the wire under the same depth (laidStill)', () => {
    const levels = Int16Array.from([9, 5, 7]), bed = Int16Array.from([5, 1, 7]);
    const out = laidStill(levels, bed, (i) => (i === 0 ? 4 : i === 1 ? 5 : undefined));
    expect([...out.levels]).toEqual([4, 5, 7]);
    // The depth under the surface stays the relief's (9 - 5), and the bed stays under the surface.
    expect([...out.bed]).toEqual([0, 1, 7]);
    // Nothing to lay: the same arrays.
    const same = laidStill(levels, bed, () => undefined);
    expect(same.levels).toBe(levels);
    expect(same.bed).toBe(bed);
  });
});

describe('the ponds of thalassa (the archipelago of the seed 1337, offline)', () => {
  it('have one surface across the places, the network of each place reads it as the feet, and no water steps on a border', async () => {
    const ai = new MockAiModels();
    ai.latency = 0;
    const born = await Kernel.boot({ files: bundledFiles, store: memoryStore(), ai });
    expect(await born.runGenesis(WORLD_THEMES.find((t) => t.id === 'pirates')!.text)).toBe(true);
    // Thalassa was born before the hydrography (T702): its ponds are its generator's, the still water of the relief.
    const k = await bornBefore(born);
    expect(k.nature().hydro).toBeUndefined();
    expect(k.nature().relief).toBe('true');
    expect(k.nature().geography).toBe('archipelago');
    for (let cy = 0; cy <= 1; cy++) for (let cx = 0; cx <= 2; cx++) await k.planAhead(cx, cy);
    const S = k.config.chunkSize;
    const level = (c: number, r: number) => Math.round(k.groundAt(c + 0.5, r + 0.5) / LEVEL);
    const liquid = (c: number, r: number) => k.palette[k.tileAt(c, r) ?? '']?.layer === 'liquid';
    const planned = [...k.chunks.values()].filter((ch) => ch.stage === 'planned' && ch.network && ch.cx >= 0 && ch.cx <= 2 && ch.cy >= 0 && ch.cy <= 1);
    expect(planned.length).toBe(6);
    const inBlock = (c: number, r: number) => c >= 0 && c < 3 * S && r >= 0 && r < 2 * S;

    // The pond of the run (T687): on the border of (0,0) and (1,0), at the rows 14-17, the relief at 13-14 on both sides; the place at the
    // west had it at 13, the one at the east at 4.
    for (let r = 14; r <= 17; r++) {
      expect(liquid(17, r) && liquid(18, r), `row ${r}`).toBe(true);
      expect(level(17, r), `row ${r}`).toBe(level(18, r));
    }
    // That body has one surface wherever it is in these places.
    const body = new Set<number>();
    const seen = new Set<string>(['17,14']);
    const queue: Array<[number, number]> = [[17, 14]];
    while (queue.length) {
      const [c, r] = queue.pop()!;
      body.add(level(c, r));
      for (const [dc, dr] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nc = c + dc, nr = r + dr;
        if (!inBlock(nc, nr) || seen.has(`${nc},${nr}`) || !liquid(nc, nr)) continue;
        seen.add(`${nc},${nr}`);
        queue.push([nc, nr]);
      }
    }
    expect(seen.size).toBeGreaterThan(100);
    expect([...body]).toHaveLength(1);

    // No two tiles of water beside each other at different levels but where the relief has a cascade (none in this archipelago).
    for (let r = 0; r < 2 * S; r++)
      for (let c = 0; c < 3 * S; c++) {
        if (!liquid(c, r)) continue;
        for (const [nc, nr] of [[c + 1, r], [c, r + 1]]) {
          if (!inBlock(nc, nr) || !liquid(nc, nr) || level(c, r) === level(nc, nr)) continue;
          const a = k.relief.still(c, r), b = k.relief.still(nc, nr);
          expect(a !== undefined && b !== undefined && Math.abs(a - b) > STEP, `${c},${r} | ${nc},${nr}`).toBe(true);
        }
      }

    // Tile by tile, the network of each place (levelled alone) has the level of the feet (T504).
    for (const ch of planned) {
      const net = ch.network as Network;
      for (let i = 0; i < S * S; i++) expect(level(ch.cx * S + (i % S), ch.cy * S + Math.floor(i / S)), `${ch.key} tile ${i}`).toBe(net.levels[i]);
    }
  }, 120_000);
});
