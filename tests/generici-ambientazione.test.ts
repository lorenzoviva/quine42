// T712, ADR-0372: what waits for nothing (a lot with no structure asked in a world with no common house of its own) wears the generic house of
// the world's setting, never the medieval half-timbered house and cottage of the seed in a world of another age; each one is a house one enters
// (the least habitable floor of T700). The medieval setting and aurora keep the seed's (ADR-0134); a building that waits for its own model is
// still its ghost (T690).

import { describe, expect, it } from 'vitest';
import { bundledFiles } from '../src/kernel/bundle';
import { memoryStore } from '../src/kernel/repo';
import { Kernel } from '../src/kernel/kernel';
import { Forms, GENERIC_SETTINGS, InlineRunner, genericSettingOf, habitableParts, isGhostModel, isSettingGeneric, MODELS_INDEX, runForm, settingGenericId, vptOf, type FormComp } from '../src/kernel/forms';
import { examplesFor } from '../src/kernel/agents/sculptor';
import { GENERIC } from '../src/kernel/modeldirector';
import { WORLD_THEMES } from '../src/kernel/themes';
import { partVoxels } from '../src/mj/classes';
import { genericFiles } from '../tools/generici/generici';
import type { FileMap } from '../src/kernel/types';
import { composing, develop, steady, withPlaces } from './world';

const theme = (id: string) => WORLD_THEMES.find((t) => t.id === id)!.text;
const SEED_GENERICS = new Set(['structure', 'building']);

/** The structures of the loaded places that wait for no model of their own (no structure asked, no common house), with the model they wear. */
const worn = (k: Kernel) =>
  k.ecs
    .query('structure', 'form')
    .filter((id) => !(k.ecs.get(id, 'structure') as { model?: string }).model)
    .map((id) => (k.ecs.get(id, 'form') as FormComp).model);

/** Places of lots of 5 × 5 and 4 × 4 with their walls and a door (as `tests/capsula-abitabile.test.ts` writes them), a path from each door. */
const LOTS = ['1,0', '0,1'];
function lotsLayout(files: FileMap): FileMap {
  const layouts = JSON.parse(files['modules/world.layouts/manifest.json']);
  layouts.layouts.lots = {
    name: 'Case di prova',
    description: 'case attorno a una piazza',
    environment: 'mixed',
    program: {
      type: 'sequence',
      children: [
        { type: 'prl', rules: [...'tpsmnrjkw'].map((c) => ({ in: c, out: 'g', p: 1 })) },
        { type: 'one', rules: [{ in: 'ggggggg/ggggggg/ggggggg/ggggggg/ggggggg/ggggggg/ggggggg', out: '*******/*hhhhh*/*hfffh*/*hfffh*/*hfffh*/*hhdhh*/*******' }], steps: 2 },
        { type: 'one', rules: [{ in: 'gggggg/gggggg/gggggg/gggggg/gggggg/gggggg', out: '******/*hhhh*/*hffh*/*hffh*/*hdhh*/******' }], steps: 3 },
        { type: 'path', from: 'd', to: 'g', on: 'gp', color: 'p', steps: 5 },
      ],
    },
  };
  return withPlaces({ ...files, 'modules/world.layouts/manifest.json': JSON.stringify(layouts) }, LOTS, 'lots');
}

/** The seed with places of lots that ask for no structure (each wears the generic of its class), of a theme. */
async function village(themeText?: string): Promise<Kernel> {
  const files = lotsLayout({ ...bundledFiles, ...(themeText ? { 'prompts/theme.md': themeText + '\n' } : {}) });
  const k = await Kernel.boot({ files, store: memoryStore(), ai: steady() });
  composing(k, LOTS, (plan) => ({ ...plan, structures: [] }));
  await develop(k);
  return k;
}

