// T685, ADR-0369: the common house of a small lot is a house one enters. In astra the barrel «capsules» of the cabins had the hatch shut and the
// deck a voxel over the ground: no camera cut, no point inside, no furniture, and the bunks of their places on the street. The Sculptor's checks
// now want a house of a small lot entered (`enteredErrors`), a building one enters is furnished by its role (a common house is a dwelling), and
// what goes inside a structure with no floor inside goes into another of the place.

import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { bundledFiles } from '../src/kernel/bundle';
import { memoryStore } from '../src/kernel/repo';
import { INDOOR_R, type Kernel } from '../src/kernel/kernel';
import { MODELS_INDEX, runForm, type FormComp } from '../src/kernel/forms';
import { commonHouseModel, MEDIUM_HOUSE } from '../src/kernel/modeldirector';
import { MOCK_COTTAGE_PROGRAM, MOCK_SMALL_HOUSE_PROGRAM } from '../src/kernel/ai/mockStructure';
import type { ChunkPlan } from '../src/kernel/agents/cartography';
import { checkProgram, enteredErrors, filesOf } from '../src/kernel/agents/sculptor';
import { compileMjx } from '../src/mj/model';
import { classOf } from '../src/mj/classes';
import { bootComposing, withPlaces } from './world';

const BUILDING = classOf('building')!;
const PART = 'part-oblo-tondo-385196f7';
const RIVETS = 'part-filare-di-rivetti-3e0e83f0';
const LIB = { [`models/${PART}.xml`]: readFileSync(`lab/banco/capsule/${PART}.xml`, 'utf8') };
/** astra's folding bunk (`obj-cuccetta-ripiegabile`, the Sculptor's), here the look of the seed's bed: what the plans put in the cabins. */
const BUNK = readFileSync('lab/banco/capsule/cuccetta-ripiegabile.xml', 'utf8');
/** astra's common house of the small lots as the Sculptor wrote it (run 4), and as T685 mended it (`lab/scripts/capsule-astra.ts`). */
const BEFORE = readFileSync('lab/banco/capsule/casa-comune-capsula-prima.xml', 'utf8');
const AFTER = readFileSync('lab/banco/capsule/casa-comune-capsula.xml', 'utf8');
const HOUSE = 'una capsula abitativa di lamiera rivettata a botte, con un portello ovale';
const ID = commonHouseModel(HOUSE, 'building');
/** The places of cabins, on lots of 4 × 4 as astra's. */
const CABINS = ['1,0', '0,1', '1,1'];

/** The seed with astra's capsule as the common house of its small lots, shown at 14 voxels a tile, and an interior for the dwellings. */
function capsuleWorld() {
  const terrain = JSON.parse(bundledFiles['modules/world.terrain/manifest.json']);
  const index = JSON.parse(bundledFiles[MODELS_INDEX]);
  const rules = [{ room: 'hall', furniture: ['credenza'], count: 1 }];
  // astra's cabins (its Cartographer's `cabin-module`): houses of 4 × 4 with their walls and a door, a tile of street around (T651's way of
  // writing them on the seed's drafts: cleared to the meadow, a path from each door).
  const layouts = JSON.parse(bundledFiles['modules/world.layouts/manifest.json']);
  layouts.layouts.cabins = {
    name: 'Modulo delle Cuccette',
    description: 'corridoi di lamiera fra cabine strette',
    environment: 'mixed',
    program: {
      type: 'sequence',
      children: [
        { type: 'prl', rules: [...'tpsmnrjkw'].map((c) => ({ in: c, out: 'g', p: 1 })) },
        { type: 'one', rules: [{ in: 'gggggg/gggggg/gggggg/gggggg/gggggg/gggggg', out: '******/*hhhh*/*hffh*/*hffh*/*hdhh*/******' }], steps: 4 },
        { type: 'path', from: 'd', to: 'g', on: 'gp', color: 'p', steps: 4 },
      ],
    },
  };
  const files = withPlaces({ ...bundledFiles, 'modules/world.layouts/manifest.json': JSON.stringify(layouts) }, CABINS, 'cabins');
  return {
    ...files,
    ...LIB,
    'modules/world.terrain/manifest.json': JSON.stringify({ ...terrain, commonHouse: HOUSE }),
    [MODELS_INDEX]: JSON.stringify({ ...index, [ID]: { class: 'building', name: 'Capsula abitativa', author: 'a mano (prova di T685)', vpt: 14 }, [PART]: { class: 'building', name: 'Parte: oblò tondo', author: 'gemini' }, [RIVETS]: { class: 'furniture', part: true, name: 'Parte: filare di rivetti', author: 'gemini' } }),
    [`models/${ID}.xml`]: AFTER,
    'models/letto.xml': BUNK,
    [`models/${RIVETS}.xml`]: readFileSync(`lab/banco/capsule/${RIVETS}.xml`, 'utf8'),
    'world/interiors.json': JSON.stringify({ roles: { dwelling: { rules } } }),
  };
}

