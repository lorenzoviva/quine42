// T718 (TM2 of T700, ADR-0377): the Medium from the metre. A structure of size Medium is the one-room house of 4 × 4 × 4 tiles at 16 voxels a tile
// (64 a side), one storey and its roof, no more the half of a Large by the scale of D&D (2.5 tiles at 20, where 9 tiles² of floor did not fit);
// the class `building` is what nobody enters. The lots up to 6 of the new places hold the Medium (the common house of a small lot the Medium
// one, with an id of its own); the Sculptor's checks measure a structure under the Large as one a body enters (T676a); the contract is 0.14,
// and its migration keeps the entries of before as they were sculpted.

import { describe, expect, it } from 'vitest';
import { boxOf, classOf, densityFor, HABITABLE, MEDIUM_TILES, tilesOf } from '../src/mj/classes';
import { entryBox, ghostModelId, habitableFloor, MODELS_INDEX, vptOf, walkIn, type FormComp } from '../src/kernel/forms';
import { checkProgram, describe as describeRequest, filesOf } from '../src/kernel/agents/sculptor';
import { MOCK_COTTAGE_PROGRAM, MOCK_SMALL_HOUSE_PROGRAM } from '../src/kernel/ai/mockStructure';
import { commonHouseModel, MEDIUM_HOUSE, modelSize } from '../src/kernel/modeldirector';
import { compileMjx } from '../src/mj/model';
import { runMjx } from '../src/mj/run';
import { instanceSeed } from '../src/kernel/rng';
import { holdsMedium, lotClass, lotHolds, lotSize, narrowLot, shapePattern } from '../src/kernel/stamps';
import { Rng } from '../src/kernel/rng';
import { migrateUniverse } from '../src/kernel/migrations';
import { KERNEL_VERSION } from '../src/kernel/version';
import { bundledFiles } from '../src/kernel/bundle';
import { memoryStore } from '../src/kernel/repo';
import { Kernel } from '../src/kernel/kernel';
import { MockAiModels } from '../src/kernel/ai/mock';
import type { ChunkPlan } from '../src/kernel/agents/cartography';
import type { MjNode } from '../src/kernel/mj';
import type { FileMap } from '../src/kernel/types';
import type { ModelInfo } from '../src/kernel/forms';
import { bootComposing, withPlaces } from './world';

const STRUCTURE = classOf('structure')!;
const BUILDING = classOf('building')!;

/** The mock's one-room house with the door lowered to `h` voxels (the leaf and the hole above it walled). */
const lowDoor = (h: number) => MOCK_SMALL_HOUSE_PROGRAM.replace('<box at="31.5 57.5 3" size="12 2 30" color="L"/>', `<box at="31.5 57.5 3" size="12 2 ${h}" color="L"/>`);

/**
 * The mock's house with a second storey in it: a loft over the back of the room, reached by a stair of five steps along the left wall (6 voxels
 * deep, 3 high), under the same roof. The toy house of two storeys the miniatures of T675 had, in the box of the new Medium.
 */
function twoStoreys(): string {
  const stair = Array.from({ length: 5 }, (_, i) => `  <box at="11.5 ${52.5 - 6 * i} 3" size="14 6 ${3 * (i + 1)}" color="D"/>`).join('\n');
  return MOCK_SMALL_HOUSE_PROGRAM.replace('<box at="31.5 31.5 0" size="58 54 3" color="D"/>', `<box at="31.5 31.5 0" size="58 54 3" color="D"/>\n${stair}\n  <box at="31.5 16 16" size="54 19 2" color="W"/>`);
}

