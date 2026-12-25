// The distributions of the weights (T661, ADR-0345; docs/design/mondo-dalla-libreria.md § 9, the L2 of its chain): the roles and the biomes on
// closed axes, the weight of a voice, the module `world.distributions` with a distribution per region and the commons divided into wards. The
// composer draws with the true weights where there are some: on 2 000 places the frequencies stay within a tolerance of the weights; two orders
// of composition give the same plans; a universe without distributions composes as L1; a distribution written badly goes back with the reason.

import { describe, expect, it } from 'vitest';
import { MockAiModels } from '../src/kernel/ai/mock';
import type { TextCall } from '../src/kernel/ai/models';
import { readAtlas, writeAtlas } from '../src/kernel/atlas';
import { bundledFiles } from '../src/kernel/bundle';
import { composePlace, type ComposeInput, type ComposeStructure } from '../src/kernel/compose';
import {
  BIOMES,
  DISTRIBUTIONS_MODULE,
  distributionsErrors,
  drawVoice,
  placeBiome,
  readDistributions,
  ROLES,
  wardOf,
  WARD_SPACING,
  type BiomeId,
} from '../src/kernel/distributions';
import { Kernel } from '../src/kernel/kernel';
import { memoryStore } from '../src/kernel/repo';
import { Validator } from '../src/kernel/validator';
import type { FileMap } from '../src/kernel/types';

/** The local models, with an answer of one's own for a task. */
class Answering extends MockAiModels {
  calls: Array<{ task: string; prompt: string }> = [];
  overrides = new Map<string, (call: TextCall, n: number) => unknown>();
  async text(call: TextCall): Promise<string> {
    const task = call.task ?? '';
    this.calls.push({ task, prompt: call.prompt });
    const fn = this.overrides.get(task);
    const said = fn?.(call, this.calls.filter((c) => c.task === task).length);
    return said === undefined ? super.text(call) : JSON.stringify(said);
  }
}

const share = (counts: Map<string, number>, key: string, total: number) => (counts.get(key) ?? 0) / total;
const tally = (m: Map<string, number>, k: string) => m.set(k, (m.get(k) ?? 0) + 1);

