// T719 (TM3, docs/design/taglia-minima-abitabile.md §§ 5.3, 6): the least habitable floor (`HABITABLE`) enforced at every gate without the
// Sculptor — validator (`Kernel.addModel`, editor `saveFile`/`publish`), cards (`handmadeProgramErrors`, `admitCard`), free copy
// (`ModelDirector.free`), reuse (`model.reuse`) and composer (`structuresHeld`); kernel-written `ModelInfo.floor`; class `building` without
// door or furnishing (`furnishedClass` only `structure`).

import { describe, expect, it } from 'vitest';
import { Kernel } from '../src/kernel/kernel';
import { bundledFiles } from '../src/kernel/bundle';
import { memoryStore } from '../src/kernel/repo';
import { MemoryChunks } from '../src/kernel/chunks';
import { MockAiModels } from '../src/kernel/ai/mock';
import { MOCK_COTTAGE_PROGRAM, MOCK_SMALL_HOUSE_PROGRAM, MOCK_STRUCTURE_PROGRAM } from '../src/kernel/ai/mockStructure';
import type { DecisionCall, DecisionModels } from '../src/kernel/ai/decisions';
import { furnishedClass, isGhostModel, measureStructureFloor, MODELS_INDEX, readFloor, type FormComp, type ModelInfo } from '../src/kernel/forms';
import { handmadeProgramErrors } from '../src/kernel/handmade';
import { commonHouseModel, MEDIUM_HOUSE, ModelDirector, structureModel } from '../src/kernel/modeldirector';
import { describe as requestText } from '../src/kernel/agents/sculptor';
import { requestOf } from '../src/kernel/regenerate';
import { admitCard } from '../server/bring';
import { classOf, HABITABLE } from '../src/mj/classes';
import { isHabitable } from '../src/mj/check';
import type { FileMap } from '../src/kernel/types';
import { readFileSync } from 'node:fs';

/** The seed's farm as it was before T720 (TM4): its house 1.6 tiles wide inside, under the threshold. The seed's own passes it now. */
const OLD_FARM = readFileSync('tests/fixtures/seme-di-prima/fattoria.xml', 'utf8');

const STRUCTURE = classOf('structure')!;
const BUILDING = classOf('building')!;

/** A solid block: grounded and valid structurally, zero walkable interior floor. */
const SOLID_BLOCK = '<sequence values="BW" size="64 64 64"><box at="32 32 0" size="44 44 40" color="W"/></sequence>';

/** A narrow corridor (2 × 5.75 tiles inside at 16 vpt = 32 × 92 voxels, > 9 tiles² but side 2 < 3): fails `HABITABLE.side`. */
const NARROW_CORRIDOR = `<sequence values="BWDO" size="100 100 80">
  <color symbol="W" value="d8c9a3" name="muro"/>
  <color symbol="D" value="5a3218" name="porta"/>
  <color symbol="O" hidden="True" name="porta aperta"/>
  <box at="50 50 0" size="36 96 44" color="W"/>
  <box at="50 50 2" size="32 92 38" color="B"/>
  <box at="50 97 2" size="14 4 32" color="D"/>
  <action name="open" label="Apri la porta"><all in="D" out="O"/></action>
</sequence>`;

/** A tiny 2 × 2 tile room inside at 16 vpt (32 × 32 voxels, ~4 tiles²): fails both `HABITABLE.floor` and `HABITABLE.side`. */
const TINY_ROOM = `<sequence values="BWDO" size="64 64 64">
  <color symbol="W" value="d8c9a3" name="muro"/>
  <color symbol="D" value="5a3218" name="porta"/>
  <color symbol="O" hidden="True" name="porta aperta"/>
  <box at="32 32 0" size="36 36 44" color="W"/>
  <box at="32 32 2" size="32 32 38" color="B"/>
  <box at="32 49 2" size="12 4 32" color="D"/>
  <action name="open" label="Apri la porta"><all in="D" out="O"/></action>
</sequence>`;