describe('la Media dal metro: la scala (T718)', () => {
  it('una struttura Media è il monolocale di 4 × 4 × 4 caselle a 16 voxel per casella; la Grande e la classe building restano', () => {
    expect(tilesOf(STRUCTURE, 'medium')).toEqual([...MEDIUM_TILES]);
    expect(densityFor(STRUCTURE, 'medium')).toBe(16);
    expect(boxOf(STRUCTURE, 'medium')).toEqual([64, 64, 64]);
    // The Large and up as before (T405): 6.25 tiles at 16.
    expect(tilesOf(STRUCTURE, 'large')).toEqual([6.25, 6.25, 5]);
    expect(boxOf(STRUCTURE)).toEqual([100, 100, 80]);
    // What nobody enters keeps its box: a well, a fountain, a kiosk, 2.5 tiles at 20.
    expect(tilesOf(BUILDING)).toEqual([2.5, 2.5, 2.5]);
    expect(boxOf(BUILDING)).toEqual([50, 50, 50]);
  });

  it("una voce Media nuova non dice la densità; una di prima dice i 20 a cui fu scolpita e tiene la scatola di D&D", () => {
    expect(modelSize({ classe: 'structure', taglia: 'medium' })).toEqual({ size: 'medium' });
    expect(vptOf({ class: 'structure', size: 'medium' })).toBe(16);
    expect(entryBox(STRUCTURE, { size: 'medium' })).toEqual([64, 64, 64]);
    expect(vptOf({ class: 'structure', size: 'medium', vpt: 20 })).toBe(20);
    expect(entryBox(STRUCTURE, { size: 'medium', vpt: 20 })).toEqual([50, 50, 40]);
    // A house a repair showed larger keeps the density it says (T651's `--ripara`).
    expect(entryBox(STRUCTURE, { size: 'medium', vpt: 10 })).toEqual([25, 25, 20]);
  });

  it('i lotti dal metro: ogni lotto è di una struttura, la Media sotto il 7, che sporge al più mezza casella sui lotti di 3', () => {
    expect([3, 4, 5, 6, 7, 9].map((s) => lotClass(s, true))).toEqual(['structure', 'structure', 'structure', 'structure', 'structure', 'structure']);
    expect([3, 4, 5, 6, 7].map((s) => lotSize(s, true))).toEqual(['medium', 'medium', 'medium', 'medium', undefined]);
    // A plan of before keeps its classes: a small building under 5, a structure of its class's own size from 5.
    expect([4, 5].map((s) => lotClass(s, false))).toEqual(['building', 'structure']);
    expect(lotSize(5, false)).toBeUndefined();
    const medium = tilesOf(STRUCTURE, 'medium');
    expect([2, 3, 4, 5, 6].map((s) => lotHolds(medium, s, 'medium', true))).toEqual([false, true, true, true, true]);
    expect(lotHolds(medium, 3, 'medium', false)).toBe(false);
    // The Large never juts out: a lot of 6 does not hold it.
    expect(lotHolds(tilesOf(STRUCTURE, 'large'), 6, 'large', true)).toBe(false);
    expect(lotHolds(tilesOf(STRUCTURE, 'large'), 7, 'large', true)).toBe(true);
    // A lot narrower than 3 (an environment of before: a covered floor of 2 × 2 in a shipyard) holds no Medium, and keeps what it had.
    expect([holdsMedium(2, 2), holdsMedium(2, 6), holdsMedium(3, 3), holdsMedium(3, 4), holdsMedium(6, 6)]).toEqual([false, false, true, true, true]);
    // The environments written from now draw no building narrower than 4.
    expect([narrowLot(3, 3), narrowLot(3, 5), narrowLot(4, 4), narrowLot(5, 5), narrowLot(6, 9)]).toEqual([true, true, false, false, false]);
  });

  it('i timbri dal metro disegnano le capanne e la stalla di 4 × 4; quelli di prima restano', () => {
    // The box of the walls and the doors of a pattern: its building (the fence of a pen is not one).
    const box = (p: Array<Array<string | null>>) => {
      let x0 = Infinity, y0 = Infinity, x1 = -1, y1 = -1;
      p.forEach((row, y) =>
        row.forEach((c, x) => {
          if (c !== 'wall' && c !== 'door') return;
          x0 = Math.min(x0, x);
          y0 = Math.min(y0, y);
          x1 = Math.max(x1, x);
          y1 = Math.max(y1, y);
        }),
      );
      return [x1 - x0 + 1, y1 - y0 + 1];
    };
    expect(box(shapePattern('huts', new Rng(1), 16, true))).toEqual([4, 4]);
    expect(box(shapePattern('pen', new Rng(1), 16, true))).toEqual([4, 4]);
    expect(box(shapePattern('huts', new Rng(1), 16))).toEqual([3, 3]);
  });
});

