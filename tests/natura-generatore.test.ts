// The nature in the terrain generator (T541, from T510): `world.nature()` reached Lua as a userdata and not as a table (until T804), so the
// seed's generator, that checked it with `type(nature) == "table"`, never saw the true relief (ADR-0256) nor the archipelago (ADR-0229):
// its drafts were the continent's of hills in every world. Now it reads them (`is_data`): in a world of true relief the massifs are bare
// rock in the draft too, where the relief rises; in an archipelago the land inside the kernel's islands is land, no lagoon of the
// continent's sea. The relief stays the continent's (the kernel lays its islands over it), and a plan of before (without `ChunkPlan.nature`)
// is laid again on the draft it was planned on.
import { describe, expect, it } from 'vitest';
import { bundledFiles } from '../src/kernel/bundle';
import { Kernel } from '../src/kernel/kernel';
import { MockAiModels } from '../src/kernel/ai/mock';
import { memoryStore } from '../src/kernel/repo';
import type { ChunkRecord, ChunkStore } from '../src/kernel/chunks';
import type { ChunkPlan } from '../src/kernel/agents/cartography';
import { DEFAULT_NATURE } from '../src/kernel/nature';
import { groundAt, islandsOfPlace } from '../src/kernel/islands';
import { LEVEL } from '../src/kernel/relief';

const S = 18;
const WARM = ['temperate', 'desert', 'jungle'];

function files(nature: Record<string, unknown>): Record<string, string> {
  const cfg = JSON.parse(bundledFiles['universe.json']);
  return { ...bundledFiles, 'universe.json': JSON.stringify({ ...cfg, nature: { ...DEFAULT_NATURE, ...nature } }, null, 2) + '\n' };
}
const boot = (nature: Record<string, unknown>, chunks?: ChunkStore) =>
  Kernel.boot({ files: files(nature), store: memoryStore(), ai: new MockAiModels(), ...(chunks ? { chunks } : {}) });

const count = (s: string, c: string) => [...s].filter((x) => x === c).length;

/** The draft's tiles of a square of places, with the relief's level of each (not loaded: the world's field). */
function tilesOf(k: Kernel, R: number, step: number): Array<{ code: string; level: number; x: number; y: number }> {
  const out: Array<{ code: string; level: number; x: number; y: number }> = [];
  for (let cy = -R; cy <= R; cy += step)
    for (let cx = -R; cx <= R; cx += step) {
      const rows = k.placeDraft(cx, cy);
      for (let r = 0; r < S; r++)
        for (let c = 0; c < S; c++) {
          const x = cx * S + c, y = cy * S + r;
          out.push({ code: rows[r][c], level: Math.round(k.groundAt(x + 0.5, y + 0.5) / LEVEL), x, y });
        }
    }
  return out;
}