describe('il generico di ogni ambientazione (T712)', () => {
  it('il seme li ha come li scrive il generatore, uno per classe e ambientazione', () => {
    const index = JSON.parse(bundledFiles[MODELS_INDEX]);
    for (const [path, text] of Object.entries(genericFiles(index))) expect(bundledFiles[path], path).toBe(text);
    for (const s of GENERIC_SETTINGS)
      for (const c of ['building', 'structure']) {
        const id = settingGenericId(c, s);
        expect(index[id], id).toMatchObject({ class: c, vpt: 16 });
        expect(isSettingGeneric(id) && GENERIC.has(id), id).toBe(true);
      }
    expect(isSettingGeneric('structure')).toBe(false);
    expect(isSettingGeneric('structure-medievale')).toBe(false);
  });

  it('ognuno si entra: un piano dalla porta, una stanza di almeno 3 × 3 caselle, la porta alta una persona; sta nel suo lotto', () => {
    const forms = new Forms(new InlineRunner());
    forms.load(bundledFiles);
    for (const s of GENERIC_SETTINGS)
      for (const c of ['building', 'structure'] as const) {
        const id = settingGenericId(c, s);
        for (const seed of [1, 2]) {
          const req = forms.request(id, seed, undefined, { bare: true })!;
          const r = runForm(req);
          const vpt = req.vpt ?? vptOf(forms.info(id));
          const m = habitableParts(r.grid, r.palette, vpt, partVoxels(vpt).storey.clear, 0, r.model.actions, req.seed);
          expect(m.storeys.length, id).toBeGreaterThanOrEqual(1);
          expect(Math.max(...m.rooms.map((x) => x.room)) / vpt, id).toBeGreaterThanOrEqual(3);
          expect(Math.max(...m.doors.map((d) => d.height)) / vpt, id).toBeGreaterThanOrEqual(1.85);
          // The small lots are 3 or 4 tiles a side, the large ones 5 or more: a quarter of a tile at most over the smallest.
          expect(Math.max(r.grid.X, r.grid.Y) / vpt, id).toBeLessThanOrEqual(c === 'building' ? 3.5 : 5);
        }
      }
  }, 60_000);

  it("l'ambientazione dal tema della Genesi, se no dal set dei complessi che l'universo dice; altrimenti nessuna", () => {
    expect(genericSettingOf(bundledFiles)).toBe('medievale');
    for (const t of WORLD_THEMES) expect(genericSettingOf({ ...bundledFiles, 'prompts/theme.md': t.text }), t.id).toBe(t.id);
    const own = { ...bundledFiles, 'prompts/theme.md': '# Un mondo mio\nCittà di vetro sul mare.\n' };
    expect(genericSettingOf(own)).toBeUndefined();
    const config = JSON.parse(bundledFiles['universe.json']);
    expect(genericSettingOf({ ...own, 'universe.json': JSON.stringify({ ...config, setting: 'neapolis' }) })).toBe('moderno');
    expect(genericSettingOf({ ...own, 'universe.json': JSON.stringify({ ...config, setting: 'steampunk' }) })).toBe('steampunk');
    expect(genericSettingOf({ ...own, 'universe.json': JSON.stringify({ ...config, setting: 'aurora' }) })).toBe('medievale');
    expect(genericSettingOf({ ...own, 'universe.json': '{' })).toBeUndefined();
  });

  it('Forms.resolve: ciò che non aspetta niente veste la casa della sua ambientazione; ciò che aspetta il suo modello resta il fantasma', () => {
    const forms = new Forms(new InlineRunner());
    forms.load({ ...bundledFiles, 'prompts/theme.md': theme('moderno') });
    expect(forms.resolve(undefined, 'structure')).toBe('structure-moderno');
    expect(forms.resolve(undefined, 'building')).toBe('building-moderno');
    expect(isGhostModel(forms.resolve('casa-che-non-c-e', 'building', { size: 'medium' }))).toBe(true);
    // The other classes keep their generic; a model the library has is itself.
    expect(forms.resolve(undefined, 'monument')).toBe('monument');
    expect(forms.resolve('pozzo', 'building')).toBe('pozzo');
    // A world of its own: the seed's; a library that lost the setting's program: the seed's.
    forms.load({ ...bundledFiles, 'prompts/theme.md': '# Un mondo mio\n' });
    expect(forms.resolve(undefined, 'structure')).toBe('structure');
    const index = JSON.parse(bundledFiles[MODELS_INDEX]);
    delete index['building-moderno'];
    const lost: FileMap = { ...bundledFiles, 'prompts/theme.md': theme('moderno'), [MODELS_INDEX]: JSON.stringify(index) };
    delete lost['models/building-moderno.xml'];
    forms.load(lost);
    expect(forms.resolve(undefined, 'building')).toBe('building');
  });

  it("né esempio dello Scultore né modello da riusare: è la casa di un'età", () => {
    for (const classe of ['building', 'structure']) for (const xml of examplesFor(bundledFiles, classe)) expect(xml).not.toMatch(/T712, ADR-0372/);
  });

  it('aurora (il seme medievale) resta com’è: i lotti senza struttura vestono la Casetta e la Casa a graticcio', async () => {
    const k = await village();
    expect([...new Set(worn(k))].sort()).toEqual([...SEED_GENERICS].sort());
  }, 120_000);

  it('un mondo moderno senza casa comune sua: i lotti senza struttura vestono le case moderne, mai quelle del seme', async () => {
    const k = await village(theme('moderno'));
    expect(k.commonHouse()).toBeUndefined();
    expect([...new Set(worn(k))].sort()).toEqual(['building-moderno', 'structure-moderno']);
  }, 120_000);

  it('una Genesi offline moderna non mostra la Casa a graticcio né la Casetta', async () => {
    const k = await Kernel.boot({ files: bundledFiles, store: memoryStore(), ai: steady() });
    expect(await k.runGenesis(theme('moderno'))).toBe(true);
    expect(k.commonHouse()).toBeUndefined();
    for (let x = -2; x <= 2; x++) for (let y = -2; y <= 2; y++) await k.planAhead(x, y);
    const models = worn(k);
    expect(models.length).toBeGreaterThan(0);
    expect(models.some((m) => SEED_GENERICS.has(m)), models.join(', ')).toBe(false);
    expect(models.some((m) => m === 'building-moderno' || m === 'structure-moderno'), models.join(', ')).toBe(true);
  }, 240_000);
});