describe('gli assi chiusi e il modulo delle distribuzioni (T661)', () => {
  const v = new Validator(undefined as never);

  it('un ruolo, un peso o un bioma fuori dagli assi tornano col motivo', () => {
    const thing = (extra: Record<string, unknown>) => JSON.stringify({ id: 'obj.sasso', name: 'Sasso', kind: 'entity', appearance: { glyph: 's', color: '#888' }, ...extra });
    expect(v.parseManifest('m/manifest.json', thing({ role: 'nature', weight: 2 })).errors).toEqual([]);
    expect(v.parseManifest('m/manifest.json', thing({ role: 'natura' })).errors.join()).toMatch(/role: uno di dwelling/);
    expect(v.parseManifest('m/manifest.json', thing({ weight: 11 })).errors.join()).toMatch(/weight: un numero da 0 a 10/);
    expect(v.validateFile('models/index.json', JSON.stringify({ 'struttura-mulino': { class: 'structure', name: 'Mulino', role: 'mill' } })).join()).toMatch(/struttura-mulino: role/);
    expect(v.validateFile('models/index.json', JSON.stringify({ 'struttura-mulino': { class: 'structure', name: 'Mulino', role: 'craft', weight: 3 } }))).toEqual([]);
    const env = { name: 'Bosco', description: 'alberi', environment: 'outdoor' as const, program: { type: 'prl', rules: [{ in: 'g', out: 't', p: 0.1 }] } as never };
    expect(v.validateEnvironment('woods', { ...env, biome: ['forest', 'tundra'] }, bundledPalette(), []).join()).toMatch(/biome: uno o più di grassland/);
  });

  it('una distribuzione scritta male torna col motivo, una scritta bene passa', () => {
    const good = { id: 'borgo', name: 'Terra di borghi', structures: { dwelling: 60, shop: 30, none: 10 }, things: { storage: 1 }, entries: { 'obj.pozzo': 2 } };
    const commons = { environments: { woods: 3, fields: 1 }, structures: { none: 1 } };
    const ctx = { environments: new Set(['woods', 'fields', 'village']), quarters: new Set(['vecchio']) };
    expect(distributionsErrors({ distributions: [good], commons }, ctx)).toEqual([]);
    const errs = distributionsErrors(
      {
        distributions: [
          { ...good, structures: { mill: 1 } },
          { ...good, id: 'Borgo Grande' },
          { ...good, things: { nature: -1 } },
          { ...good, quarter: 'nuovo' },
          { id: 'vuota', name: 'Vuota' },
          { ...good, structures: { dwelling: 0 } },
        ],
        commons: { environments: { desert: 1 } },
      },
      ctx,
    );
    expect(errs.join('\n')).toMatch(/structures\.mill: non è un ruolo/);
    expect(errs.join('\n')).toMatch(/id, un nome semplice/);
    expect(errs.join('\n')).toMatch(/things\.nature: un peso da 0 a 100/);
    expect(errs.join('\n')).toMatch(/quarter: un quartiere del modulo dei complessi \(vecchio\)/);
    expect(errs.join('\n')).toMatch(/vuota]: structures o things/);
    expect(errs.join('\n')).toMatch(/structures: almeno un peso sopra 0/);
    expect(errs.join('\n')).toMatch(/id ripetuto/);
    expect(errs.join('\n')).toMatch(/commons\.environments\.desert: non è uno di/);
    // In a module: only in a data module, through the validator of every manifest (rule 2).
    const mod = (extra: Record<string, unknown>) => JSON.stringify({ id: DISTRIBUTIONS_MODULE, name: 'Distribuzioni', kind: 'data', ...extra });
    expect(v.parseManifest('m/manifest.json', mod({ distributions: [good], commons })).errors).toEqual([]);
    expect(v.parseManifest('m/manifest.json', mod({ distributions: [{ ...good, structures: { mill: 1 } }] })).errors.join()).toMatch(/non è un ruolo/);
    expect(v.parseManifest('m/manifest.json', JSON.stringify({ id: 'obj.x', name: 'X', kind: 'entity', appearance: { glyph: 'x', color: '#fff' }, distributions: [good] })).errors.join()).toMatch(/solo in un modulo data/);
  });

  it('si legge senza fidarsi: ciò che è scritto male resta fuori, una per una', () => {
    const d = readDistributions([
      { id: 'b.mod', kind: 'data', distributions: [{ id: 'borgo', name: 'Borgo', structures: { dwelling: 1, mill: 5 } }, { id: 'rotta', name: '', structures: { shop: 1 } }], commons: { environments: { woods: 0 } } },
      { id: 'a.mod', kind: 'data', commons: { environments: { woods: 2, fields: 1 } } },
      { id: 'c.mod', kind: 'entity', distributions: [{ id: 'altra', name: 'Altra', things: { nature: 1 } }] },
    ]);
    expect([...d.byId.keys()]).toEqual([]);
    expect(d.commons?.environments.get('woods')).toBe(2);
    const ok = readDistributions([{ id: 'b.mod', kind: 'data', distributions: [{ id: 'borgo', name: 'Borgo', structures: { dwelling: 1, shop: 2 } }] }]);
    expect(ok.byId.get('borgo')?.weights.structures?.get('shop')).toBe(2);
  });
});

/** The palette of the seed, for the checks that read it. */
function bundledPalette() {
  return JSON.parse(bundledFiles['modules/world.terrain/manifest.json']).tiles;
}

