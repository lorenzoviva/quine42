// T720 (TM4 of T700, ADR-0381): the seed's three houses rewritten by hand at the least habitable floor. The Casetta (`building`, the generic of
// the small lots) is the one-room house of the Medium from the metre, 4 × 4 × 4 tiles at 16 voxels a tile; the Casa a graticcio (`structure`,
// the generic of the lots of 5 and more) a Large house one enters; the Fattoria a farm whose house one enters. Each passes, at every seed, the
// checks of a building one enters under the Large (`mediumErrors`: one storey reached from the door with its roof, the door and the storey at
// their least, `HABITABLE`, every room reached, the floor where one enters), and stands on the lots that wear it. Before, they were 0, 3.8 and
// 4.1 tiles² (their programs of before are kept in tests/fixtures/seme-di-prima).

import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { bundledFiles } from '../src/kernel/bundle';
import { mediumErrors } from '../src/kernel/agents/sculptor';
import { Forms, habitableFloor, InlineRunner, measureStructureFloor, MODELS_INDEX, runForm, vptOf, walkIn, type ModelInfo } from '../src/kernel/forms';
import { habitableErrors } from '../src/mj/check';
import { HABITABLE, MEDIUM_TILES, STRUCTURE_VPT } from '../src/mj/classes';
import type { RunResult } from '../src/mj/engine';

const HOUSES = [
  ['building', 'Casetta', 4],
  ['structure', 'Casa a graticcio', 5],
  ['fattoria', 'Fattoria', 6.25],
] as const;
const SEEDS = [1, 2, 3, 4];

const forms = new Forms(new InlineRunner());
forms.load(bundledFiles);
const index = JSON.parse(bundledFiles[MODELS_INDEX]!) as Record<string, ModelInfo>;

/** A seed's model run as the world runs it, bare (no interior): the grid, its palette, its density and the walk from the door. */
function ran(id: string, seed: number) {
  const req = forms.request(id, seed, undefined, { bare: true })!;
  const r = runForm(req);
  const vpt = req.vpt ?? vptOf(forms.info(id));
  return { r, vpt, seed: req.seed, floor: habitableFloor(walkIn(r.grid, r.palette, vpt, 0, r.model.actions, req.seed), vpt, 0) };
}

/** The tiles a run's solid voxels take on the ground, across and deep. */
function footprint(r: ReturnType<typeof runForm>, vpt: number): [number, number] {
  const g = r.grid;
  let x0 = g.X, x1 = -1, y0 = g.Y, y1 = -1;
  for (let z = 0; z < g.Z; z++)
    for (let y = 0; y < g.Y; y++)
      for (let x = 0; x < g.X; x++)
        if (g.cells[x + y * g.X + z * g.X * g.Y]) {
          x0 = Math.min(x0, x);
          x1 = Math.max(x1, x);
          y0 = Math.min(y0, y);
          y1 = Math.max(y1, y);
        }
  return [(x1 - x0 + 1) / vpt, (y1 - y0 + 1) / vpt];
}

describe('le case del seme alla soglia abitabile (T720, TM4)', () => {
  it('la Casetta è il monolocale della Media dal metro: 4 × 4 × 4 caselle a 16 voxel per casella', () => {
    expect(index.building).toMatchObject({ class: 'building', name: 'Casetta', vpt: STRUCTURE_VPT });
    const { r, vpt } = ran('building', 1);
    expect(vpt).toBe(STRUCTURE_VPT);
    expect([r.grid.X, r.grid.Y, r.grid.Z]).toEqual(MEDIUM_TILES.map((t) => t * STRUCTURE_VPT));
  });

  it.each(HOUSES)('%s (%s) si entra a ogni seme: un piano dalla porta, la porta, almeno 9 caselle² larghe 3, le stanze raggiunte', (id, _name, lot) => {
    for (const s of SEEDS) {
      const { r, vpt, seed, floor } = ran(id, s);
      const why = `${id}, seme ${s}`;
      expect(mediumErrors(r as unknown as RunResult, r.palette, vpt, r.model.actions, seed), why).toEqual([]);
      expect(habitableErrors(floor, vpt), why).toEqual([]);
      expect(floor.floor, why).toBeGreaterThanOrEqual(HABITABLE.floor);
      expect(floor.side, why).toBeGreaterThanOrEqual(HABITABLE.side);
      // It stands on the lots that wear it: the Casetta on those under 5 (the Medium of 4 juts half a tile on a lot of 3), the Casa a
      // graticcio on those of 5 and more, the Fattoria on its lot of the Large.
      const [w, d] = footprint(r, vpt);
      expect(Math.max(w, d), why).toBeLessThanOrEqual(lot);
    }
  }, 120_000);

  it('l’indice del seme porta il pavimento misurato dal kernel delle due strutture (ADR-0378)', () => {
    for (const id of ['structure', 'fattoria']) {
      const measured = measureStructureFloor(bundledFiles[`models/${id}.xml`]!, index[id]!);
      expect(index[id]!.floor, id).toEqual(measured);
      expect(measured!.floor, id).toBeGreaterThanOrEqual(HABITABLE.floor);
    }
  }, 60_000);

  it('le case di prima erano sotto la soglia: la Casetta piena, la Casa a graticcio e la Fattoria strette', () => {
    for (const [id, vpt] of [['building', 20], ['structure', STRUCTURE_VPT], ['fattoria', STRUCTURE_VPT]] as const) {
      const xml = readFileSync(`tests/fixtures/seme-di-prima/${id}.xml`, 'utf8');
      const r = runForm({ xml, seed: 1, vpt });
      const floor = habitableFloor(walkIn(r.grid, r.palette, vpt, 0, r.model.actions, 1), vpt, 0);
      expect(habitableErrors(floor, vpt).length, id).toBeGreaterThan(0);
    }
  }, 60_000);
});
