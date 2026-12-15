// The cellars as large as their house, and furnished (T683, ADR-0367): in the run 4 of the beta the cellars of every universe were small (17-53 %
// of the house's covered floor) and bare (0-1 pieces: the room kept free beside the stair was all the room there was). The kernel digs the
// cellar of a building under the covered floor of its ground storey within its walls (`widenCellar`), grows the cellars of a complex under all
// their building (`spreadCellars`), furnishes a complex's cellars with their building, and gives a cellar the Scenografo has not furnished
// its own rule from the library (`cellarSeedRule`): the barrels, the shelves, the racks, the crates, the tools, the pantry; the storeroom in a
// world of the void. Rule 10: the cellar is one room the stair reaches all of, and the world's cellar rule holds.

import { describe, expect, it } from 'vitest';
import { bundledFiles } from '../src/kernel/bundle';
import { MOCK_STRUCTURE_PROGRAM } from '../src/kernel/ai/mockStructure';
import { bodyGround, FormCache, Forms, groundOfForm, holesOf, InlineRunner, runForm, stepOf, storeysOf, walkIn, type ModelInfo } from '../src/kernel/forms';
import { CELLAR_SEED_AUTHOR, CELLAR_SEED_COUNT, cellarSeedRule, widenCellar } from '../src/kernel/cellar';
import { CELLAR_ROUND, FURNISHING } from '../src/kernel/furnish';
import { cellMasks } from '../src/kernel/brickfabric';
import { complexModules, complexSet, fabricSources, moduleFiles, runMassing, stitch, wantedBay, weave, type ComplexModule } from '../src/kernel/complex';
import { preparedUnder, readUnder } from '../src/kernel/complexunder';
import type { Fabric } from '../src/kernel/bricks';
import { compileMjx } from '../src/mj/model';
import { runMjx } from '../src/mj/run';
import { surfaces, type VoxelGrid } from '../src/mj/mesh';
import type { PaletteEntry } from '../src/mj/engine';
import { DX, DY } from '../src/mj/wfc';

const HOUSE = 'villetta-cantina';

/** The seed with the offline country house and its cellar of one tile (the Sculptor's offline program), with an interior if given. */
function library(interior?: unknown, more: Record<string, string> = {}): Forms {
  const index = JSON.parse(bundledFiles['models/index.json']!) as Record<string, ModelInfo>;
  index[HOUSE] = { class: 'structure', name: 'la villetta con la cantina', cellar: 1, seeds: 4, ...(interior ? { interior } : {}) } as ModelInfo;
  const forms = new Forms(new InlineRunner(new FormCache()));
  forms.load({ ...bundledFiles, 'models/index.json': JSON.stringify(index), [`models/${HOUSE}.xml`]: MOCK_STRUCTURE_PROGRAM, ...more });
  return forms;
}

/** Voxel columns of floor under the ground a body stands on that the kernel's ground reaches (`lab/scripts/cantine-universi.ts`). */
function cellarColumns(g: VoxelGrid, palette: Record<string, PaletteEntry>, vpt: number, base: number): number {
  const hole = holesOf(g, palette, base);
  if (!hole) return 0;
  const step = stepOf(vpt);
  const fill = new Uint16Array(hole.length);
  for (let i = 0; i < hole.length; i++) fill[i] = hole[i] ? 0 : base;
  const standing = surfaces(g, palette, step + 1, Math.ceil(0.7 * vpt), fill).block;
  const { start, z, block } = bodyGround(g, palette, vpt, base, hole).levels;
  let n = 0;
  for (let i = 0; i < hole.length; i++) {
    if (!hole[i]) continue;
    for (let l = start[i]; l < start[i + 1]; l++) if (z[l] < base - step && !standing[l] && !block[l]) n++;
  }
  return n;
}

/** The house's program run as the Sculptor wrote it, without the kernel's cellar: the grid, its palette, its door. */
function asWritten(forms: Forms, seed: number) {
  const q = forms.request(HOUSE, seed, undefined, { bare: true })!;
  const m = compileMjx(q.xml, { size: q.size, base: q.base, files: q.files, self: HOUSE });
  const r = runMjx(m, q.seed, { deadline: 60_000 });
  const grid: VoxelGrid = { X: r.grid.X, Y: r.grid.Y, Z: r.grid.Z, cells: new Uint8Array(r.grid.cells), alphabet: [...r.grid.alphabet] };
  return { q, m, grid, palette: m.program.palette, base: q.base! };
}