describe('il sorteggio coi pesi (T661)', () => {
  const structures: ComposeStructure[] = [
    { concept: 'casa a corte', size: 'large', role: 'dwelling', weight: 1 },
    { concept: 'casa a torre', size: 'large', role: 'dwelling', weight: 1 },
    { concept: 'casa lunga', size: 'large', role: 'dwelling', weight: 2 },
    { concept: 'bottega', size: 'large', role: 'shop', weight: 1 },
    { concept: 'mercato', size: 'large', role: 'shop', weight: 1 },
    { concept: 'pieve', size: 'large', role: 'worship', weight: 1 },
    { concept: 'senza ruolo', size: 'large' },
  ];
  const input = (over: Partial<ComposeInput> = {}): ComposeInput => ({
    seed: 7,
    cx: 0,
    cy: 1,
    environments: [{ id: 'town', name: 'Paese', description: 'Case.' }],
    things: [
      { id: 'obj.sasso', tiles: ['g'], chance: 0.5, max: 2, role: 'nature' },
      { id: 'obj.cespuglio', tiles: ['g'], chance: 0.5, max: 2, role: 'nature' },
      { id: 'obj.cassa', tiles: ['g'], chance: 0.5, max: 2, role: 'storage' },
      { id: 'obj.cartello', tiles: ['p'], chance: 0.5, max: 2 },
    ],
    indoor: new Set(),
    fragments: [],
    laid: () => ({ codes: new Set(['g', 'p']), structures }),
    ...over,
  });

  it('su 2 000 luoghi le strutture stanno nei pesi dei ruoli, e dentro il ruolo nei pesi delle voci', () => {
    const weights = { structures: new Map([['dwelling', 60], ['shop', 30], ['worship', 10]]) };
    const roles = new Map<string, number>();
    const dwellings = new Map<string, number>();
    const N = 2000;
    for (let cx = 0; cx < N; cx++) {
      const s = composePlace(input({ cx, weights }))!.structures![0];
      const role = structures.find((x) => x.concept === s?.concept)?.role ?? 'none';
      tally(roles, role);
      if (role === 'dwelling') tally(dwellings, s!.concept);
    }
    expect(share(roles, 'dwelling', N)).toBeCloseTo(0.6, 1);
    expect(Math.abs(share(roles, 'dwelling', N) - 0.6)).toBeLessThan(0.035);
    expect(Math.abs(share(roles, 'shop', N) - 0.3)).toBeLessThan(0.035);
    expect(Math.abs(share(roles, 'worship', N) - 0.1)).toBeLessThan(0.025);
    // A voice of no role, where a named role has one, is `other`: weight 0 unless the distribution says it.
    expect(roles.get('none')).toBeUndefined();
    const d = roles.get('dwelling')!;
    expect(Math.abs(share(dwellings, 'casa lunga', d) - 0.5)).toBeLessThan(0.05);
    expect(Math.abs(share(dwellings, 'casa a corte', d) - 0.25)).toBeLessThan(0.05);
  });

  it('«none» lascia la casa comune, «other» pesa ciò che non ha ruolo, `entries` toglie o rinforza una voce', () => {
    const N = 2000;
    const roles = new Map<string, number>();
    const weights = { structures: new Map([['dwelling', 50], ['none', 30], ['other', 20]]), entries: new Map([['casa lunga', 0]]) };
    for (let cx = 0; cx < N; cx++) {
      const s = composePlace(input({ cx, weights }))!.structures![0];
      tally(roles, s ? s.concept : 'nessuna');
    }
    expect(Math.abs(share(roles, 'nessuna', N) - 0.3)).toBeLessThan(0.035);
    // `other`: the voice of no role and those of the roles the distribution does not name (the shops, the church), at par among them.
    const other = ['senza ruolo', 'bottega', 'mercato', 'pieve'].reduce((n, c) => n + share(roles, c, N), 0);
    expect(Math.abs(other - 0.2)).toBeLessThan(0.035);
    expect(Math.abs(share(roles, 'senza ruolo', N) - 0.05)).toBeLessThan(0.02);
    expect(roles.get('casa lunga')).toBeUndefined();
  });

  it('su 2 000 luoghi le cose stanno nei pesi dei ruoli; quante sono lo dicono le loro regole', () => {
    const weights = { things: new Map([['nature', 70], ['storage', 30]]) };
    const roles = new Map<string, number>();
    let total = 0;
    let count = 0;
    let fallback = 0;
    for (let cx = 0; cx < 2000; cx++) {
      const plan = composePlace(input({ cx, weights }))!;
      fallback += composePlace(input({ cx }))!.objects.length;
      count += plan.objects.length;
      for (const o of plan.objects) {
        total++;
        tally(roles, input().things.find((t) => t.id === o.module)?.role ?? 'other');
      }
    }
    expect(count).toBe(fallback);
    expect(Math.abs(share(roles, 'nature', total) - 0.7)).toBeLessThan(0.03);
    expect(Math.abs(share(roles, 'storage', total) - 0.3)).toBeLessThan(0.03);
    expect(roles.get('other')).toBeUndefined();
  });

  it('il sorteggio a due livelli: i tag nell’ordine dell’asse, «other» a 1 solo dove nessun ruolo pesato ha voci', () => {
    const voices = [{ item: 'a', weight: 1, keys: ['a'] }, { item: 'b', weight: 3, keys: ['b'] }];
    const seen = new Map<string, number>();
    for (let h = 0; h < 4000; h++) tally(seen, drawVoice(voices, new Map([['shop', 5]]), undefined, Math.imul(h + 1, 2654435761))!);
    expect(Math.abs(share(seen, 'b', 4000) - 0.75)).toBeLessThan(0.03);
    expect(drawVoice([], new Map([['shop', 1]]), undefined, 1)).toBeUndefined();
    expect(drawVoice(voices, new Map([['shop', 1]]), new Map([['a', 0], ['b', 0]]), 1)).toBeUndefined();
    expect(ROLES).toContain('dwelling');
  });

  it('senza distribuzioni compone come L1: ruoli, pesi e biomi sulle voci non cambiano niente', () => {
    const tagged = input({ environments: [{ id: 'town', name: 'Paese', description: 'Case.', biomes: ['grassland'] }, { id: 'woods', name: 'Bosco', description: 'Alberi.', biomes: ['forest'] }] });
    const bare = input({
      environments: [{ id: 'town', name: 'Paese', description: 'Case.' }, { id: 'woods', name: 'Bosco', description: 'Alberi.' }],
      things: input().things.map(({ role: _r, ...t }) => t),
      laid: () => ({ codes: new Set(['g', 'p']), structures: structures.map(({ role: _r, weight: _w, ...s }) => s) }),
    });
    for (let cx = 0; cx < 200; cx++) expect(composePlace({ ...tagged, cx })).toEqual(composePlace({ ...bare, cx }));
  });
});