/** A scaling program (no `size` attribute) that only fills a tiny box in the middle: fails `HABITABLE` at every size. */
const SCALING_TINY = '<sequence values="BW"><box at="32 32 0" size="20 20 30" color="W"/></sequence>';

/** A Medium structure with no `size` on the root tag, designed for the 64 × 64 × 64 box from the metre (16 vpt). */
const MEDIUM_NO_SIZE = MOCK_SMALL_HOUSE_PROGRAM.replace(/\s+size="[^"]+"/, '');

const boot = (files: FileMap = bundledFiles, opts: { chunks?: MemoryChunks; mirror?: boolean; decisions?: DecisionModels } = {}) =>
  Kernel.boot({ files, store: memoryStore(), ai: new MockAiModels(), ...opts });

const withModels = (extra: Record<string, { info: ModelInfo; xml: string }>, base: FileMap = bundledFiles): FileMap => {
  const index = JSON.parse(base[MODELS_INDEX]) as Record<string, ModelInfo>;
  const files: FileMap = { ...base };
  for (const [id, { info, xml }] of Object.entries(extra)) {
    index[id] = info;
    files[`models/${id}.xml`] = xml;
  }
  files[MODELS_INDEX] = JSON.stringify(index, null, 1) + '\n';
  return files;
};