/**
 * astra's places were planned before the metre (T718, ADR-0377): their plans have no mark of it, so their small lots keep the classes and the
 * capsule they wore (a place composed now would ask the Medium common house).
 */
function ofBefore(k: Kernel): void {
  const self = k as unknown as { finishPlan(ch: unknown, plan: ChunkPlan, keep?: boolean): void };
  const finish = self.finishPlan.bind(k);
  self.finishPlan = (ch, plan, keep) => {
    finish(ch, plan, keep);
    delete plan.metric;
  };
}

async function settle(k: Kernel) {
  for (let i = 0; i < 120; i++) {
    k.tick(1 / 60);
    await new Promise((r) => setTimeout(r, 25));
    if ([...k.chunks.values()].every((c) => c.stage !== 'draft')) break;
  }
  for (const id of k.ecs.query('form', 'chunk')) {
    const fc = k.ecs.get(id, 'form') as FormComp;
    await k.forms.wait(fc.model, fc.seed, fc.tint, fc.stratum);
  }
  for (let i = 0; i < 20; i++) {
    k.tick(1 / 60);
    await new Promise((r) => setTimeout(r, 25));
  }
}

describe('la casa comune di un lotto piccolo si entra (T685)', () => {
  it('enteredErrors rimanda la capsula chiusa e tiene quella aggiustata; la classe building non è più controllata come abitazione (TM3)', () => {
    const rBefore = runForm({ xml: BEFORE, seed: 1, vpt: 20, size: [50, 50, 50], files: filesOf(BEFORE, LIB) });
    const mBefore = compileMjx(BEFORE, { size: [50, 50, 50], files: filesOf(BEFORE, LIB) });
    expect(enteredErrors({ grid: rBefore.grid as never, finished: true, steps: 1, ms: 0 }, rBefore.palette, 20, mBefore.actions, 1)[0]).toMatch(/^dentro: 0,\d caselle²/);
    const rAfter = runForm({ xml: AFTER, seed: 1, vpt: 20, size: [50, 50, 50], files: filesOf(AFTER, LIB) });
    const mAfter = compileMjx(AFTER, { size: [50, 50, 50], files: filesOf(AFTER, LIB) });
    expect(enteredErrors({ grid: rAfter.grid as never, finished: true, steps: 1, ms: 0 }, rAfter.palette, 20, mAfter.actions, 1)).toEqual([]);
    // Since T719 (TM3), `building` is built landscape nobody enters: checkProgram never applies `enteredErrors` to `building`.
    expect(checkProgram(BEFORE, BUILDING, undefined, filesOf(BEFORE, LIB), { dwelling: true }).error ?? '').not.toMatch(/dentro:/);
    expect(checkProgram(MOCK_COTTAGE_PROGRAM, BUILDING, undefined, {}, { dwelling: true }).error).toBeUndefined();
  });

  it('una capsula di prima tiene l’ingresso e i letti del piano dentro, ma la classe building non è più arredata (TM3)', async () => {
    const k = await bootComposing({ files: capsuleWorld(), store: memoryStore() }, CABINS, (plan) => ({
      ...plan,
      // What the plan puts inside its houses: a bed, as the bunks of astra's cabins.
      objects: [...plan.objects, { module: 'obj.bed', where: 'inside' }, { module: 'obj.bed', where: 'inside' }],
    }));
    ofBefore(k);
    await settle(k);
    const kk = k as unknown as { interiorPoints(id: number): Array<{ x: number; y: number }>; rebuildSolids(): void };
    // Since T719 (TM3), `building` is never furnished (`furnishedClass` is only `structure`); a Medium `structure` common house is.
    expect(k.forms.roleOf(ID)).toBeUndefined();
    expect(k.forms.interiorSpec(ID)).toBeUndefined();
    const capsules = k.ecs.query('structure', 'form').filter((id) => (k.ecs.get(id, 'form') as FormComp).model === ID);
    expect(capsules.length).toBeGreaterThan(0);
    let furnished = 0;
    for (const sid of capsules) {
      const fc = k.ecs.get(sid, 'form') as FormComp;
      const f = k.forms.ready(fc.model, fc.seed, fc.tint, fc.stratum);
      // Shown larger than its class's 2.5 tiles: at 14 voxels a tile, 3.6 tiles on its lot of 4.
      expect(f?.vpt).toBe(14);
      if (f?.result?.furniture?.length) furnished++;
      // A floor one is inside on: the renderer cuts the capsule above it, and things go on it.
      const points = kk.interiorPoints(sid);
      expect(points.length, `capsula ${sid}`).toBeGreaterThan(0);
      for (const p of points) expect(k.structureAt(p.x, p.y)).toBe(sid);
      // The way in: from the door's side, a body passes the hatch and stands inside.
      const at = k.ecs.get(sid, 'pos');
      expect(k.structureAt(at.x, at.y)).toBe(sid);
    }
    expect(furnished).toBe(0);
    // By contrast, a Medium `structure` common house receives `role:dwelling` and its interior.
    const mediumId = commonHouseModel(HOUSE, MEDIUM_HOUSE);
    expect(k.addModel(mediumId, MOCK_SMALL_HOUSE_PROGRAM, { class: 'structure', size: 'medium', name: 'Capsula media' }, 'prova')).toBe(true);
    expect(k.forms.roleOf(mediumId)).toBe('dwelling');
    expect(k.forms.interiorSpec(mediumId)?.author).toBe('role:dwelling');
    // The beds of the plans stand inside a capsule; one for which no capsule of its place has room left (furnished already, and a bed
    // keeps off the door) stands beside, on the ground (T407), never on the floor of a house one does not enter.
    const beds = k.ecs.query('module', 'pos', 'chunk').filter((id) => k.ecs.get(id, 'module').id === 'obj.bed' && CABINS.includes(k.ecs.get(id, 'chunk').key));
    const inside = beds.filter((id) => {
      const s = k.structureAt(k.ecs.get(id, 'pos').x, k.ecs.get(id, 'pos').y);
      return s !== undefined && capsules.includes(s);
    });
    expect(beds.length).toBeGreaterThan(2);
    expect(inside.length).toBeGreaterThanOrEqual(Math.ceil(beds.length / 2));
    for (const id of beds.filter((b) => !inside.includes(b))) {
      const p = k.ecs.get(id, 'pos');
      expect(k.floorAt(p.x, p.y), `letto a ${p.x},${p.y}`).toBe(k.groundAt(p.x, p.y));
    }
    // And what goes inside a structure with no floor inside goes into another of the place (not only a solid thing, T407).
    const sid = capsules[0];
    const ch = [...k.chunks.values()].find((c) => c.key === k.ecs.get(sid, 'chunk').key)!;
    const at = k.ecs.get(sid, 'pos');
    const shut = k.ecs.spawn({ pos: { x: at.x + 0.5, y: at.y + 0.5 }, form: { model: 'barile', seed: 1, yaw: 0 }, structure: { concept: 'un barile', class: 'building' }, chunk: { key: ch.key } });
    await k.forms.wait('barile', 1);
    kk.rebuildSolids();
    expect(kk.interiorPoints(shut)).toEqual([]);
    const fallback = { x: 1e6, y: 1e6 };
    let put = fallback;
    await (k as unknown as { placeInside(ch: unknown, sid: number, f: { x: number; y: number }, spawn: (x: number, y: number) => void): Promise<void> }).placeInside(ch, shut, fallback, (x, y) => (put = { x, y }));
    expect(put).not.toEqual(fallback);
    const into = k.structureAt(put.x, put.y);
    expect(into !== undefined && capsules.includes(into)).toBe(true);
    expect(k.free(put.x, put.y, INDOOR_R)).toBe(true);
  }, 60_000);

  it('in un luogo senza edifici ciò che il piano mette dentro e ferma un corpo non sta per strada', async () => {
    // The places around the start of the seed are ruins, with no lot (as astra's station places of a layout that lays none on its deck).
    const k = await bootComposing({ files: bundledFiles, store: memoryStore() }, ['-1,0'], (plan) => ({
      ...plan,
      objects: [...plan.objects, { module: 'obj.bed', where: 'inside' }, { module: 'obj.bed', where: 'anywhere' }],
    }));
    await settle(k);
    const ch = k.chunks.get('-1,0')!;
    expect(ch.stage).toBe('planned');
    expect(ch.lots).toEqual([]);
    const n = ch.plan!.objects.length;
    const origins = k.ecs.query('module', 'origin').filter((id) => k.ecs.get(id, 'module').id === 'obj.bed').map((id) => k.ecs.get(id, 'origin').key);
    // The bed for inside stays in the plan and is not put down; the one for anywhere is.
    expect(origins).not.toContain(`-1,0#o${n - 2}`);
    expect(origins).toContain(`-1,0#o${n - 1}`);
  }, 60_000);
});
