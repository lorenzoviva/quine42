// The fallback of a world without commons (T673; docs/design/mondo-dalla-libreria.md § 9.4): in neapolis a «Deserto» was born beside the
// park, because outside the regions the composer drew the free environments at par everywhere, and the seed's environments of no age (the
// desert, the jungle, the mountains) say no biome. Now the fallback is the one § 9.4 says: the free environments at par on their biome, in the
// wards (what the neighbours say, never the order of exploration); an environment that says no biome stands on the one its program makes on
// plain ground (`madeBiome`), or on every one where it makes none. The same with the commons the generator writes (T669) and without.

import { describe, expect, it } from 'vitest';
import { MockAiModels } from '../src/kernel/ai/mock';
import { readAtlas, regionAt } from '../src/kernel/atlas';
import { bundledFiles } from '../src/kernel/bundle';
import { composePlace, type ComposeInput } from '../src/kernel/compose';
import { madeBiome, MADE_SHARE, placeBiome, wardOf, type BiomeId } from '../src/kernel/distributions';
import { Kernel } from '../src/kernel/kernel';
import { memoryStore } from '../src/kernel/repo';
import type { FileMap } from '../src/kernel/types';

const palette = () => JSON.parse(bundledFiles['modules/world.terrain/manifest.json']).tiles;

describe('il bioma che un ambiente fa (T673)', () => {
  it('quello che copre più del suolo che cambia, se il suolo che cambia è almeno un quarto', () => {
    const p = palette();
    const of = (codes: string, n = 100) => madeBiome(codes + 'g'.repeat(n - codes.length), p);
    expect(of('')).toBeUndefined();
    expect(of('s'.repeat(96) + 'rrrr')).toBe('sand');
    expect(of('j'.repeat(60))).toBe('jungle');
    // The mountains: rock and snow together are more than a quarter, the rock the most.
    expect(of('r'.repeat(15) + 'n'.repeat(12))).toBe('mountain');
    expect(of('t'.repeat(30))).toBe('forest');
    // A lake in a meadow, a few hedges in a park: under a quarter, every biome.
    expect(of('w'.repeat(11) + 'jjj')).toBeUndefined();
    expect(of('t'.repeat(Math.floor(MADE_SHARE * 100) - 1))).toBeUndefined();
  });
});

describe('il ripiego senza terre comuni (T673)', () => {
  const environments = [
    { id: 'desert', name: 'Deserto', description: 'Dune.', biomes: ['sand'] as BiomeId[] },
    { id: 'woods', name: 'Bosco', description: 'Alberi.', biomes: ['forest'] as BiomeId[] },
    { id: 'parco', name: 'Parco', description: 'Platani.' },
    { id: 'fields', name: 'Campi', description: 'Campi.' },
  ];
  const input = (cx: number, cy: number, wardBiome: BiomeId, biome: BiomeId, seed = 7): ComposeInput => ({
    seed,
    cx,
    cy,
    environments,
    things: [],
    indoor: new Set(),
    fragments: [],
    laid: () => ({ codes: new Set(['g']), structures: [] }),
    commons: { ward: wardOf(seed, cx, cy), wardBiome, biome },
  });

  it('un luogo di prato non è mai un deserto né un bosco: alla pari fra gli ambienti che ci stanno', () => {
    const seen = new Set<string>();
    for (let cx = 0; cx < 400; cx++) seen.add(composePlace(input(cx, 3, 'grassland', 'grassland'))!.layout);
    expect([...seen].sort()).toEqual(['fields', 'parco']);
    // Without the place's biome, as before (L1): the desert too.
    const before = new Set<string>();
    for (let cx = 0; cx < 400; cx++) before.add(composePlace({ ...input(cx, 3, 'grassland', 'grassland'), commons: undefined })!.layout);
    expect(before.has('desert')).toBe(true);
  });

  it('la contrada tira una volta: i luoghi vicini della stessa contrada hanno lo stesso ambiente', () => {
    for (let i = 0; i < 300; i++) {
      const w = wardOf(7, i * 12, 5);
      const here = composePlace(input(w.cx, w.cy, 'grassland', 'grassland'))!.layout;
      for (const [dx, dy] of [[1, 0], [0, 1], [-1, 0], [0, -1]]) {
        const o = wardOf(7, w.cx + dx, w.cy + dy);
        if (o.i === w.i && o.j === w.j) expect(composePlace(input(w.cx + dx, w.cy + dy, 'grassland', 'grassland'))!.layout).toBe(here);
      }
    }
  });

  it('sulla sabbia il deserto entra, e un luogo d’altro bioma in una contrada di bosco tira il suo', () => {
    const sand = new Set<string>();
    for (let cx = 0; cx < 400; cx++) sand.add(composePlace(input(cx, 0, 'sand', 'sand'))!.layout);
    expect(sand.has('desert')).toBe(true);
    expect(sand.has('woods')).toBe(false);
    for (let cx = 0; cx < 400; cx++) expect(['parco', 'fields']).toContain(composePlace(input(cx, 0, 'forest', 'grassland'))!.layout);
  });

  it('su un pianeta, senza contrade: alla pari sul bioma del luogo', () => {
    for (let cx = 0; cx < 400; cx++) expect(['parco', 'fields']).toContain(composePlace({ ...input(cx, 0, 'sand', 'grassland'), commons: { biome: 'grassland' } })!.layout);
  });
});

describe('nel kernel, un mondo senza distribuzioni (T673)', () => {
  const seed = (): FileMap => {
    const cfg = JSON.parse(bundledFiles['universe.json']);
    return { ...bundledFiles, 'universe.json': JSON.stringify({ ...cfg, ai: { ...cfg.ai, coefficients: { chunks: 0 } } }, null, 2) + '\n' };
  };

  it('fuori dalle regioni nessun ambiente sta su un bioma che non è il suo, e due ordini danno gli stessi piani', async () => {
    const files = seed();
    const a = await Kernel.boot({ files, store: memoryStore(), ai: new MockAiModels() });
    const b = await Kernel.boot({ files, store: memoryStore(), ai: new MockAiModels() });
    expect(a.distributions().commons).toBeUndefined();
    const k = a as unknown as { madeBiomes(id: string): BiomeId[] | undefined; genDraft(cx: number, cy: number): string; palette: Record<string, never> };
    // The seed's environments of no age make their biome; a meadow's makes none.
    expect(k.madeBiomes('desert')).toEqual(['sand']);
    expect(k.madeBiomes('jungle')).toEqual(['jungle']);
    expect(k.madeBiomes('fields')).toBeUndefined();
    const atlas = readAtlas(files);
    const list: Array<[number, number]> = [];
    for (let cy = -4; cy <= 4; cy++) for (let cx = -4; cx <= 4; cx++) if ((cx || cy) && !regionAt(atlas, cx, cy)) list.push([cx, cy]);
    const one = new Map<string, unknown>();
    let checked = 0;
    for (const [cx, cy] of list) {
      const plan = await a.composeAt(cx, cy);
      one.set(`${cx},${cy}`, plan);
      if (!plan) continue;
      const made = k.madeBiomes(plan.layout);
      if (made) expect(made).toContain(placeBiome(k.genDraft(cx, cy), k.palette));
      checked++;
    }
    expect(checked).toBeGreaterThan(list.length / 2);
    for (const [cx, cy] of [...list].reverse()) expect(await b.composeAt(cx, cy)).toEqual(one.get(`${cx},${cy}`));
  }, 180_000);
});