describe('the nature in the terrain generator (T541)', () => {
  it('Lua receives the nature as a table whose fields it reads (T804), and what it writes in it is its own', async () => {
    const k = await boot({ relief: 'true', geography: 'archipelago', climates: ['temperate'] });
    const sandbox = (k as unknown as { sandbox: { loadModule(id: string, src: string): string | null; run(id: string, fn: string): unknown } }).sandbox;
    expect(sandbox.loadModule('probe', 'local M = {}\nfunction M.f() local n = world.nature(); n.gravity = 9; n.climates[2] = "frozen"; return type(n) .. " " .. n.relief .. " " .. n.geography .. " " .. #world.nature().climates end\nreturn M')).toBeNull();
    expect(sandbox.run('probe', 'f')).toBe('table true archipelago 1');
    expect(k.config.nature).toMatchObject({ gravity: 1, climates: ['temperate'] });
  }, 60_000);

  // A universe that rewrote its generator from the seed of before T541: the check that never saw the nature would begin to see it, now that
  // `type` says "table" (T804), and the ground of its places would move. The kernel goes on not telling it.
  it('a generator with the check of before T541 draws what it drew: the continent of hills, the same relief', async () => {
    const nature = { relief: 'true', geography: 'archipelago', climates: WARM };
    const path = 'modules/world.terrain/logic.lua';
    const seeing = files(nature);
    const old = seeing[path].replaceAll('is_data(nature) and nature.geography', 'type(nature) == "table" and nature.geography').replaceAll('is_data(nature) and nature.relief', 'type(nature) == "table" and nature.relief');
    expect(old).not.toBe(seeing[path]);
    const k = await Kernel.boot({ files: { ...seeing, [path]: old }, store: memoryStore(), ai: new MockAiModels() });
    const today = await boot(nature);
    type Draws = { drawDraft(cx: number, cy: number, before: { nature?: boolean }): string };
    const draw = (of: Kernel, cx: number, cy: number, before: { nature?: boolean } = {}) => (of as unknown as Draws).drawDraft(cx, cy, before);
    let other = 0;
    for (const [cx, cy] of [[0, 0], [4, -3], [-6, 5], [9, 9], [-12, 2]]) {
      expect(draw(k, cx, cy)).toBe(draw(k, cx, cy, { nature: true }));
      if (draw(today, cx, cy) !== draw(k, cx, cy)) other++;
    }
    // The generator of today, that sees it, draws something else there: the test looks where it matters.
    expect(other).toBeGreaterThan(0);
    // To whoever is not that generator the nature is the world's.
    expect(k.nature()).toMatchObject({ relief: 'true', geography: 'archipelago' });
  }, 120_000);

  it('in a world of true relief the massifs are bare rock in the draft, where the relief rises; with hills the draft is the one of before', async () => {
    const hills = await boot({ climates: WARM });
    const real = await boot({ relief: 'true', climates: WARM });
    const before = tilesOf(hills, 10, 2);
    const now = tilesOf(real, 10, 2);
    // The draft follows the nature now: before T541 the two were the same, tile by tile.
    expect(now.map((t) => t.code).join('')).not.toBe(before.map((t) => t.code).join(''));
    const high = now.filter((t) => t.level >= 24);
    expect(high.length).toBeGreaterThan(500);
    // Where the true relief is high, the draft is mountain (bare rock, a boulder, the snow of a cold peak), rarely anything else.
    const rock = high.filter((t) => t.code === 'k' || t.code === 'r' || t.code === 'n').length;
    expect(rock / high.length).toBeGreaterThan(0.9);
    // The drafts of hills drew the massifs as meadows and woods, whatever the relief under them.
    expect(count(before.map((t) => t.code).join(''), 'k')).toBeLessThan(count(now.map((t) => t.code).join(''), 'k'));
  }, 120_000);

  it('in an archipelago the land inside the islands is land: no lagoon where the continent has its sea', async () => {
    const isles = await boot({ geography: 'archipelago', relief: 'true', climates: WARM });
    const land = await boot({ relief: 'true', climates: WARM });
    let sea = 0, lagoon = 0;
    for (let cy = -12; cy <= 12; cy += 3)
      for (let cx = -12; cx <= 12; cx += 3) {
        const features = islandsOfPlace(isles.config.seed, cx, cy, S);
        const mine = isles.placeDraft(cx, cy), theirs = land.placeDraft(cx, cy);
        for (let r = 0; r < S; r++)
          for (let c = 0; c < S; c++) {
            if (groundAt(features, cx * S + c + 0.5, cy * S + r + 0.5).ground !== 'land' || theirs[r][c] !== 'o') continue;
            sea++;
            if (mine[r][c] === 'w' || mine[r][c] === 'o') lagoon++;
          }
      }
    // Before T541 the generator drew the continent's sea there too, and the kernel made every tile of it a lagoon.
    expect(sea).toBeGreaterThan(200);
    expect(lagoon / sea).toBeLessThan(0.2);
  }, 120_000);

  it('the relief stays the continent’s: an archipelago and a continent of true relief have the same generate_relief', async () => {
    const isles = await boot({ geography: 'archipelago', relief: 'true', climates: WARM });
    const land = await boot({ relief: 'true', climates: WARM });
    const run = (k: Kernel, cx: number, cy: number) =>
      (k as unknown as { sandbox: { run(id: string, fn: string, ...a: unknown[]): unknown } }).sandbox.run('world.terrain', 'generate_relief', cx, cy, 7, S);
    for (const [cx, cy] of [[0, 0], [4, -3], [-6, 5], [9, 9]]) expect(run(isles, cx, cy)).toBe(run(land, cx, cy));
  }, 60_000);

  it('a plan of before keeps the draft it was planned on; a new plan says the nature', async () => {
    const nature = { relief: 'true', climates: WARM };
    const hills = await boot({ climates: WARM });
    const real = await boot(nature);
    // A place whose draft changes with the nature.
    let at: [number, number] | undefined;
    for (let r = 2; r < 14 && !at; r++)
      for (const [cx, cy] of [[r, 0], [0, -r], [-r, 0], [0, r], [r, -r], [-r, -r], [r, r]] as Array<[number, number]>)
        if (count(real.placeDraft(cx, cy).join(''), 'k') - count(hills.placeDraft(cx, cy).join(''), 'k') > 40) {
          at = [cx, cy];
          break;
        }
    expect(at).toBeDefined();
    const [cx, cy] = at!;
    const plan = (mark: boolean): ChunkPlan => ({
      place: { name: 'Luogo di prova', description: 'un luogo' },
      layout: 'woods',
      objects: [],
      ground: [],
      fresh: [],
      runes: [],
      vpt: 16,
      swim: true,
      climates: true,
      strataDepth: 6,
      ...(mark ? { nature: true } : {}),
    });
    const store = (mark: boolean): ChunkStore => ({
      async load(key) {
        return key.endsWith(`:${cx},${cy}`) ? ({ plan: plan(mark) } as ChunkRecord) : undefined;
      },
      async save() {},
      async clear() {},
    });
    const draftOf = async (mark: boolean) => {
      const k = await boot(nature, store(mark));
      expect(await k.planAhead(cx, cy)).toBe('noto');
      return k.chunkAt(cx * S + 1, cy * S + 1)!.draft;
    };
    expect(await draftOf(false)).toBe(hills.placeDraft(cx, cy).join(''));
    expect(await draftOf(true)).toBe(real.placeDraft(cx, cy).join(''));
  }, 120_000);
});