describe('TM3: il validatore e addModel rifiutano ogni nuova structure sotto HABITABLE', () => {
  it('addModel rifiuta una structure nuova sotto soglia (piena, minuscola, stretta, o un vecchio modello del seme) e accetta una abitabile scrivendo floor', async () => {
    const k = await boot();
    expect(k.addModel('struttura-blocco', SOLID_BLOCK, { class: 'structure', size: 'medium', name: 'Blocco' }, 'prova')).toBe(false);
    expect(k.addModel('struttura-minuscola', TINY_ROOM, { class: 'structure', size: 'medium', name: 'Minuscola' }, 'prova')).toBe(false);
    expect(k.addModel('struttura-corridoio', NARROW_CORRIDOR, { class: 'structure', size: 'large', name: 'Corridoio' }, 'prova')).toBe(false);
    expect(k.addModel('struttura-vecchia-fattoria', OLD_FARM, { class: 'structure', size: 'large', name: 'Fattoria' }, 'prova')).toBe(false);
    expect(k.forms.info('struttura-blocco')).toBeUndefined();
    expect(k.forms.info('struttura-corridoio')).toBeUndefined();

    // A habitable Medium structure enters and gets its kernel-measured `floor`, ignoring any forged `floor` passed in.
    expect(
      k.addModel(
        'struttura-monolocale',
        MOCK_SMALL_HOUSE_PROGRAM,
        { class: 'structure', size: 'medium', name: 'Monolocale', floor: { floor: 999, side: 999 } },
        'prova',
      ),
    ).toBe(true);
    const saved = JSON.parse(k.repo.head().files[MODELS_INDEX]!)[`struttura-monolocale`] as ModelInfo;
    const expected = measureStructureFloor(MOCK_SMALL_HOUSE_PROGRAM, { class: 'structure', size: 'medium' });
    expect(expected).toBeDefined();
    expect(saved.floor).toEqual(expected);
    expect(saved.floor!.floor).toBeGreaterThanOrEqual(HABITABLE.floor);
    expect(saved.floor!.side).toBeGreaterThanOrEqual(HABITABLE.side);
    expect(saved.floor!.floor).toBeLessThan(20);

    // A habitable Large structure enters as well and records its measured `floor`.
    expect(k.addModel('struttura-grande-ok', MOCK_STRUCTURE_PROGRAM, { class: 'structure', size: 'large', name: 'Casa grande' }, 'prova')).toBe(true);
    const large = JSON.parse(k.repo.head().files[MODELS_INDEX]!)[`struttura-grande-ok`] as ModelInfo;
    expect(readFloor(large.floor)).toBeDefined();
    expect(isHabitable(large.floor!, 16)).toBe(true);

    // Non-structure classes (`building`, `object`) and `part-*` are NOT blocked by `HABITABLE`.
    expect(k.addModel('pozzo-nuovo', SOLID_BLOCK, { class: 'building', name: 'Pozzo nuovo' }, 'prova')).toBe(true);
    expect(JSON.parse(k.repo.head().files[MODELS_INDEX]!)['pozzo-nuovo'].floor).toBeUndefined();
    expect(k.addModel('part-muro-prova', SOLID_BLOCK, { class: 'structure', part: true, name: 'Parte: muro' }, 'prova')).toBe(true);
  }, 60_000);

  it('l’editor (saveFile e publish) rifiuta una structure sotto soglia, tiene la regola 3 con force e controlla floor in models/index.json', async () => {
    const k = await boot();
    expect(k.addModel('struttura-ed', MOCK_SMALL_HOUSE_PROGRAM, { class: 'structure', size: 'medium', name: 'Casa' }, 'prova')).toBe(true);
    // Editing an existing structure below `HABITABLE` is refused without `force`.
    const refused = k.saveFile('models/struttura-ed.xml', TINY_ROOM);
    expect(refused.written).toBe(false);
    expect(refused.committed).toBe(false);
    expect(refused.errors.join('\n')).toMatch(/pavimento:/);
    // With `force` (rule 3: the player may break the game), written without commit.
    const forced = k.saveFile('models/struttura-ed.xml', TINY_ROOM, true);
    expect(forced.written).toBe(true);
    expect(forced.committed).toBe(false);
    expect(forced.errors.join('\n')).toMatch(/pavimento:/);
    // Restoring a valid habitable program commits and refreshes `ModelInfo.floor`.
    const fixed = k.saveFile('models/struttura-ed.xml', MOCK_SMALL_HOUSE_PROGRAM);
    expect(fixed.committed).toBe(true);
    expect(fixed.errors).toEqual([]);
    expect(isHabitable(readFloor(k.forms.info('struttura-ed')?.floor)!, 16)).toBe(true);

    // `publish` refuses both editing an existing structure below threshold and introducing a new one alongside `models/index.json`.
    expect(k.publish({ 'models/struttura-ed.xml': NARROW_CORRIDOR }, 'rotta').ok).toBe(false);
    const idx = JSON.parse(k.files[MODELS_INDEX]) as Record<string, ModelInfo>;
    idx['struttura-nuova-ramo'] = { class: 'structure', size: 'medium', name: 'Nuova del ramo' };
    const pubNew = k.publish({ [MODELS_INDEX]: JSON.stringify(idx, null, 1) + '\n', 'models/struttura-nuova-ramo.xml': TINY_ROOM }, 'nuova');
    expect(pubNew.ok).toBe(false);
    expect(pubNew.motivo).toMatch(/pavimento:/);

    // Malformed `floor` in `models/index.json` is rejected by `validateFile`.
    const badIdx = JSON.parse(k.files[MODELS_INDEX]) as Record<string, unknown>;
    badIdx['struttura-ed'] = { ...(badIdx['struttura-ed'] as object), floor: { floor: -1, side: 'tre' } };
    expect(k.validator.validateFile(MODELS_INDEX, JSON.stringify(badIdx)).join('\n')).toMatch(/floor:/);
  }, 60_000);

  it('le voci sotto soglia già presenti al caricamento restano intatte e senza guasti', async () => {
    const files = withModels({ 'struttura-di-prima': { info: { class: 'structure', size: 'medium', vpt: 20, name: 'Casetta di prima' }, xml: TINY_ROOM } });
    const k = await boot(files);
    expect(k.forms.info('struttura-di-prima')).toBeDefined();
    expect(k.faults.list().filter((f) => /struttura-di-prima|models/i.test(f.key))).toEqual([]);
  });
});

