import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { Kernel } from '../src/kernel/kernel';
import { bundledFiles } from '../src/kernel/bundle';
import { memoryStore } from '../src/kernel/repo';
import { MockAiModels } from '../src/kernel/ai/mock';
import { MOCK_SMALL_HOUSE_PROGRAM } from '../src/kernel/ai/mockStructure';
import { runForm, vptOf, MODELS_INDEX } from '../src/kernel/forms';
import { commonHouseModel } from '../src/kernel/modeldirector';
import { REGEN_CLASSES, regenerationTargets, requestOf } from '../src/kernel/regenerate';
import { analyse, classFit, smallDwellingErrors, smallDwellingFit } from '../src/mj/check';
import { checkProgram, describe as requestText, filesOf, withMeaning } from '../src/kernel/agents/sculptor';
import { classOf, tilesOf } from '../src/mj/classes';

// T428, ADR-0219: the buildings drawn as small as furniture. neapolis's common house of the small lots (and its newsstand) are handmade programs
// of T273 at 25 × 25 × 24 voxels without the `map` × 2 of the seed's cottage: at 20 voxels a tile, under a tile on a lot of 4 × 4. Nothing
// measured them against their class (only the Sculptor's checks do) and the regeneration of the models (ADR-0216) left the class `building` out.

