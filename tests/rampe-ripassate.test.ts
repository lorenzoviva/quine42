// The ramps of a rough place as the levels now are (T671, rule 10, ADR-0250). In a rugged place a later ramp may even again the tiles of a
// ramp laid before (the last-resort regrade of T475, which walks through the tiles already reached): T668 found it in the composed places of
// the offline Far West, where `Network.ramps` kept the path of before, a cliff of 21 levels between two of its tiles. Now every ramp listed
// is walked as it is listed, a regrade that parts from the network anything it reached is undone, and the network is the same however many
// times the place is laid out: composed again, or loaded again from what was saved.

import { describe, expect, it } from 'vitest';
import fixture from './fixtures/rete-rampe-ripassate.json';
import { placeNetwork, STEP, type Network, type NetworkRules, type PlaceGround } from '../src/kernel/network';
import { bundledFiles } from '../src/kernel/bundle';
import { Kernel } from '../src/kernel/kernel';
import { MockAiModels } from '../src/kernel/ai/mock';
import { memoryStore, type KeyValueStore } from '../src/kernel/repo';
import { LEVEL } from '../src/kernel/relief';
import { WORLD_THEMES } from '../src/kernel/themes';

interface Captured {
  S: number;
  levels: number[];
  walked: string;
  swum: string;
  fixed: string;
  cut?: string;
  start: number;
  targets: number[];
  rules: NetworkRules;
}

const groundOf = (c: Captured): PlaceGround => ({
  size: c.S,
  levels: Int16Array.from(c.levels),
  walked: (i) => c.walked[i] === '1',
  swum: (i) => c.swum[i] === '1',
  fixed: (i) => c.fixed[i] === '1',
  ...(c.cut ? { cut: (i: number) => Number(c.cut![i]) } : {}),
});

/** The pairs of a ramp the steps do not walk: tiles not beside each other, or more than a step apart and not both swum. */
function unwalked(g: PlaceGround, net: Network, S: number): string[] {
  const out: string[] = [];
  for (const ramp of net.ramps)
    for (let n = 1; n < ramp.length; n++) {
      const [a, b] = [ramp[n - 1], ramp[n]];
      const beside = Math.abs((a % S) - (b % S)) + Math.abs(Math.floor(a / S) - Math.floor(b / S)) === 1;
      const step = (g.swum(a) && g.swum(b)) || Math.abs(net.levels[a] - net.levels[b]) <= STEP;
      if (!beside || !step) out.push(`${a}→${b} (${net.levels[a]}→${net.levels[b]})`);
    }
  return out;
}

/** The open tiles joined to `from` on the steps of the network's levels. */
function flood(g: PlaceGround, net: Network, S: number, from: number): Uint8Array {
  const open = (i: number) => g.walked(i) || g.swum(i);
  const seen = new Uint8Array(S * S);
  const q = [from];
  seen[from] = 1;
  while (q.length) {
    const i = q.pop()!;
    const c = i % S, r = (i - c) / S;
    for (const [dc, dr] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nc = c + dc, nr = r + dr;
      if (nc < 0 || nr < 0 || nc >= S || nr >= S) continue;
      const n = nr * S + nc;
      if (seen[n] || !open(n) || !((g.swum(i) && g.swum(n)) || Math.abs(net.levels[i] - net.levels[n]) <= STEP)) continue;
      seen[n] = 1;
      q.push(n);
    }
  }
  return seen;
}

