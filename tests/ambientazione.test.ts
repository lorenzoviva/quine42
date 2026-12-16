// The setting of the world said (T620, ADR-0310; D5 A of T596): `universe.json → setting` names the structural set a universe's complexes are
// woven of. The Genesis writes it with `complexes` for a theme of the list; the migration 0.12 → 0.13 writes it once for a universe of before,
// from its name or its theme's title (orichalcum, whose Italian theme is not the seed's word for word, is steampunk); the kernel reads it
// before the theme's text (`complexModuleOf`), and the master may choose it. Offline: the universes of lab/banco/universi-cloud/ as they are
// on disk, the local models only.

import { describe, expect, it } from 'vitest';
import { readAtlas } from '../src/kernel/atlas';
import { bundledFiles } from '../src/kernel/bundle';
import { complexModuleOf } from '../src/kernel/complex';
import { Kernel } from '../src/kernel/kernel';
import { MIGRATIONS, migrateUniverse, settingFor0_13 } from '../src/kernel/migrations';
import { MockAiModels } from '../src/kernel/ai/mock';
import type { TextCall } from '../src/kernel/ai/models';
import { memoryStore } from '../src/kernel/repo';
import { themeOfText, WORLD_THEMES } from '../src/kernel/themes';
import { readConfig } from '../src/kernel/universe';
import { prepareUniverse } from '../src/kernel/universes';
import { KERNEL_CONTRACT } from '../src/kernel/version';
import type { FileMap } from '../src/kernel/types';
import { leggiUniverso } from '../lab/banco/universi-cloud/strumenti/carica';

const json = (s: string | undefined) => JSON.parse(s ?? '{}');
const withConfig = (files: FileMap, patch: Record<string, unknown>): FileMap => ({ ...files, 'universe.json': JSON.stringify({ ...json(files['universe.json']), ...patch }, null, 2) + '\n' });
/** A universe of the cloud as it is on disk, loaded as the pages load it: ported to this contract, then given the seed's new files. */
const loaded = (name: string) => prepareUniverse(leggiUniverso(`lab/banco/universi-cloud/${name}`).files, bundledFiles);