describe('TM3: carte (fatte a mano e portate) rifiutano le structure sotto soglia', () => {
  it('handmadeProgramErrors rifiuta le structure sotto soglia e accetta quelle abitabili', () => {
    expect(handmadeProgramErrors({ kind: 'model', xml: SOLID_BLOCK, class: 'structure', size: 'large' }).join('\n')).toMatch(/^seme 1: pavimento:/);
    expect(handmadeProgramErrors({ kind: 'model', xml: NARROW_CORRIDOR, class: 'structure', size: 'large' }).join('\n')).toMatch(/^seme 1: pavimento:/);
    expect(handmadeProgramErrors({ kind: 'model', xml: OLD_FARM, class: 'structure', size: 'large' }).join('\n')).toMatch(/^seme 1: pavimento:/);
    // A handmade Medium structure at the D&D 2.5-tile box (50×50×50 at 20 vpt) cannot reach 9 tiles² → refused.
    expect(handmadeProgramErrors({ kind: 'model', xml: MOCK_COTTAGE_PROGRAM, class: 'structure', size: 'medium' }).join('\n')).toMatch(/^seme 1: pavimento:/);
    // A handmade Medium structure that declares `vpt="16"` and its 64×64×64 box passes `HABITABLE`.
    const handmadeMedium = MOCK_SMALL_HOUSE_PROGRAM.replace('<sequence ', '<sequence vpt="16" ');
    expect(handmadeProgramErrors({ kind: 'model', xml: handmadeMedium, class: 'structure', size: 'medium' })).toEqual([]);
    // `building` is not subject to `HABITABLE`.
    expect(handmadeProgramErrors({ kind: 'model', xml: SOLID_BLOCK, class: 'building' })).toEqual([]);
  }, 60_000);

  it('admitCard rifiuta una structure portata sotto soglia (anche Media vecchia a 20) e ammette una Media dal metro o Grande abitabile', async () => {
    const stamp = { author: 'sculptor', payer: 'comune', holder: 'me', origins: [] };
    const checker = { check: async (program: Parameters<typeof handmadeProgramErrors>[0]) => ({ errors: handmadeProgramErrors(program) }), stop: () => {} };
    const here = { size: async () => 0, text: async () => undefined };

    const oldMedium = await admitCard(
      { universe: 'vecchio', model: 'struttura-vecchia-media' },
      { source: { kind: 'model', universe: 'vecchio', id: 'struttura-vecchia-media', entry: { class: 'structure', size: 'medium', vpt: 20, card: stamp }, xml: MOCK_COTTAGE_PROGRAM, name: 'Casetta vecchia' } },
      { master: 'me', checker, here, travelling: new Map() },
    );
    expect('reason' in oldMedium && oldMedium.errors?.join('\n')).toMatch(/pavimento:/);

    const smallLarge = await admitCard(
      { universe: 'vecchio', model: 'struttura-piccola-grande' },
      { source: { kind: 'model', universe: 'vecchio', id: 'struttura-piccola-grande', entry: { class: 'structure', size: 'large', card: stamp }, xml: NARROW_CORRIDOR, name: 'Corridoio' } },
      { master: 'me', checker, here, travelling: new Map() },
    );
    expect('reason' in smallLarge && smallLarge.errors?.join('\n')).toMatch(/pavimento:/);

    // A Medium from the metre (no `vpt`, no `size="..."` on root) runs in its 64×64×64 box at 16 and is admitted.
    const metreMedium = await admitCard(
      { universe: 'nuovo', model: 'struttura-monolocale' },
      { source: { kind: 'model', universe: 'nuovo', id: 'struttura-monolocale', entry: { class: 'structure', size: 'medium', card: stamp }, xml: MEDIUM_NO_SIZE, name: 'Monolocale' } },
      { master: 'me', checker, here, travelling: new Map() },
    );
    expect('entries' in metreMedium).toBe(true);
  }, 60_000);
});