describe('la cantina sotto tutta la casa (T683)', () => {
  it('il kernel la scava sotto il pavimento coperto del pian terreno: più grande, regge, la scala e la casa restano, i piani anche', () => {
    const forms = library();
    for (const seed of [1, 2, 3]) {
      const { q, m, grid, palette, base } = asWritten(forms, seed);
      const wide = runForm(q);
      const g = wide.grid;
      const XY = g.X * g.Y;
      const before = cellarColumns(grid, palette, q.vpt, base), after = cellarColumns(g, palette, q.vpt, base);
      // The offline house's cellar was a room of about 15 tiles² under the hall; now under the whole covered floor within its walls.
      expect(after, `seme ${seed}`).toBeGreaterThan(1.4 * before);
      // The world's cellar rule holds, and nothing over the ground changed: the house is the Sculptor's.
      expect(groundOfForm(g, palette, q.vpt, base).hole).toBeDefined();
      for (let i = base * XY; i < g.cells.length; i++) if (g.cells[i] !== grid.cells[i]) throw new Error(`seme ${seed}: il kernel ha toccato la casa in ${i}`);
      // The stair of the cellar stays, voxel by voxel; what the kernel writes under the ground are the cellar's own letters.
      const stair = grid.alphabet.indexOf('k');
      for (let i = 0; i < base * XY; i++) if (grid.cells[i] === stair) expect(g.cells[i]).toBe(stair);
      for (let i = 0; i < base * XY; i++) if (g.cells[i] !== grid.cells[i]) expect(['D', 'V', '.']).toContain(g.cells[i] ? g.alphabet[g.cells[i]] : '.');
      // The storeys a body reaches over the ground are the same; the cellar is one room a body reaches from the door (rule 10).
      const over = (gg: VoxelGrid) => storeysOf(walkIn(gg, palette, q.vpt, base, m.actions, q.seed), q.vpt).filter((z) => z >= base - stepOf(q.vpt));
      expect(over(g)).toEqual(over(grid));
    }
  }, 300_000);

  it('una cantina che non c’è, che non regge o che non ha casa sopra resta com’è', () => {
    const empty: VoxelGrid = { X: 40, Y: 40, Z: 40, cells: new Uint8Array(40 * 40 * 40), alphabet: ['.', 'D'] };
    const palette = { D: { color: '6f655a' } } as Record<string, PaletteEntry>;
    expect(widenCellar(empty, palette, 16, 20)).toBeUndefined();
    expect(widenCellar(empty, palette, 16, 0)).toBeUndefined();
    // A floor under the ground nobody reaches (no stair): the cellar does not hold, the kernel does not dig.
    const pit = { ...empty, cells: new Uint8Array(empty.cells) };
    for (let y = 10; y < 20; y++) for (let x = 10; x < 20; x++) pit.cells[x + y * 40] = 1;
    expect(widenCellar(pit, palette, 16, 20)).toBeUndefined();
  });
});

describe('la regola della cantina del kernel (T683)', () => {
  const catalogue = [
    { id: 'banco', name: 'Banco da lavoro' },
    { id: 'barile', name: 'Barile' },
    { id: 'cartello', name: 'Cartello' },
    { id: 'cellar-rack', name: 'Rastrelliera delle botti' },
    { id: 'cellar-shelf', name: 'Scaffale della cantina' },
    { id: 'credenza', name: 'Credenza' },
    { id: 'furniture', name: 'Cassa' },
    { id: 'letto', name: 'Letto' },
    { id: 'obj-armadietto-stagno', name: 'Armadietto stagno da molo' },
    { id: 'obj-botte-del-sidro', name: 'Botte del sidro' },
    { id: 'part-leaf', name: 'Parte: le ante' },
  ];

  it('dalla libreria, una cosa per parola prima: la botte, lo scaffale, la rastrelliera, la cassa, gli attrezzi, la dispensa', () => {
    const rule = cellarSeedRule(catalogue)!;
    expect(rule).toEqual({ room: 'cellar', furniture: ['barile', 'cellar-shelf', 'cellar-rack', 'furniture', 'banco', 'credenza', 'obj-botte-del-sidro'], count: CELLAR_SEED_COUNT });
    // Never the bed, the sign, a part of a model.
    for (const id of ['letto', 'cartello', 'part-leaf']) expect(rule.furniture).not.toContain(id);
  });

  it('in un mondo del vuoto è il magazzino: le casse e gli armadietti prima', () => {
    expect(cellarSeedRule(catalogue, true)!.furniture.slice(0, 3)).toEqual(['furniture', 'obj-armadietto-stagno', 'cellar-rack']);
  });

  it('senza nulla di una cantina nella libreria, nessuna regola', () => {
    expect(cellarSeedRule([{ id: 'letto', name: 'Letto' }])).toBeUndefined();
  });

  it('una casa con la cantina e senza interno la prende da sola; lo Scenografo resta da chiedere; la sua regola viene prima', () => {
    const bare = library();
    expect(bare.ownInterior(HOUSE)).toBeUndefined();
    const rules = bare.request(HOUSE, 1)!.interior!.rules;
    expect(rules).toHaveLength(1);
    expect(rules[0]).toMatchObject({ room: 'cellar', count: CELLAR_SEED_COUNT });
    expect(rules[0].furniture).toEqual(expect.arrayContaining(['barile', 'cellar-shelf', 'cellar-rack', 'furniture']));
    expect(CELLAR_SEED_AUTHOR).toBe('kernel');
    // The Scenografo's cellar rule decides: the kernel's is not added.
    const own = library({ rules: [{ room: 'cellar', furniture: ['cellar-shelf'], count: 2 }, { storey: 0, room: 'hall', furniture: ['banco'], count: 2 }] });
    expect(own.request(HOUSE, 1)!.interior!.rules.filter((r) => r.room === 'cellar')).toEqual([{ room: 'cellar', furniture: ['cellar-shelf'], count: 2 }]);
    // A cellar rule by stratum only: the kernel's after it, for a cellar dug in another.
    const strata = library({ rules: [{ room: 'cellar', stratum: 'clay', furniture: ['barile'], count: 2 }] });
    const sr = strata.request(HOUSE, 1)!.interior!.rules;
    expect(sr[0]).toMatchObject({ room: 'cellar', stratum: 'clay' });
    expect(sr.at(-1)).toMatchObject({ room: 'cellar', count: CELLAR_SEED_COUNT });
    expect(sr.at(-1)!.stratum).toBeUndefined();
    // A model with no cellar takes nothing of it.
    expect(bare.request('letto', 1)!.interior).toBeUndefined();
    expect(FURNISHING).toBe(6);
  });

  it('arredata: la cantina grande prende più pezzi, contro i muri, e regge ancora', async () => {
    const forms = library();
    let most = 0;
    for (const seed of [1, 2]) {
      const f = (await forms.settled(HOUSE, seed))!;
      expect(f.furnished).toBe(true);
      expect(f.hole).toBeDefined();
      const down = (f.result!.furniture ?? []).filter((p) => p.box[2] < f.base);
      // The kernel's rule asks 3 pieces for every 4 tiles² of the cellar, up to three times (`CELLAR_ROUND`); some places the guard refuses.
      expect(down.length, `seme ${seed}`).toBeGreaterThanOrEqual(CELLAR_SEED_COUNT);
      most = Math.max(most, down.length);
      expect(groundOfForm(f.result!.grid, f.result!.palette, f.vpt, f.base).hole).toBeDefined();
    }
    expect(most).toBeGreaterThan(CELLAR_SEED_COUNT);
    expect(CELLAR_ROUND.most).toBe(3);
  }, 300_000);
});

