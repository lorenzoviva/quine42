// A complex of the fifth trial (T568), from the seed to the voxels, as one program would run it (the stages in order, each timed):
// 1. the massing of the setting (masse.ts), with the layer of the buildings: the typology of every building drawn once, before the wave;
// 2. the masks the kernel makes from it (edifici.ts `cellMasks`: the letter, the party walls, the shops, the stairs' doors, the fences);
// 3. the wave on the structural set (onda.ts: T543's way A); a seed the wave refuses passes to the next (the seeds tested, as today's);
// 4. T543's stitching with the masks (never between two buildings);
// 5. the voxels, every bay in its building's palette (voxel.ts);
// 6. the facades, the MarkovJunior program of the facades on all of them at once (facciate.ts);
// 7. the roofs, a MarkovJunior program on the outline of the mass (tetti.ts), the terraces only where a stair leads.

import { brickSet, type BrickSet } from '../grande/facce';
import { reachedBays, reachOf, type Fabric, type Reach } from '../grande/misure';
import { buildingsOf, cellMasks, massingSpecFor, SETTINGS, type Building, type Masks } from './edifici';
import { dressFacades, type FacadeRun } from './facciate';
import { massing, type Ground, type Massing, type Setting } from './masse';
import { stitch, wantedBays, wave, type Woven } from './onda';
import { AIR, KITS, structuralSet } from './tasselli';
import { roofComplex, roofPlans, type RoofRun } from './tetti';
import { assemble, type Voxels } from './voxel';

const sets = new Map<Setting, BrickSet>();
/** The structural set of a setting (its faces read once). */
export function setOf(setting: Setting): BrickSet {
  if (!sets.has(setting)) sets.set(setting, brickSet([...structuralSet(KITS[setting]), AIR]));
  return sets.get(setting)!;
}

export interface Complex {
  setting: Setting;
  ground: Ground;
  /** The seed asked, and the one the wave took (the next ones when it refused). */
  seed: number;
  used: number;
  massing: Massing;
  buildings: Building[];
  masks: Masks;
  woven: Woven;
  fabric: Fabric;
  /** Rule 10 on the graph of the bricks, before and after the stitching. */
  before: Reach;
  after: Reach;
  stitched: { opened: number; lost: number; ms: number };
  reached: Uint8Array;
  voxels: Voxels;
  roofs: RoofRun;
  facades: FacadeRun;
  ms: { massing: number; masks: number; wave: number; stitch: number; voxels: number; facades: number; roofs: number; total: number };
}

export interface Options {
  /** Stop before the facades and the roofs (the bare complex, for the measures of the wave alone). */
  bare?: boolean;
  /** Leave out one of the two passes (to see what each does). */
  without?: 'facades' | 'roofs';
  /** Seeds to try past the one asked when the wave refuses. */
  retries?: number;
}

export function buildComplex(setting: Setting, ground: Ground, seed: number, o: Options = {}): Complex | undefined {
  const spec = SETTINGS[setting];
  const set = setOf(setting);
  const t0 = performance.now();
  for (let k = 0; k <= (o.retries ?? 4); k++) {
    const s = seed + 1000 * k;
    const ta = performance.now();
    const m = massing(massingSpecFor(spec, ground), ground, s);
    const tb = performance.now();
    const buildings = buildingsOf(m, spec.typologies);
    const masks = cellMasks(set, m, buildings);
    const tc = performance.now();
    const w = wave(set, m, masks, s);
    if (!w.observed) continue;
    const td = performance.now();
    const fabric: Fabric = { set, X: w.X, Y: w.Y, Z: w.Z, at: Int32Array.from(w.observed), letter: m.letter };
    const before = reachOf(fabric, reachedBays(fabric));
    const st = stitch(fabric, masks, wantedBays(m));
    const reached = reachedBays(fabric);
    const after = reachOf(fabric, reached);
    const te = performance.now();
    const voxels = assemble(set, m, buildings, fabric.at, setting);
    const tf = performance.now();
    const facades = o.bare || o.without === 'facades' ? { facades: 0, cells: 0, ms: 0, windows: 0, balconies: 0, side: 0, failed: 0, sheet: { X: 0, Y: 0, Z: 0 } } : dressFacades(voxels, m, buildings, fabric, s);
    const tg = performance.now();
    const plans = roofPlans(m, buildings, fabric, reached);
    const roofs = o.bare || o.without === 'roofs' ? { plans, ms: 0, cells: 0, chimneys: 0, dormers: 0, failed: 0 } : roofComplex(voxels, m, plans, s);
    const th = performance.now();
    return {
      setting, ground, seed, used: s, massing: m, buildings, masks, woven: w, fabric, before, after, stitched: st, reached, voxels, roofs, facades,
      ms: { massing: tb - ta, masks: tc - tb, wave: td - tc, stitch: te - td, voxels: tf - te, facades: tg - tf, roofs: th - tg, total: th - t0 },
    };
  }
  return undefined;
}