describe('le terre comuni e le contrade (T661)', () => {
  const environments = [
    { id: 'woods', name: 'Bosco', description: 'Alberi.', biomes: ['forest'] as BiomeId[] },
    { id: 'grove', name: 'Boschetto', description: 'Radure.', biomes: ['forest', 'grassland'] as BiomeId[] },
    { id: 'fields', name: 'Campi', description: 'Campi.', biomes: ['grassland'] as BiomeId[] },
    { id: 'shore', name: 'Riva', description: 'Sabbia.', biomes: ['sand', 'water'] as BiomeId[] },
  ];
  const base = (cx: number, cy: number, wardBiome: BiomeId, biome: BiomeId, seed = 11): ComposeInput => ({
    seed,
    cx,
    cy,
    environments,
    things: [],
    indoor: new Set(),
    fragments: [],
    laid: () => ({ codes: new Set(['g']), structures: [] }),
    commons: { environments: new Map([['woods', 3], ['grove', 1], ['fields', 2]]), ward: wardOf(seed, cx, cy), wardBiome, biome },
  });

  it('una contrada è una cella attorno a un punto del reticolo: il suo centro è suo, i suoi luoghi vicini', () => {
    const sizes = new Map<string, number>();
    for (let cy = -40; cy < 40; cy++)
      for (let cx = -40; cx < 40; cx++) {
        const w = wardOf(5, cx, cy);
        expect(wardOf(5, w.cx, w.cy)).toEqual(w);
        expect(Math.max(Math.abs(w.cx - cx), Math.abs(w.cy - cy))).toBeLessThan(2 * WARD_SPACING);
        tally(sizes, `${w.i},${w.j}`);
      }
    const mean = [...sizes.values()].reduce((a, b) => a + b, 0) / sizes.size;
    expect(mean).toBeGreaterThan(WARD_SPACING * WARD_SPACING * 0.7);
    expect(mean).toBeLessThan(WARD_SPACING * WARD_SPACING * 1.4);
  });

  it('la contrada tira il suo ambiente una volta, coi pesi delle terre comuni sul bioma del suo centro', () => {
    const N = 2000;
    const seen = new Map<string, number>();
    for (let i = 0; i < N; i++) {
      // The centre of a ward far along a row, and one more place of the same ward: the same environment.
      const w = wardOf(11, i * WARD_SPACING * 3, 0);
      const plan = composePlace(base(w.cx, w.cy, 'forest', 'forest'))!;
      tally(seen, plan.layout);
      const near = [[1, 0], [0, 1], [-1, 0], [0, -1]].map(([dx, dy]) => [w.cx + dx, w.cy + dy]).find(([x, y]) => { const o = wardOf(11, x, y); return o.i === w.i && o.j === w.j; });
      if (near) expect(composePlace(base(near[0], near[1], 'forest', 'forest'))!.layout).toBe(plan.layout);
    }
    expect(Math.abs(share(seen, 'woods', N) - 0.75)).toBeLessThan(0.035);
    expect(Math.abs(share(seen, 'grove', N) - 0.25)).toBeLessThan(0.035);
    expect(seen.get('fields')).toBeUndefined();
    expect(seen.get('shore')).toBeUndefined();
  });

  it('un luogo di un altro bioma tira il suo', () => {
    for (let cx = 0; cx < 300; cx++) expect(['grove', 'fields']).toContain(composePlace(base(cx, 0, 'forest', 'grassland'))!.layout);
  });

  it('un bioma che un ambiente solo tiene, o nessuno, non è una scelta: lo coprono anche quelli del prato, una contrada alla volta (T743)', () => {
    // The beach: only `shore` stands on sand, and the commons do not weigh it: those of the plain ground by their weights. With a weight, it has half of the beach.
    const among = (weights: Array<[string, number]>) => {
      const seen = new Map<string, number>();
      for (let i = 0; i < 2000; i++) {
        const w = wardOf(11, i * WARD_SPACING * 3, 0);
        const on = (x: number, y: number) => composePlace({ ...base(x, y, 'sand', 'sand'), commons: { ...base(x, y, 'sand', 'sand').commons!, environments: new Map(weights) } })!.layout;
        const got = on(w.cx, w.cy);
        tally(seen, got);
        const near = [[1, 0], [0, 1], [-1, 0], [0, -1]].map(([dx, dy]) => [w.cx + dx, w.cy + dy]).find(([x, y]) => { const o = wardOf(11, x, y); return o.i === w.i && o.j === w.j; });
        if (near) expect(on(near[0], near[1])).toBe(got);
      }
      return seen;
    };
    const none = among([['woods', 3], ['grove', 1], ['fields', 2]]);
    expect(none.get('shore')).toBeUndefined();
    // Never what stands on another ground alone: no wood on the beach, no jungle on the snow.
    expect(none.get('woods')).toBeUndefined();
    expect(Math.abs(share(none, 'fields', 2000) - 2 / 3)).toBeLessThan(0.035);
    const one = among([['woods', 3], ['grove', 1], ['fields', 2], ['shore', 1]]);
    expect(Math.abs(share(one, 'shore', 2000) - 0.5)).toBeLessThan(0.035);
    expect(Math.abs(share(one, 'fields', 2000) - 1 / 3)).toBeLessThan(0.035);
  });

  it('il bioma di un luogo è il più della sua bozza', () => {
    const palette = bundledPalette();
    expect(placeBiome('tttgg', palette)).toBe('forest');
    expect(placeBiome('wwwoyg', palette)).toBe('water');
    expect(placeBiome('kkrsg', palette)).toBe('mountain');
    expect(placeBiome('????', palette)).toBe('grassland');
    expect(BIOMES).toContain(placeBiome('nnnjjs', palette));
  });
});