describe('la Media dal metro: i controlli dello Scultore (T718, T676a)', () => {
  it('la casa dei modelli locali è una Media che passa la soglia abitabile, un piano e il tetto', () => {
    const c = checkProgram(MOCK_SMALL_HOUSE_PROGRAM, STRUCTURE, 'medium', {}, { dwelling: true });
    expect(c.error).toBeUndefined();
    const model = compileMjx(MOCK_SMALL_HOUSE_PROGRAM, { size: boxOf(STRUCTURE, 'medium') });
    const run = runMjx(model, instanceSeed(1), { deadline: 8000 });
    const floor = habitableFloor(walkIn(run.grid, model.program.palette, 16, 0, model.actions, 1), 16, 0);
    expect(floor.floor).toBeGreaterThanOrEqual(HABITABLE.floor);
    expect(floor.side).toBeGreaterThanOrEqual(HABITABLE.side);
    // Not a dwelling (a shed, a shop): the same checks.
    expect(checkProgram(MOCK_SMALL_HOUSE_PROGRAM, STRUCTURE, 'medium').error).toBeUndefined();
    // The class `building` keeps the cottage of before, in its box of 50 at 20.
    expect(checkProgram(MOCK_COTTAGE_PROGRAM, BUILDING, undefined, filesOf(MOCK_COTTAGE_PROGRAM, {}), { dwelling: true }).error).toBeUndefined();
  });

  it('una Media a due piani torna allo Scultore col motivo', () => {
    const c = checkProgram(twoStoreys(), STRUCTURE, 'medium', {}, { dwelling: true });
    expect(c.error).toMatch(/piani: 2 \(una struttura Media ha un piano solo e il suo tetto/);
  });

  it('una porta più bassa della persona torna allo Scultore col motivo, a ogni taglia sotto la Grande', () => {
    const c = checkProgram(lowDoor(20), STRUCTURE, 'medium');
    expect(c.error).toMatch(/porta: 12 × 20 voxel .*una porta è almeno 11 × 30/);
    // A doorway lower than a body's head is no way in at all.
    expect(checkProgram(lowDoor(10), STRUCTURE, 'medium').error).toMatch(/piani: nessuno raggiunto dalla porta|porta:/);
  });

  it('la richiesta di una Media dice il monolocale, la sua scatola e un piano col suo tetto', () => {
    const text = describeRequest({ id: 'casa-comune-medium-x', nome: 'una casetta di pescatori', aspetto: 'una casetta di pescatori: a building one enters', classe: 'structure', taglia: 'medium', dwelling: true }, STRUCTURE);
    expect(text).toMatch(/box 64 × 64 × 64 voxels/);
    expect(text).toMatch(/One storey and its roof/);
    expect(text).toMatch(/at least 9 tiles² of walkable floor at least 3 tiles wide/);
    expect(text).toMatch(/at least 11 × 30/);
    // Not the toy house of a small lot of the class `building`, nor the dwelling of two storeys of the Large.
    expect(text).not.toMatch(/It is a house on a small lot|two storeys\./);
  });
});

describe('la Media dal metro: la migrazione 0.13 → 0.14 (T718)', () => {
  const index = {
    'struttura-forno-medium': { class: 'structure', size: 'medium', name: 'Il forno' },
    'struttura-condominio-medium': { class: 'structure', size: 'medium', name: 'Il condominio', vpt: 10 },
    'struttura-a-mano-medium': { class: 'structure', size: 'medium', name: 'A mano' },
    'struttura-mulino': { class: 'structure', name: 'Il mulino' },
    'casa-comune-building-abc': { class: 'building', name: 'Casetta' },
    pozzo: { class: 'building', name: 'Pozzo' },
  };
  const files = {
    'universe.json': JSON.stringify({ name: 'prova', kernel: '0.13.57', kernels: { from: '0.13' } }, null, 2) + '\n',
    [MODELS_INDEX]: JSON.stringify(index, null, 2) + '\n',
    'models/struttura-forno-medium.xml': '<sequence values="BW" size="50 50 40"><box at="25 25 0" size="40 40 20" color="W"/></sequence>',
    'models/struttura-a-mano-medium.xml': '<sequence values="BW" size="25 25 20" vpt="10"><box at="12 12 0" size="20 20 10" color="W"/></sequence>',
  };

  it('le voci Medie di prima dicono vpt 20 e tengono la loro scatola; le altre restano com’erano', () => {
    const before = JSON.parse(files[MODELS_INDEX]);
    const out = migrateUniverse(files);
    expect(out.applied.at(-1)).toMatch(/^0\.13→0\.14: la Media dal metro/);
    const after = JSON.parse(out.files[MODELS_INDEX]);
    expect(after['struttura-forno-medium']).toEqual({ ...before['struttura-forno-medium'], vpt: 20 });
    // Its box is the one it was sculpted in: 50 × 50 × 40 at 20, 2.5 tiles, before and after.
    expect(entryBox(STRUCTURE, after['struttura-forno-medium'])).toEqual([50, 50, 40]);
    // One that says a density, one whose program says it on its root, a Large, a building: as they were.
    for (const id of ['struttura-condominio-medium', 'struttura-a-mano-medium', 'struttura-mulino', 'casa-comune-building-abc', 'pozzo']) expect(after[id], id).toEqual(before[id]);
    expect(out.files['models/struttura-forno-medium.xml']).toBe(files['models/struttura-forno-medium.xml']);
    expect(JSON.parse(out.files['universe.json'])).toMatchObject({ kernel: KERNEL_VERSION, kernels: { from: '0.14' } });
    // Ported once: a universe of 0.14 stays as it is.
    expect(migrateUniverse(out.files).applied).toEqual([]);
  });
});

// --- In the world: the lots of the places from the metre ------------------------------------------------------------------------------

const HOUSE = 'una casetta di pietra col tetto di coppi';
const MEDIUM_ID = commonHouseModel(HOUSE, MEDIUM_HOUSE);
const LARGE_ID = commonHouseModel(HOUSE, 'structure');
const SMALL_ID = commonHouseModel(HOUSE, 'building');
const PLACES = ['1,0', '0,1', '1,1'];

/** Houses of `n` × `n`, walls included, with their ring of free ground, on the seed's drafts cleared to the meadow (case-in-miniatura's way). */
function houses(n: number): MjNode {
  const m = n + 2;
  const row = (s: string) => `*${s}*`;
  const out = ['*'.repeat(m), row('h'.repeat(n)), ...Array.from({ length: n - 2 }, () => row(`h${'f'.repeat(n - 2)}h`)), row(`${'h'.repeat(Math.floor((n - 1) / 2))}d${'h'.repeat(Math.ceil((n - 1) / 2))}`), '*'.repeat(m)];
  return {
    type: 'sequence',
    children: [
      { type: 'prl', rules: [...'tpsmnrjkw'].map((c) => ({ in: c, out: 'g', p: 1 })) },
      { type: 'one', rules: [{ in: Array.from({ length: m }, () => 'g'.repeat(m)).join('/'), out: out.join('/') }], steps: 4 },
      { type: 'path', from: 'd', to: 'g', on: 'gp', color: 'p', steps: 4 },
    ],
  } as unknown as MjNode;
}

/** The seed with a world's common house, an environment of houses of `n` on the places of the test, and the library's models given. */
function worldOf(n: number, library: Record<string, { info: Record<string, unknown>; xml: string }> = {}): FileMap {
  const terrain = JSON.parse(bundledFiles['modules/world.terrain/manifest.json']);
  const layouts = JSON.parse(bundledFiles['modules/world.layouts/manifest.json']);
  layouts.layouts.houses = { name: 'Borgo delle casette', description: 'casette di pietra attorno a un prato', environment: 'mixed', program: houses(n) };
  const index = JSON.parse(bundledFiles[MODELS_INDEX]);
  const files = withPlaces({ ...bundledFiles, 'modules/world.layouts/manifest.json': JSON.stringify(layouts) }, PLACES, 'houses');
  for (const [id, m] of Object.entries(library)) {
    index[id] = m.info;
    files[`models/${id}.xml`] = m.xml;
  }
  return { ...files, 'modules/world.terrain/manifest.json': JSON.stringify({ ...terrain, commonHouse: HOUSE }), [MODELS_INDEX]: JSON.stringify(index) };
}

/** The structures of the places of the test with their lot (by the index in their origin). */
function lotsHere(k: Kernel) {
  const out: Array<{ id: number; key: string; w: number; h: number; s: { class: string; size?: string; model?: string }; fc: FormComp }> = [];
  for (const id of k.ecs.query('structure', 'origin')) {
    const m = /^(-?\d+,-?\d+)#s(\d+)$/.exec(k.ecs.get(id, 'origin').key);
    if (!m || !PLACES.includes(m[1])) continue;
    const lot = k.chunks.get(m[1])?.lots[Number(m[2])];
    if (!lot) continue;
    out.push({ id, key: m[1], w: lot.x1 - lot.x0 + 1, h: lot.y1 - lot.y0 + 1, s: k.ecs.get(id, 'structure'), fc: k.ecs.get(id, 'form') as FormComp });
  }
  return out;
}

async function settle(k: Kernel) {
  for (let i = 0; i < 120; i++) {
    k.tick(1 / 60);
    await new Promise((r) => setTimeout(r, 20));
    if (PLACES.every((key) => k.chunks.get(key)?.stage === 'planned')) break;
  }
  for (let i = 0; i < 10; i++) {
    k.tick(1 / 60);
    await new Promise((r) => setTimeout(r, 20));
  }
}

/** The places of the test planned as places of before (T718): the plans without the mark of the metre, as a universe ported from 0.13 has them. */
function ofBefore(k: Kernel): void {
  const self = k as unknown as { finishPlan(ch: unknown, plan: ChunkPlan, keep?: boolean): void };
  const finish = self.finishPlan.bind(k);
  self.finishPlan = (ch, plan, keep) => {
    finish(ch, plan, keep);
    delete plan.metric;
  };
}

const MEDIUM_ENTRY = { info: { class: 'structure', size: 'medium', name: 'Casetta di pietra', author: 'a mano (prova di T718)' }, xml: MOCK_SMALL_HOUSE_PROGRAM };

describe('la Media dal metro: i lotti dei luoghi nuovi (T718)', () => {
  it('i lotti di 5 × 5 vestono la casa comune Media, che non sborda; il piano lo dice', async () => {
    const k = await bootComposing({ files: worldOf(5, { [MEDIUM_ID]: MEDIUM_ENTRY }), store: memoryStore() }, PLACES, (plan) => ({ ...plan, structures: [] }));
    await settle(k);
    const lots = lotsHere(k).filter((l) => Math.max(l.w, l.h) === 5);
    expect(lots.length).toBeGreaterThan(0);
    for (const l of lots) {
      expect(l.s).toMatchObject({ class: 'structure', size: 'medium', model: MEDIUM_ID });
      expect(l.fc.model).toBe(MEDIUM_ID);
      // Its body within the lot of 5: 58 × 54 voxels at 16 (eaves 62), under 4 tiles a side.
      const f = await k.forms.settled(l.fc.model, l.fc.seed);
      expect(f?.vpt).toBe(16);
      expect(f!.result!.grid.X / f!.vpt).toBeLessThanOrEqual(5);
      expect(f!.result!.grid.Y / f!.vpt).toBeLessThanOrEqual(5);
    }
    for (const key of PLACES) expect(k.chunks.get(key)?.plan?.metric, key).toBe(true);
    // Nothing of the lots juts out: the cells the boxes of its structures cover, out of the lots, are none (T676b), where the Large juts 0.6.
    const kk = k as unknown as { structureBoxes(ch: unknown, plan: ChunkPlan): Array<{ side: number }> };
    for (const key of PLACES) {
      const ch = k.chunks.get(key)!;
      for (const b of kk.structureBoxes(ch, ch.plan!)) expect(b.side).toBeLessThanOrEqual(4);
    }
  }, 60_000);

  it('una casa comune Media che manca è il fantasma della Media, 4 × 4 × 4, anche su un lotto di 5', async () => {
    const k = await bootComposing({ files: worldOf(5), store: memoryStore() }, PLACES, (plan) => ({ ...plan, structures: [] }));
    await settle(k);
    const lots = lotsHere(k);
    expect(lots.length).toBeGreaterThan(0);
    for (const l of lots) {
      expect(l.s).toMatchObject({ class: 'structure', size: 'medium', model: MEDIUM_ID });
      expect(l.fc.model).toBe(ghostModelId([4, 4, 4]));
      expect(l.fc.wanted).toBe(MEDIUM_ID);
    }
    // The Sculptor's request: a Medium structure, a dwelling, at its size.
    const req = k.sculpting.missing().find((r) => r.id === MEDIUM_ID);
    expect(req).toMatchObject({ classe: 'structure', taglia: 'medium', dwelling: true });
  }, 60_000);

  it('una struttura chiesta Piccola su un lotto dal metro è Media; sul lotto che regge la Grande sale alla Grande', async () => {
    const k = await bootComposing({ files: worldOf(5, { [MEDIUM_ID]: MEDIUM_ENTRY }), store: memoryStore() }, PLACES, (plan) => ({ ...plan, structures: [{ concept: 'il capanno del pescatore', size: 'small' }] }));
    await settle(k);
    for (const key of PLACES) expect(k.chunks.get(key)!.plan!.structures?.[0]?.size, key).toBe('medium');
    const shed = lotsHere(k).filter((l) => l.s.model?.includes('capanno'));
    expect(shed.length).toBeGreaterThan(0);
    for (const l of shed) expect(l.s).toMatchObject({ class: 'structure', size: 'medium' });
  }, 60_000);
});

describe('la Media dal metro: i luoghi di prima (T718)', () => {
  it('tengono le case che avevano finché la libreria non ha la casa comune Media; poi la vestono anche loro', async () => {
    const before = { [SMALL_ID]: { info: { class: 'building', name: 'Casetta di prima', author: 'a mano (prova di T718)' }, xml: MOCK_COTTAGE_PROGRAM }, [LARGE_ID]: { info: { class: 'structure', name: 'Casa di prima', author: 'a mano (prova di T718)' }, xml: bundledFiles['models/structure.xml'] } };
    // Houses of 4 × 4 (under 5: the small building of before) on places planned before the metre.
    const store = memoryStore();
    const k = await bootComposing({ files: worldOf(4, before), store }, PLACES, (plan) => ({ ...plan, structures: [] }));
    ofBefore(k);
    await settle(k);
    const lots = lotsHere(k);
    expect(lots.length).toBeGreaterThan(0);
    for (const key of PLACES) expect(k.chunks.get(key)?.plan?.metric, key).toBeUndefined();
    for (const l of lots) {
      expect(l.s).toMatchObject({ class: 'building', model: SMALL_ID });
      expect(l.s.size).toBeUndefined();
      expect(l.fc.model).toBe(SMALL_ID);
    }
    // The Medium common house enters the library (the Sculptor's, a repair's): the small lots of before wear it, laid again.
    expect(k.addModel(MEDIUM_ID, MOCK_SMALL_HOUSE_PROGRAM, MEDIUM_ENTRY.info as ModelInfo, `scultore: ${HOUSE}`)).toBe(true);
    const files = { ...k.repo.working };
    const again = await Kernel.boot({ files, store, ai: new MockAiModels() });
    ofBefore(again);
    await settle(again);
    const worn = lotsHere(again);
    expect(worn.length).toBe(lots.length);
    for (const l of worn) expect(l.fc.model).toBe(MEDIUM_ID);
  }, 90_000);
});