describe('TM3: compositore, riuso e copia gratuita escludono le voci sotto soglia, i luoghi già salvati le tengono', () => {
  it('model.reuse e ModelDirector.free non offrono né copiano voci structure sotto soglia, e scrivono ModelInfo.floor una volta', async () => {
    const stamp = { author: 'sculptor', payer: 'comune', holder: 'me', origins: [] };
    const files = withModels({
      'struttura-vecchia-piccola': { info: { class: 'structure', size: 'large', name: 'Bottega stretta', brought: 'vecchio', card: stamp } as ModelInfo, xml: NARROW_CORRIDOR },
      'struttura-scalabile-piccola': { info: { class: 'structure', size: 'large', name: 'Forte stretto' }, xml: SCALING_TINY },
    });
    let picked = '';
    const forcePick: DecisionModels = {
      name: 'forza',
      decide: async (_c: DecisionCall) => ({ model: picked, fits: true }),
    };
    const k = await boot(files, { decisions: forcePick });
    const req = { id: 'struttura-nuova-bottega', nome: 'Bottega stretta', aspetto: 'una bottega', classe: 'structure', taglia: 'large' as const };
    const opts = k.sculpting.reuseOptions(req).map((o) => o.id);
    // Below-threshold pre-TM3 structures are absent; habitable seed structures are offered, the Casa a graticcio and the Fattoria too since
    // T720 (TM4) rewrote them at the threshold.
    expect(opts).toContain('structure');
    expect(opts).toContain('fattoria');
    expect(opts).not.toContain('struttura-locanda-del-cinghiale');
    expect(opts).not.toContain('struttura-vecchia-piccola');
    expect(opts).not.toContain('struttura-scalabile-piccola');
    expect(opts).toContain('struttura-fucina');
    expect(opts).toContain('struttura-locanda');

    // `ensureStructureFloors` wrote `ModelInfo.floor` onto `models/index.json` for measured structures.
    const idx = JSON.parse(k.files[MODELS_INDEX]) as Record<string, ModelInfo>;
    expect(readFloor(idx['struttura-vecchia-piccola']?.floor)).toBeDefined();
    expect(isHabitable(idx['struttura-vecchia-piccola']!.floor!, 16)).toBe(false);
    expect(isHabitable(idx['struttura-fucina']!.floor!, 16)).toBe(true);

    // Even if Jev returns a below-threshold model id, `reuse` rejects it.
    picked = 'struttura-vecchia-piccola';
    expect(await k.sculpting.reuse(req)).toBe(false);
    expect(k.forms.info(req.id)).toBeUndefined();

    // Free copy (`shared` from another size, `reused` from a brought card, `free`) skips below-threshold sources instead of copying or skipping the request.
    expect(k.sculpting.reused(req)).toBeUndefined();
    expect(k.sculpting.shared({ ...req, id: structureModel('Forte stretto', 'huge'), nome: 'Forte stretto', taglia: 'huge', shareWith: ['struttura-scalabile-piccola'] })).toBeUndefined();
    expect(k.sculpting.free({ ...req, shareWith: ['struttura-vecchia-piccola'] })).toBe(false);
    expect(k.forms.info(req.id)).toBeUndefined();
  }, 60_000);

  it('structuresHeld non offre voci sotto soglia né building per luoghi nuovi, e scrive floor (mai su specchio o sola lettura)', async () => {
    const files = withModels({
      'struttura-vecchia-media': { info: { class: 'structure', size: 'medium', vpt: 20, name: 'Capanna di prima' }, xml: MOCK_COTTAGE_PROGRAM },
      'struttura-nuova-media': { info: { class: 'structure', size: 'medium', name: 'Bottega dal metro' }, xml: MOCK_SMALL_HOUSE_PROGRAM },
      'struttura-vecchia-grande': { info: { class: 'structure', size: 'large', name: 'Capanno stretto' }, xml: NARROW_CORRIDOR },
      'struttura-edificio-piccolo': { info: { class: 'building', name: 'Chiosco vecchio' }, xml: MOCK_COTTAGE_PROGRAM },
    });
    const k = await boot(files);
    const held = (side: number) => (k as unknown as { structuresHeld(ch: { cx: number; cy: number; key: string }, side: number): Array<{ concept: string; size: string }> }).structuresHeld({ cx: 2, cy: 2, key: '2,2' }, side);

    const onSmall = held(4);
    expect(onSmall.map((s) => s.concept)).toContain('Bottega dal metro');
    expect(onSmall.map((s) => s.concept)).not.toContain('Capanna di prima');
    expect(onSmall.map((s) => s.concept)).not.toContain('Chiosco vecchio');

    const onLarge = held(8);
    expect(onLarge.map((s) => s.concept)).not.toContain('Capanno stretto');
    // ADR-0289 preserved: a Medium-only structure is not placed on a 7+ lot where Large fits.
    expect(onLarge.map((s) => s.concept)).not.toContain('Bottega dal metro');
    expect(onLarge.map((s) => s.concept)).not.toContain('Locanda del cinghiale (locanda con la cantina)');
    expect(onLarge.map((s) => s.concept)).toContain('Fucina del fabbro, con la carbonaia sotto terra');

    // `floor` was written lazily onto `models/index.json`.
    expect(readFloor(JSON.parse(k.files[MODELS_INDEX])['struttura-vecchia-media']?.floor)).toBeDefined();

    // On a mirror or read-only universe, `structuresHeld` still filters accurately without writing `models/index.json`.
    const mirror = await boot(files, { mirror: true });
    const mirrorBefore = mirror.files[MODELS_INDEX];
    const mSmall = (mirror as unknown as { structuresHeld(ch: { cx: number; cy: number; key: string }, side: number): Array<{ concept: string; size: string }> }).structuresHeld({ cx: 2, cy: 2, key: '2,2' }, 4);
    expect(mSmall.map((s) => s.concept)).toContain('Bottega dal metro');
    expect(mSmall.map((s) => s.concept)).not.toContain('Capanna di prima');
    expect(mirror.files[MODELS_INDEX]).toBe(mirrorBefore);
  }, 60_000);

  it('un luogo già salvato mantiene la structure sotto soglia che indossava, senza fantasmi nuovi', async () => {
    const oldId = structureModel('Capanno stretto', 'large');
    const layouts = JSON.parse(bundledFiles['modules/world.layouts/manifest.json']);
    layouts.layouts.oneLargeLot = {
      name: 'Piazza del Capanno',
      description: 'un solo lotto grande sul prato',
      environment: 'mixed',
      program: {
        type: 'sequence',
        children: [
          { type: 'prl', rules: [...'tpsmnrjkw'].map((c) => ({ in: c, out: 'g', p: 1 })) },
          {
            type: 'one',
            rules: [
              {
                in: Array(9).fill('ggggggggg').join('/'),
                out: ['*********', '*hhhhhhh*', '*hfffffh*', '*hfffffh*', '*hfffffh*', '*hfffffh*', '*hfffffh*', '*hhhdhhh*', '*********'].join('/'),
              },
            ],
            steps: 1,
          },
          { type: 'path', from: 'd', to: 'g', on: 'gp', color: 'p', steps: 1 },
        ],
      },
    };
    const files = withModels(
      { [oldId]: { info: { class: 'structure', size: 'large', name: 'Capanno stretto' }, xml: NARROW_CORRIDOR } },
      { ...bundledFiles, 'modules/world.layouts/manifest.json': JSON.stringify(layouts) },
    );
    const chunks = new MemoryChunks();
    const k = await boot(files, { chunks });
    // Save a place that already wears the below-threshold structure on a 7 × 7 lot.
    await k.savePlan(3, 0, {
      place: { name: 'Borgo Vecchio', description: 'un borgo già composto prima di TM3' },
      layout: 'oneLargeLot',
      objects: [],
      ground: [],
      fresh: [],
      runes: [],
      structures: [{ concept: 'Capanno stretto', size: 'large' }],
      vpt: 16,
      swim: true,
      climates: true,
      nature: true,
      streets: true,
      cuts: true,
    });
    await k.planAhead(3, 0);
    const ch = k.chunks.get('3,0')!;
    expect(ch.stage).toBe('planned');
    expect(ch.lots.length).toBeGreaterThan(0);
    const worn = k.ecs
      .query('structure', 'form', 'chunk')
      .filter((id) => k.ecs.get(id, 'chunk').key === '3,0' && k.ecs.get(id, 'structure').concept === 'Capanno stretto');
    expect(worn.length).toBeGreaterThan(0);
    for (const id of worn) {
      const fc = k.ecs.get(id, 'form') as FormComp;
      expect(fc.model).toBe(oldId);
      expect(isGhostModel(fc.model)).toBe(false);
      expect(fc.wanted).toBeUndefined();
    }
  }, 60_000);
});