describe('nel kernel (T661)', () => {
  /** The seed with the knob of the new places at zero, its environments on their biomes, a distribution for every region and the commons. */
  function weighted(): FileMap {
    const files = { ...bundledFiles };
    const cfg = JSON.parse(files['universe.json']);
    files['universe.json'] = JSON.stringify({ ...cfg, ai: { ...cfg.ai, coefficients: { chunks: 0 } } }, null, 2) + '\n';
    const lp = 'modules/world.layouts/manifest.json';
    const lm = JSON.parse(files[lp]);
    const biome: Record<string, string[]> = { woods: ['forest'], fields: ['grassland'], lake: ['water'], mountains: ['mountain'], desert: ['sand'], jungle: ['jungle'], village: ['grassland'], harbour: ['water', 'sand'] };
    for (const [id, b] of Object.entries(biome)) if (lm.layouts[id]) lm.layouts[id].biome = b;
    files[lp] = JSON.stringify(lm, null, 2) + '\n';
    const atlas = readAtlas(files);
    files['world/atlas.json'] = writeAtlas({ regions: atlas.regions.map((r) => ({ ...r, distribution: 'borgo' })) });
    files[`modules/${DISTRIBUTIONS_MODULE}/manifest.json`] = JSON.stringify({
      id: DISTRIBUTIONS_MODULE,
      name: 'Distribuzioni',
      kind: 'data',
      distributions: [{ id: 'borgo', name: 'Terra di borghi', structures: { dwelling: 6, none: 4 }, things: { other: 1 } }],
      commons: { environments: { woods: 3, fields: 2, lake: 1, mountains: 1, desert: 1, jungle: 1 }, structures: { none: 1 } },
    });
    return files;
  }

  const places = (r: number) => {
    const out: Array<[number, number]> = [];
    for (let cy = -r; cy <= r; cy++) for (let cx = -r; cx <= r; cx++) out.push([cx, cy]);
    return out;
  };

  it('due ordini di composizione danno gli stessi piani, su due kernel', async () => {
    const files = weighted();
    const a = await Kernel.boot({ files, store: memoryStore(), ai: new MockAiModels() });
    const b = await Kernel.boot({ files, store: memoryStore(), ai: new MockAiModels() });
    expect(a.distributions().commons).toBeDefined();
    const list = places(5);
    const one = new Map<string, unknown>();
    for (const [cx, cy] of list) one.set(`${cx},${cy}`, await a.composeAt(cx, cy));
    for (const [cx, cy] of [...list].reverse()) expect(await b.composeAt(cx, cy)).toEqual(one.get(`${cx},${cy}`));
    // The commons draw by wards: fewer changes of environment between neighbours than at par.
    const layouts = new Map([...one].map(([k, p]) => [k, (p as { layout: string } | undefined)?.layout]));
    let same = 0, pairs = 0;
    for (const [cx, cy] of list) {
      const here = layouts.get(`${cx},${cy}`);
      const right = layouts.get(`${cx + 1},${cy}`);
      if (here && right) [pairs, same] = [pairs + 1, same + (here === right ? 1 : 0)];
    }
    expect(same / pairs).toBeGreaterThan(0.3);
  }, 120_000);

  it('un universo senza distribuzioni compone coi pesi di ripiego: un bioma detto vale quanto lo stesso bioma fatto (T673)', async () => {
    const files = weighted();
    delete files[`modules/${DISTRIBUTIONS_MODULE}/manifest.json`];
    // The environments whose program makes the biome they say (`madeBiome`) compose alike without saying it.
    const lp = 'modules/world.layouts/manifest.json';
    const lm = JSON.parse(files[lp]);
    for (const id of ['woods', 'desert', 'jungle', 'mountains']) delete lm.layouts[id].biome;
    const plain = { ...files, [lp]: JSON.stringify(lm, null, 2) + '\n' };
    const a = await Kernel.boot({ files, store: memoryStore(), ai: new MockAiModels() });
    const b = await Kernel.boot({ files: plain, store: memoryStore(), ai: new MockAiModels() });
    expect(a.distributions().byId.size).toBe(0);
    for (const [cx, cy] of places(3)) expect(await a.composeAt(cx, cy)).toEqual(await b.composeAt(cx, cy));
  }, 120_000);

  it('la Genesi scrive le distribuzioni, le terre comuni e la distribuzione delle regioni; ciò che è scritto male torna col motivo', async () => {
    const ai = new Answering();
    const k = await Kernel.boot({ files: bundledFiles, store: memoryStore(), ai });
    // The first answer is written badly; the second time the local models answer.
    ai.overrides.set('genesis.distributions', (_call, n) =>
      n === 1 ? { distributions: [{ id: 'borgo', name: 'Borgo', structures: [{ role: 'mill', weight: 1 }], things: [] }], commons: { environments: [{ environment: 'woods', weight: 1 }], structures: [], things: [] }, regions: [] } : undefined,
    );
    await k.drawGenesisDistributions();
    const asked = ai.calls.filter((c) => c.task === 'genesis.distributions');
    expect(asked).toHaveLength(2);
    expect(asked[1].prompt).toMatch(/SOME DISTRIBUTIONS WERE INVALID.*structures\.mill: non è un ruolo/s);
    const m = JSON.parse(k.files[`modules/${DISTRIBUTIONS_MODULE}/manifest.json`]);
    expect(m.kind).toBe('data');
    expect(distributionsErrors(m, { environments: new Set(Object.keys(k.content.layouts)) })).toEqual([]);
    expect(k.distributions().byId.size).toBeGreaterThan(0);
    expect(k.distributions().commons).toBeDefined();
    const regions = readAtlas(k.files).regions.filter((r) => !r.master && r.island === undefined);
    expect(regions.length).toBeGreaterThan(0);
    for (const r of regions) expect(k.distributions().byId.has(r.distribution!)).toBe(true);
  }, 120_000);
});
