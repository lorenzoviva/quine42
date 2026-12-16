// The environments of the bands of a world with planets (T713, ADR-0384): an environment says the band its places are on (`band`: 0 the orbit,
// 1… a planet); the kernel offers it only there: to the places of that band, to its regions and, for the orbit, to the commons. In astra the
// commons of the station were weighed on the surfaces of the planets (every station environment was a region's), and the start of the station
// was a «Quartiere delle Palazzine» of the third planet.

import { describe, expect, it } from 'vitest';
import { bundledFiles } from '../src/kernel/bundle';
import { Kernel } from '../src/kernel/kernel';
import { MockAiModels } from '../src/kernel/ai/mock';
import type { TextCall } from '../src/kernel/ai/models';
import { memoryStore } from '../src/kernel/repo';
import { DEFAULT_NATURE } from '../src/kernel/nature';
import { environmentBand, onBand, planetPlace } from '../src/kernel/planets';
import { DISTRIBUTIONS_MODULE } from '../src/kernel/distributions';
import { COMMONS_TARGET } from '../src/kernel/library';
import { Validator } from '../src/kernel/validator';
import type { FileMap } from '../src/kernel/types';

const S = 18;
const LAYOUTS = 'modules/world.layouts/manifest.json';
/** The environments of the orbit in the test world; the others are the planet's surface. */
const ORBIT = new Set(['village', 'inn', 'huts', 'ruins']);

/** A world of the void with one planet, its environments marked (or not) with their bands, the commons weighed on every one, as in astra. */
function planetWorld(marked: boolean): FileMap {
  const cfg = JSON.parse(bundledFiles['universe.json']);
  const layouts = JSON.parse(bundledFiles[LAYOUTS]);
  if (marked) for (const [id, l] of Object.entries<Record<string, unknown>>(layouts.layouts)) l.band = ORBIT.has(id) ? 0 : 1;
  const ids = Object.keys(layouts.layouts);
  return {
    ...bundledFiles,
    'universe.json': JSON.stringify({ ...cfg, seed: 23, nature: { ...DEFAULT_NATURE, geography: 'void', sky: 'stars', planets: [{ name: 'Aldora', gravity: 0.7, sky: 'earth', day: 600 }] }, ai: { ...cfg.ai, coefficients: { chunks: 0 } } }, null, 2) + '\n',
    [LAYOUTS]: JSON.stringify(layouts, null, 2) + '\n',
    [`modules/${DISTRIBUTIONS_MODULE}/manifest.json`]: JSON.stringify({ id: DISTRIBUTIONS_MODULE, name: 'Distribuzioni', kind: 'data', commons: { environments: Object.fromEntries(ids.map((id) => [id, 10])), structures: { none: 50, dwelling: 50 }, things: { other: 1 } } }),
  };
}

/** The environments of the places the kernel composes in a square of places. */
async function composed(k: Kernel, x0: number, y0: number, r: number): Promise<Array<{ at: string; layout: string }>> {
  const out: Array<{ at: string; layout: string }> = [];
  for (let y = y0 - r; y <= y0 + r; y++) for (let x = x0 - r; x <= x0 + r; x++) {
    const plan = await k.composeAt(x, y);
    if (plan?.layout) out.push({ at: `${x},${y}`, layout: plan.layout });
  }
  return out;
}