describe('la migrazione 0.12 → 0.13 (T620)', () => {
  it('è un passo della catena, prima della Media dal metro (0.13 → 0.14, T718); i piani restano come sono', () => {
    expect(KERNEL_CONTRACT).toBe('0.14');
    const step = MIGRATIONS.find((m) => m.from === '0.12');
    expect(step).toMatchObject({ from: '0.12', to: '0.13' });
    expect(step?.migratePlan).toBeUndefined();
    expect(MIGRATIONS.at(-1)).toMatchObject({ from: '0.13', to: '0.14' });
  });

  it('dice steampunk per orichalcum su disco, il cui tema italiano non è quello del seme: il kernel la riconosce, coi complessi accesi', async () => {
    const disk = leggiUniverso('lab/banco/universi-cloud/orichalcum').files;
    expect(disk['prompts/theme.md']).toMatch(/^# Tema: Le Città del Vapore/);
    expect(themeOfText(disk['prompts/theme.md'])).toBeUndefined();
    const up = loaded('orichalcum');
    expect(up.applied.at(-2)).toMatch(/^0\.12→0\.13:/);
    expect(up.applied.at(-1)).toMatch(/^0\.13→0\.14:/);
    expect(json(up.files['universe.json'])).toMatchObject({ name: 'orichalcum', setting: 'steampunk', kernels: { from: KERNEL_CONTRACT } });
    expect(json(up.files['universe.json']).complexes).toBeUndefined();
    // Before T620 the kernel read it from the theme's text only: none.
    expect(complexModuleOf(up.files, themeOfText(up.files['prompts/theme.md'])?.id)).toBeUndefined();
    expect(complexModuleOf(up.files, undefined, 'steampunk')?.id).toBe('bricks.steampunk');
    const k = await Kernel.boot({ files: withConfig(up.files, { complexes: true }), store: memoryStore(), ai: new MockAiModels() });
    expect(k.config.setting).toBe('steampunk');
    expect(k.complexModule()?.id).toBe('bricks.steampunk');
  }, 60_000);

  it('dice neapolis e aurora dal nome dell’universo (aurora è il seme, qui come un universo del contratto 0.12)', () => {
    expect(json(loaded('neapolis').files['universe.json']).setting).toBe('neapolis');
    const aurora = withConfig(bundledFiles, { kernel: '0.12.15', kernels: { from: '0.12' } });
    expect(json(migrateUniverse(aurora).files['universe.json'])).toMatchObject({ name: 'aurora', setting: 'aurora' });
  });

  it('non la inventa per un tema scritto a mano né per un tema senza set (sidera), e non tocca ciò che l’universo dice già', () => {
    expect(json(loaded('sidera').files['universe.json']).setting).toBeUndefined();
    expect(settingFor0_13('valle', '# Tema: Un regno di pastori\n\nPecore e colline.')).toBeUndefined();
    expect(settingFor0_13('valle', '')).toBeUndefined();
    expect(settingFor0_13('valle', undefined)).toBeUndefined();
    const of0_12 = (patch: Record<string, unknown>, theme: string): FileMap => ({
      'universe.json': JSON.stringify({ name: 'valle', kernel: '0.12.15', kernels: { from: '0.12' }, theme: 'prompts/theme.md', ...patch }, null, 2) + '\n',
      'prompts/theme.md': theme,
    });
    const steam = WORLD_THEMES.find((t) => t.id === 'steampunk')!.text;
    expect(json(migrateUniverse(of0_12({}, steam)).files['universe.json']).setting).toBe('steampunk');
    expect(json(migrateUniverse(of0_12({}, '\n  # Theme:  The Big City, the Nineties \r\n\nA city.')).files['universe.json']).setting).toBe('neapolis');
    expect(json(migrateUniverse(of0_12({ setting: 'aurora' }, steam)).files['universe.json']).setting).toBe('aurora');
    // The name says it before the theme.
    expect(settingFor0_13('neapolis', steam)).toBe('neapolis');
  });
});

describe('il kernel legge l’ambientazione detta (T620, T676c)', () => {
  it('prima del testo del tema, mai dal nome dell’universo; una detta che nessun modulo ha non ne prende un’altra', () => {
    const medieval = themeOfText(bundledFiles['prompts/theme.md'])?.id;
    expect(complexModuleOf(bundledFiles, medieval)?.setting).toBe('aurora');
    expect(complexModuleOf(bundledFiles, medieval, 'neapolis')?.setting).toBe('neapolis');
    expect(complexModuleOf(bundledFiles, medieval, 'atlantide')).toBeUndefined();
    expect(complexModuleOf(bundledFiles, 'futuristico')).toBeUndefined();
    expect(complexModuleOf(bundledFiles, undefined)).toBeUndefined();
    // Only a simple name is read.
    expect(readConfig(withConfig(bundledFiles, { setting: 'Steam Punk!' })).config.setting).toBeUndefined();
    expect(readConfig(withConfig(bundledFiles, { setting: 'steampunk' })).config.setting).toBe('steampunk');
  });

  it('un universo chiamato «aurora», senza setting e col tema futuristico (o senza set), non prende bricks.aurora (T676c)', async () => {
    for (const themeId of ['futuristico', 'pirates', 'space'] as const) {
      const theme = WORLD_THEMES.find((t) => t.id === themeId)!.text;
      const files: FileMap = { ...withConfig(bundledFiles, { name: 'aurora' }), 'prompts/theme.md': theme };
      const k = await Kernel.boot({ files, store: memoryStore(), ai: new MockAiModels() });
      expect(k.config.name).toBe('aurora');
      expect(k.config.setting).toBeUndefined();
      expect(k.complexModule(), themeId).toBeUndefined();
    }
    const hand: FileMap = { ...withConfig(bundledFiles, { name: 'aurora' }), 'prompts/theme.md': '# Theme: A world of glass\n\nNothing medieval.' };
    const kh = await Kernel.boot({ files: hand, store: memoryStore(), ai: new MockAiModels() });
    expect(kh.complexModule()).toBeUndefined();
    // With the seed's medieval theme and no setting, it still comes from the theme.
    const km = await Kernel.boot({ files: bundledFiles, store: memoryStore(), ai: new MockAiModels() });
    expect(km.complexModule()?.id).toBe('bricks.aurora');
  }, 60_000);

  it('a complessi spenti il Cartografo (Genesi e arricchimento) non riceve quartieri; a complessi accesi sì (T676c)', async () => {
    class Spy extends MockAiModels {
      readonly name = 'prova' as 'offline';
      calls: TextCall[] = [];
      override?: (call: TextCall, n: number) => unknown;
      async text(call: TextCall): Promise<string> {
        this.calls.push(call);
        const out = this.override?.(call, this.calls.filter((c) => c.task === call.task).length);
        return out === undefined ? super.text(call) : JSON.stringify(out);
      }
    }
    const region = readAtlas(bundledFiles).regions.find((r) => !r.master && r.island === undefined)!;
    const deficit = { genre: 'distribution' as const, target: region.id, key: `distribution:${region.id}`, distance: 0, want: 1, lack: 1 };

    // Complexes off (even with `setting: 'aurora'`): no quarters to the Cartographer at Genesis or enrichment, and a quarter answered is rejected.
    const offFiles = withConfig(bundledFiles, { setting: 'aurora' });
    const spyOffGenesis = new Spy();
    spyOffGenesis.override = (call, n) =>
      call.task === 'genesis.distributions' && n === 1
        ? {
            distributions: [{ id: 'borgo', name: 'Borgo', structures: [{ role: 'dwelling', weight: 1 }], things: [], quarter: 'borgo' }],
            commons: { environments: [{ environment: 'woods', weight: 1 }], structures: [{ role: 'none', weight: 1 }], things: [] },
            regions: [{ region: region.name, distribution: 'borgo' }],
          }
        : undefined;
    const kOff = await Kernel.boot({ files: offFiles, store: memoryStore(), ai: spyOffGenesis });
    expect(kOff.config.complexes).not.toBe(true);
    expect(kOff.complexModule()?.id).toBe('bricks.aurora');
    await kOff.drawGenesisDistributions();
    const genOff = spyOffGenesis.calls.filter((c) => c.task === 'genesis.distributions');
    expect(genOff).toHaveLength(2);
    expect((genOff[0].data as { quarters?: string[] }).quarters).toEqual([]);
    expect(genOff[0].schema?.properties?.distributions?.items?.properties?.quarter).toBeUndefined();
    expect(genOff[1].prompt).toMatch(/quarter: un quartiere del modulo dei complessi \(nessuno\)/);

    const spyOffEnrich = new Spy();
    const kOffEnrich = await Kernel.boot({ files: offFiles, store: memoryStore(), ai: spyOffEnrich });
    expect(await kOffEnrich.enrich(deficit)).toBe(true);
    const enrOff = spyOffEnrich.calls.filter((c) => c.task === 'library.region');
    expect(enrOff).toHaveLength(1);
    expect((enrOff[0].data as { quarters?: string[] }).quarters).toEqual([]);
    expect(enrOff[0].schema?.properties?.distribution?.properties?.quarter).toBeUndefined();

    // Complexes on: quarters are offered at both Genesis and enrichment.
    const onFiles = withConfig(bundledFiles, { complexes: true, setting: 'aurora' });
    const spyOn = new Spy();
    const kOn = await Kernel.boot({ files: onFiles, store: memoryStore(), ai: spyOn });
    await kOn.drawGenesisDistributions();
    const genOn = spyOn.calls.filter((c) => c.task === 'genesis.distributions');
    expect(genOn).toHaveLength(1);
    expect((genOn[0].data as { quarters?: string[] }).quarters).toEqual(['borgo', 'contrada']);
    expect(genOn[0].schema?.properties?.distributions?.items?.properties?.quarter?.enum).toEqual(['borgo', 'contrada']);

    const spyOnEnrich = new Spy();
    const kOnEnrich = await Kernel.boot({ files: onFiles, store: memoryStore(), ai: spyOnEnrich });
    expect(await kOnEnrich.enrich(deficit)).toBe(true);
    const enrOn = spyOnEnrich.calls.filter((c) => c.task === 'library.region');
    expect(enrOn).toHaveLength(1);
    expect((enrOn[0].data as { quarters?: string[] }).quarters).toEqual(['borgo', 'contrada']);
    expect(enrOn[0].schema?.properties?.distribution?.properties?.quarter?.enum).toEqual(['borgo', 'contrada']);
  }, 120_000);

  it('la Genesi la scrive con i complessi per un tema dell’elenco, e niente per un tema scritto a mano', async () => {
    const steam = WORLD_THEMES.find((t) => t.id === 'steampunk')!.text;
    const k = await Kernel.boot({ files: bundledFiles, store: memoryStore(), ai: new MockAiModels() });
    expect(await k.runGenesis(steam)).toBe(true);
    expect(json(k.repo.working['universe.json'])).toMatchObject({ complexes: true, setting: 'steampunk' });
    expect(k.config.setting).toBe('steampunk');
    expect(k.complexModule()?.id).toBe('bricks.steampunk');
    const h = await Kernel.boot({ files: bundledFiles, store: memoryStore(), ai: new MockAiModels() });
    expect(await h.runGenesis('un regno di pastori sulle colline')).toBe(true);
    expect(json(h.repo.working['universe.json']).setting).toBeUndefined();
    expect(json(h.repo.working['universe.json']).complexes).toBeUndefined();
  }, 120_000);

  it('il master la sceglie fra quelle dei suoi moduli, o la toglie, con un commit', async () => {
    const k = await Kernel.boot({ files: bundledFiles, store: memoryStore(), ai: new MockAiModels() });
    expect(k.complexSettings()).toEqual(expect.arrayContaining(['aurora', 'neapolis', 'steampunk']));
    expect(k.complexModule()?.setting).toBe('aurora');
    expect(k.setSetting('atlantide')).toMatchObject({ ok: false });
    expect(k.setSetting('steampunk')).toMatchObject({ ok: true });
    expect(json(k.repo.working['universe.json']).setting).toBe('steampunk');
    expect(json(k.repo.head().files['universe.json']).setting).toBe('steampunk');
    expect(k.complexModule()?.setting).toBe('steampunk');
    expect(k.setSetting('steampunk')).toMatchObject({ ok: false, reason: 'niente cambia' });
    expect(k.setSetting(null)).toMatchObject({ ok: true });
    expect(json(k.repo.head().files['universe.json']).setting).toBeUndefined();
    expect(k.complexModule()?.setting).toBe('aurora');
  }, 60_000);
});