/** The program of neapolis's small common house, as T273 installed it (`lab/banco/universi-cloud/neapolis`). */
const SMALL_HOUSE = readFileSync('lab/banco/universi-cloud/neapolis/models/casa-comune-edificio-f2e1f8de.xml', 'utf8');
const BUILDING = classOf('building')!;
/** The seed's cottage as it was before T720 (TM4 of T700), kept in tests/fixtures/seme-di-prima. */
const OLD_COTTAGE = readFileSync('tests/fixtures/seme-di-prima/building.xml', 'utf8');
const measure = (xml: string, vpt: number) => {
  const r = runForm({ xml, seed: 1, vpt, ...(/\ssize="/.test(xml.slice(0, 600)) ? {} : { size: [50, 50, 50] }) });
  return classFit(r.grid, r.palette, vpt, tilesOf(BUILDING));
};

describe('gli edifici disegnati piccoli come mobili (T428)', () => {
  it('la casa comune piccola di neapolis è sotto un terzo della sua classe; alla densità che la misura dice, è alla misura della classe', () => {
    const small = measure(SMALL_HOUSE, 20);
    expect(small.small).toBe(true);
    expect(Math.max(small.tiles[0], small.tiles[1])).toBeLessThan(1);
    expect(small.box).toEqual([2.5, 2.5, 2.5]);
    expect(small.fit).toBe(8);
    // The same program at the density it says: about 2.4 tiles, the class's box, and not small.
    const fitted = measure(SMALL_HOUSE, small.fit);
    expect(fitted.small).toBe(false);
    expect(Math.max(fitted.tiles[0], fitted.tiles[1])).toBeGreaterThan(2);
    expect(Math.max(fitted.tiles[0], fitted.tiles[1])).toBeLessThanOrEqual(2.5);
    expect(fitted.tiles[2]).toBeLessThanOrEqual(2.5);
    expect(fitted.fit).toBe(small.fit);
  });

  it('il casale di prima del seme (25 voxel con la map × 2) è alla misura della classe e resta a 20', () => {
    // The seed's cottage before T720 (TM4): the seed's own is now the one-room house of the Medium from the metre, 64 voxels at 16.
    const seed = measure(OLD_COTTAGE, 20);
    expect(seed.small).toBe(false);
    expect(seed.fit).toBe(20);
    expect(seed.height).toBeGreaterThanOrEqual(BUILDING.minHeight!);
  });

  it('una voce che dice la sua densità si mostra a quella: la casa comune piccola a vpt 8', () => {
    expect(vptOf({ class: 'building', vpt: 8 })).toBe(8);
    expect(vptOf({ class: 'building' })).toBe(20);
  });

  it('la rigenerazione dei modelli riscolpisce anche gli edifici che il mondo indossa; la casa comune dei lotti piccoli è chiesta come in gioco', async () => {
    expect(REGEN_CLASSES).toContain('building');
    const house = 'una palazzina di tufo intonacata di ocra';
    const id = commonHouseModel(house, 'building');
    const terrain = JSON.parse(bundledFiles['modules/world.terrain/manifest.json']);
    const index = JSON.parse(bundledFiles[MODELS_INDEX]);
    const files = {
      ...bundledFiles,
      'modules/world.terrain/manifest.json': JSON.stringify({ ...terrain, commonHouse: house }),
      [MODELS_INDEX]: JSON.stringify({ ...index, [id]: { class: 'building', name: 'Palazzina di tufo (piccola)', author: 'a mano' } }),
      [`models/${id}.xml`]: SMALL_HOUSE,
    };
    const k = await Kernel.boot({ files, store: memoryStore(), ai: new MockAiModels() });
    const targets = regenerationTargets(k, []);
    const t = targets.find((x) => x.id === id);
    expect(t).toBeDefined();
    // Since T719 (TM3) the class `building` is built landscape nobody enters: regeneration no longer asks for a door nor marks it as a dwelling.
    expect(t!.request).toMatchObject({ classe: 'building', nome: 'Palazzina di tufo (piccola)' });
    expect(t!.request.dwelling).toBeUndefined();
    expect(t!.request.aspetto).not.toMatch(/a building one enters|door at the front/);
    expect(t!.request.taglia).toBeUndefined();
    expect(t!.request.cellar).toBeUndefined();
    // The steps' order: the structures, then the small buildings, then the figures.
    const order = targets.map((x) => REGEN_CLASSES.indexOf(x.info.class));
    expect(order).toEqual([...order].sort((a, b) => a - b));
  });

  it('un edificio che un modulo indossa è chiesto per chi lo indossa, come un mobile', () => {
    const r = requestOf('edicola', { class: 'building', name: 'Edicola' }, [{ kind: 'module', name: 'Edicola', look: 'un chiosco di giornali verde' }]);
    expect(r).toMatchObject({ classe: 'building', nome: 'Edicola', aspetto: 'un chiosco di giornali verde' });
    expect(r.dwelling).toBeUndefined();
  });
});

// T572: the toy houses came back after the regeneration `a1` of neapolis (run 3 of the beta). The Sculptor (Opus 5.5) sculpted the common house of
// the small lots again as a body of 28 × 22 voxels in its 50 × 50 × 50 box: 1.4 × 1.1 tiles on lots of 4 × 4, under the vpt 8 of T428's repair
// (which the regeneration rightly dropped). Its height (37 voxels) passed the class's least height, the only measure the checks of a building
// had: a dwelling's floor is measured only from Large up. Now a house of a small lot has its footprint measured (`SMALL_DWELLING`).
describe('le case dei lotti piccoli alla misura del lotto (T572)', () => {
  const A1_HOUSE = readFileSync('tests/fixtures/neapolis-casa-comune-a1.xml', 'utf8');
  const files = (xml: string) => filesOf(xml, bundledFiles);

  it('la casa comune di neapolis riscolpita in a1 è stretta per smallDwellingErrors; come building non è più controllata come abitazione (TM3)', () => {
    const r = runForm({ xml: A1_HOUSE, seed: 1, vpt: 20, size: [50, 50, 50], files: files(A1_HOUSE) });
    const a = analyse({ grid: r.grid as never, finished: true, steps: 1, ms: 0 }, r.palette, { grounded: true });
    const err = smallDwellingErrors(a.bbox, 50, 50)[0];
    expect(err).toMatch(/^impronta: la casa è 2\d × 2\d voxel nella scatola di 50 × 50, una casa di un lotto piccolo ne vuole almeno 40 × 30/);
    expect(withMeaning(err!)).toMatch(/drawn at the measure of its lot/);
    // Since T719 (TM3), `building` is built landscape nobody enters: checkProgram never applies dwelling footprint checks to it.
    expect(checkProgram(A1_HOUSE, BUILDING, undefined, files(A1_HOUSE), { dwelling: true }).error ?? '').not.toMatch(/impronta/);
  });

  it('la casa offline e la casa comune di prima alla densità di T428 hanno l’impronta di una casa; il casale di prima del seme è sotto smallDwellingErrors', () => {
    const offline = checkProgram(MOCK_SMALL_HOUSE_PROGRAM, classOf('structure')!, 'medium', files(MOCK_SMALL_HOUSE_PROGRAM), { dwelling: true });
    expect(offline.error).toBeUndefined();
    // The seed's cottage of before T720 is a cottage in a garden (32 × 16 voxels at the first seed): smallDwellingErrors flags its footprint.
    const seed = OLD_COTTAGE;
    const sr = runForm({ xml: seed, seed: 1, vpt: 20, files: files(seed) });
    expect(smallDwellingErrors(analyse({ grid: sr.grid as never, finished: true, steps: 1, ms: 0 }, sr.palette, { grounded: true }).bbox, 50, 50)[0]).toMatch(/^impronta:/);
    const before = measure(SMALL_HOUSE, 8);
    expect(smallDwellingFit(before, 8).narrow).toBe(false);
  });

  it('il censimento la dice stretta anche se è alta, e la densità che le dà l’impronta della casa', () => {
    const r = runForm({ xml: A1_HOUSE, seed: 1, vpt: 20, files: files(A1_HOUSE) });
    const fit = classFit(r.grid, r.palette, 20, tilesOf(BUILDING));
    expect(fit.small).toBe(false);
    const narrow = smallDwellingFit(fit, 20);
    expect(narrow.narrow).toBe(true);
    expect(narrow.fit).toBeLessThan(20);
    const shown = classFit(r.grid, r.palette, narrow.fit, tilesOf(BUILDING));
    expect(Math.max(shown.tiles[0], shown.tiles[1])).toBeGreaterThanOrEqual(2);
    expect(Math.min(shown.tiles[0], shown.tiles[1])).toBeGreaterThanOrEqual(1.5);
    expect(smallDwellingFit(shown, narrow.fit)).toEqual({ narrow: false, fit: narrow.fit });
  });

  it('la richiesta di un building dice paesaggio costruito senza porta (TM3); quella di una structure Media chiede il pavimento abitabile', () => {
    const b1 = requestText({ id: 'casa-comune-building-x', nome: 'Palazzina di tufo (piccola)', aspetto: 'una palazzina di tufo', classe: 'building', dwelling: true }, BUILDING);
    expect(b1).toMatch(/nobody enters.*no door/i);
    expect(b1).not.toMatch(/small lot/);
    expect(requestText({ id: 'edicola', nome: 'Edicola', aspetto: 'un chiosco di giornali', classe: 'building' }, BUILDING)).toMatch(/nobody enters.*no door/i);
    // A Medium structure from the metre asks for its habitable floor, never the old small-lot building line.
    const medium = requestText({ id: 'struttura-villa', nome: 'villa', aspetto: 'una villa', classe: 'structure', taglia: 'medium', dwelling: true }, classOf('structure')!);
    expect(medium).toMatch(/at least 9 tiles²/);
    expect(medium).not.toMatch(/small lot/);
  });
});