describe('the ramps a later ramp crosses (T671, the places of the offline Far West)', () => {
  const places = fixture.places as unknown as Record<string, Captured>;

  for (const [key, c] of Object.entries(places)) {
    it(`${key}: every ramp listed is walked, what the steps join is the network's reach, every target reached or said stranded`, () => {
      const g = groundOf(c);
      const net = placeNetwork(g, c.start, c.targets, c.rules);
      expect(net.roughness).toBe('rugged');
      expect(net.ramps.length).toBeGreaterThan(0);
      expect(unwalked(g, net, c.S), key).toEqual([]);
      // The reach is what the final levels join to the start, tile by tile.
      expect(Array.from(flood(g, net, c.S, c.start))).toEqual(Array.from(net.reach));
      for (const t of c.targets) if (g.walked(t) || g.swum(t)) expect(net.reach[t] === 1 || net.stranded.includes(t), `${key} target ${t}`).toBe(true);
      // Every ramp ends on the network: its first tile and its last are reached.
      for (const ramp of net.ramps) expect([net.reach[ramp[0]], net.reach[ramp.at(-1)!]]).toEqual([1, 1]);
      // Pure: the same ground, the same network.
      const again = placeNetwork(groundOf(c), c.start, c.targets, c.rules);
      expect(again.ramps).toEqual(net.ramps);
      expect(again.moved).toEqual(net.moved);
      expect(Array.from(again.levels)).toEqual(Array.from(net.levels));
    });
  }

  it('(4,-1): the regrade that reaches the northern gate crosses the ramp of the eastern one, and both gates stay reached', () => {
    const c = places['4,-1'];
    const g = groundOf(c);
    const net = placeNetwork(g, c.start, c.targets, c.rules);
    expect(net.stranded).toEqual([]);
    // Two ramps, the second through the tiles of the first: the first is listed as the steps now walk it, from its gate to its end.
    expect(net.ramps).toHaveLength(2);
    const [first, second] = net.ramps;
    expect(second.some((t) => first.includes(t))).toBe(true);
    for (const gate of c.targets.filter((t) => g.fixed(t))) expect(net.reach[gate], `gate ${gate}`).toBe(1);
  });
});

/** The Far West of T503 and T668: a Genesis of the western offline, the places around (4,0) planned. */
async function farWest(store: KeyValueStore): Promise<Kernel> {
  const k = await Kernel.boot({ files: bundledFiles, store, ai: new MockAiModels() });
  expect(await k.runGenesis(WORLD_THEMES.find((t) => t.id === 'western')!.text)).toBe(true);
  return k;
}
const AROUND = [-1, 0, 1].flatMap((cy) => [3, 4, 5].map((cx) => [cx, cy] as const));
const networks = (k: Kernel) =>
  new Map(
    [...k.chunks.values()]
      .filter((ch) => ch.stage === 'planned' && ch.network)
      .map((ch) => [ch.key, { ramps: ch.network!.ramps, moved: ch.ramps, levels: Array.from(ch.network!.levels), reach: Array.from(ch.network!.reach), stranded: ch.network!.stranded }] as const),
  );

describe('the network of a rough place, composed again and loaded again (T671)', () => {
  it('the same ramps, the same earth moved, every ramp walked on the feet; on a reload from the saved world too', async () => {
    const store = memoryStore();
    const k = await farWest(store);
    for (const [cx, cy] of AROUND) await k.planAhead(cx, cy);
    const S = k.config.chunkSize;
    const first = networks(k);
    expect(first.size).toBe(AROUND.length);
    expect([...first.values()].some((n) => n.ramps.length > 1)).toBe(true);
    // Every ramp is walked on the feet: the level the body reads, tile by tile, within a step and no rise.
    for (const ch of [...k.chunks.values()].filter((c) => first.has(c.key))) {
      const level = (i: number) => Math.round(k.groundAt(ch.cx * S + (i % S) + 0.5, ch.cy * S + Math.floor(i / S) + 0.5) / LEVEL);
      const swum = (i: number) => k.palette[ch.tiles[i]]?.layer === 'liquid';
      for (const ramp of ch.network!.ramps)
        for (let n = 1; n < ramp.length; n++) {
          const [a, b] = [ramp[n - 1], ramp[n]];
          if (!(swum(a) && swum(b))) expect(Math.abs(level(a) - level(b)), `${ch.key} ${a}→${b}`).toBeLessThanOrEqual(STEP);
          expect(k.riseOnStep(ch.cx * S + (a % S), ch.cy * S + Math.floor(a / S), ch.cx * S + (b % S), ch.cy * S + Math.floor(b / S)), `${ch.key} ${a}→${b}`).toBe(false);
        }
    }
    // Composed again (the network laid out once more from the plan, as the rise of the console does): the same.
    k.syntheticRise();
    expect(networks(k)).toEqual(first);
    // Loaded again from what was saved: the same plans give the same networks.
    expect(k.saveState()).toBe(true);
    const again = await Kernel.boot({ files: bundledFiles, store, ai: new MockAiModels() });
    for (const [cx, cy] of AROUND) await again.planAhead(cx, cy);
    expect(networks(again)).toEqual(first);
  }, 120_000);
});