describe('la fascia di un ambiente (T713)', () => {
  it('si legge senza fidarsi: un intero fra 0 e i pianeti del mondo, altrimenti ogni fascia', () => {
    expect(environmentBand(0, 3)).toBe(0);
    expect(environmentBand(3, 3)).toBe(3);
    expect(environmentBand(4, 3)).toBeUndefined();
    expect(environmentBand(1.5, 3)).toBeUndefined();
    expect(environmentBand('1', 3)).toBeUndefined();
    expect(environmentBand(-1, 3)).toBeUndefined();
    // A world without planets: every environment on its one band.
    expect(environmentBand(0, 0)).toBeUndefined();
    expect(onBand({ band: 2 }, 2, 3)).toBe(true);
    expect(onBand({ band: 2 }, 0, 3)).toBe(false);
    expect(onBand({}, 0, 3)).toBe(true);
    expect(onBand({ band: 2 }, 0, 0)).toBe(true);
  });

  it('il validatore vuole una fascia intera, da 0 a 8', () => {
    const v = new Validator({ check: () => undefined } as never);
    const palette = Object.fromEntries([...'gtp'].map((c) => [c, { name: c, color: '#888888', solid: false }]));
    const def = { name: 'Prova', description: 'un prato', environment: 'outdoor' as const, program: { type: 'prl' as const, rules: [{ in: 't', out: 'g', p: 0.5 }] } };
    const drafts = [Array.from({ length: 18 }, () => 'g'.repeat(18))];
    expect(v.validateEnvironment('prova', { ...def, band: 9 }, palette as never, drafts).join(' ')).toContain('band');
    expect(v.validateEnvironment('prova', { ...def, band: 1.5 }, palette as never, drafts).join(' ')).toContain('band');
    expect(v.validateEnvironment('prova', { ...def, band: 2 }, palette as never, drafts).join(' ')).not.toContain('band');
  });
});

describe('un mondo del vuoto coi pianeti: le terre comuni della stazione senza ambienti dei pianeti (T713)', () => {
  const pCx = planetPlace(1, S);

  it('i luoghi dell’orbita prendono solo ambienti dell’orbita, quelli del pianeta solo del pianeta; senza le fasce, come prima, no', async () => {
    const k = await Kernel.boot({ files: planetWorld(true), store: memoryStore(), ai: new MockAiModels() });
    const home = await composed(k, 0, 0, 4);
    expect(home.length).toBeGreaterThan(0);
    for (const p of home) expect(ORBIT.has(p.layout), `${p.at}: ${p.layout}`).toBe(true);
    // The start of the station, a settlement of the orbit.
    expect(ORBIT.has((await k.composeAt(0, 0))!.layout)).toBe(true);
    const planet = await composed(k, pCx + 3, 0, 2);
    expect(planet.length).toBeGreaterThan(0);
    for (const p of planet) expect(ORBIT.has(p.layout), `${p.at}: ${p.layout}`).toBe(false);

    // The same world without the bands: the commons of the station drew the surfaces of the planet (the defect of astra).
    const before = await Kernel.boot({ files: planetWorld(false), store: memoryStore(), ai: new MockAiModels() });
    expect((await composed(before, 0, 0, 4)).some((p) => !ORBIT.has(p.layout))).toBe(true);
  }, 120_000);

  it('l’arricchimento pesa le terre comuni solo sugli ambienti dell’orbita, e rimanda chi ci mette un pianeta', async () => {
    const files = planetWorld(true);
    delete files[`modules/${DISTRIBUTIONS_MODULE}/manifest.json`];
    const deficit = { genre: 'distribution' as const, target: COMMONS_TARGET, key: `distribution:${COMMONS_TARGET}`, distance: 0, want: 1, lack: 1 };
    const k = await Kernel.boot({ files, store: memoryStore(), ai: new MockAiModels() });
    expect(await k.enrich(deficit)).toBe(true);
    const commons = k.distributions().commons!;
    expect(commons.environments.size).toBeGreaterThan(0);
    for (const id of commons.environments.keys()) expect(ORBIT.has(id), id).toBe(true);

    // A Cartographer that weighs the woods of the planet for the commons is sent back, and nothing is written.
    class Woods extends MockAiModels {
      offered: string[] = [];
      async text(call: TextCall): Promise<string> {
        if (call.task === 'library.region') {
          this.offered = (call.data as { environments: string[] }).environments;
          return JSON.stringify({ commons: { environments: [{ environment: 'woods', weight: 1 }], structures: [{ role: 'none', weight: 1 }], things: [{ role: 'other', weight: 1 }] } });
        }
        return super.text(call);
      }
    }
    const ai = new Woods();
    const w = await Kernel.boot({ files, store: memoryStore(), ai });
    // The commons ask the local models where nobody pays (rule 8i): the Cartographer of the test is both.
    w.council.localAiModels = ai;
    expect(await w.enrich(deficit)).toBe(false);
    expect(w.distributions().commons).toBeUndefined();
    expect(ai.offered.length).toBeGreaterThan(0);
    expect(ai.offered.filter((id) => !ORBIT.has(id))).toEqual([]);
  }, 120_000);
});