describe('TM3: la classe building non chiede porta né arredo', () => {
  it('furnishedClass è vero solo per structure (Media dal metro e da Grande in su), mai per building', () => {
    expect(furnishedClass(BUILDING, undefined, 'building')).toBe(false);
    expect(furnishedClass(BUILDING, undefined, 'casa-comune-building-1234abcd')).toBe(false);
    expect(furnishedClass(BUILDING, 'medium', 'pozzo-antico')).toBe(false);
    expect(furnishedClass(STRUCTURE, 'medium', 'casa-comune-medium-1234abcd')).toBe(true);
    expect(furnishedClass(STRUCTURE, 'large', 'struttura-fucina')).toBe(true);
    expect(furnishedClass(STRUCTURE, 'huge', 'struttura-locanda')).toBe(true);
    expect(furnishedClass(STRUCTURE, 'small', 'struttura-minuscola')).toBe(false);
  });

  it('Forms non arreda mai una building (anche con ruolo, interno proprio o id casa-comune), mentre arreda una structure Media', async () => {
    const house = 'una casetta di pietra chiara';
    const bId = commonHouseModel(house, 'building');
    const mId = commonHouseModel(house, MEDIUM_HOUSE);
    const rules = [{ room: 'hall' as const, furniture: ['credenza'], count: 1 }];
    const files: FileMap = {
      ...withModels({
        [bId]: { info: { class: 'building', name: 'Casetta vecchia', role: 'dwelling', interior: { rules, author: 'scenographer' } }, xml: MOCK_COTTAGE_PROGRAM },
        [mId]: { info: { class: 'structure', size: 'medium', name: 'Casetta nuova' }, xml: MOCK_SMALL_HOUSE_PROGRAM },
      }),
      'world/interiors.json': JSON.stringify({ roles: { dwelling: { rules } } }),
    };
    const k = await boot(files);
    expect(k.forms.roleOf(bId)).toBeUndefined();
    expect(k.forms.ownInterior(bId)).toBeUndefined();
    expect(k.forms.roleInterior(bId)).toBeUndefined();
    expect(k.forms.interiorSpec(bId)).toBeUndefined();
    // Medium `structure` common house IS furnished by its role.
    expect(k.forms.roleOf(mId)).toBe('dwelling');
    expect(k.forms.interiorSpec(mId)?.author).toBe('role:dwelling');
  });

  it('le richieste di building (Scultore, ModelDirector, rigenerazione) non chiedono porta né dwelling', async () => {
    const prompt = requestText({ id: 'pozzo-piazza', nome: 'Pozzo di piazza', aspetto: 'un pozzo di pietra', classe: 'building', dwelling: true }, BUILDING);
    expect(prompt).toMatch(/nobody enters/i);
    expect(prompt).toMatch(/no door/i);

    const regen = requestOf('casa-comune-building-deadbeef', { class: 'building', name: 'Casetta' }, [{ kind: 'house', name: 'una casetta di tufo' }]);
    expect(regen.classe).toBe('building');
    expect(regen.dwelling).toBeUndefined();
    expect(regen.aspetto).not.toMatch(/a building one enters|door at the front/i);

    const k = await boot();
    k.ecs.spawn({ pos: { x: 2, y: 2 }, form: { model: 'building', seed: 1, yaw: 0, wanted: 'edicola-mancante' }, structure: { concept: 'una edicola', class: 'building', model: 'edicola-mancante' }, chunk: { key: '0,0' } });
    const req = new ModelDirector(k).missing(true).find((r) => r.id === 'edicola-mancante');
    expect(req).toBeDefined();
    expect(req!.dwelling).toBeUndefined();
    expect(req!.aspetto).toMatch(/nobody enters.*no door/i);
    expect(req!.aspetto).not.toMatch(/a building one enters|door at the front/i);
  });
});