describe('le cantine dei complessi (T683)', () => {
  const files = bundledFiles;
  const mod: ComplexModule = complexModules(files).find((m) => m.setting === 'neapolis')!;
  const mf = moduleFiles(files, mod.dir);

  it('una cantina cresce sotto tutto il suo edificio: nessun vano di terra del suo edificio accanto a lei', () => {
    for (const massing of ['block', 'lot']) {
      const spec = mod.massings.find((x) => x.name === massing)!;
      const { massing: m, buildings } = runMassing(mod, spec, mf[mod.dir + spec.program], 1);
      const set = complexSet(mod, mf);
      const masks = cellMasks(set, { X: m.X, Y: m.Y, Z: m.Z, letter: m.letter, building: m.building, shops: (b) => buildings[b]?.typology.ground === 'shops' });
      const w = weave(set, masks, m.X, m.Y, m.Z, 1);
      const f: Fabric = { set, X: m.X, Y: m.Y, Z: m.Z, at: w.at! };
      stitch(f, masks, fabricSources(f, m), (p, i) => wantedBay(m)(p, i, m.X, m.Y));
      const um = readUnder(files[`${mod.dir}${spec.under}`], preparedUnder(m, f), m, 1);
      const cellars = um.stairs.filter((s) => s.kind === 'cellar');
      expect(cellars.length, massing).toBeGreaterThan(0);
      for (let y = 0; y < m.Y; y++)
        for (let x = 0; x < m.X; x++) {
          if (um.letter(x, y, 1) !== 'C') continue;
          const b = m.building(x, y);
          expect(cellars.some((s) => s.building === b)).toBe(true);
          for (let d = 0; d < 4; d++) {
            const nx = x + DX[d], ny = y + DY[d];
            if (nx < 0 || ny < 0 || nx >= m.X || ny >= m.Y) continue;
            if (m.building(nx, ny) === b) expect(um.letter(nx, ny, 1), `${massing} ${nx},${ny}`).not.toBe('E');
          }
        }
    }
  }, 300_000);

  it('arredate col loro edificio: la regola del kernel mette i pezzi giù, e il complesso regge', async () => {
    const forms = new Forms(new InlineRunner(new FormCache()));
    forms.load(files);
    const id = 'complex-neapolis-lot';
    expect(forms.request(id, 1)!.interior!.rules.some((r) => r.room === 'cellar')).toBe(true);
    let down = 0;
    for (const seed of [1, 2]) {
      const f = (await forms.settled(id, seed, undefined, 600_000))!;
      expect(f.status).toBe('ready');
      if (!f.result!.complex!.under) continue;
      down += (f.result!.furniture ?? []).filter((p) => p.box[2] < f.base).length;
    }
    expect(down).toBeGreaterThan(0);
  }, 600_000);
});
