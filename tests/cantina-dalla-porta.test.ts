// From the door one goes down to the cellar (T820, ADR-0442): in the three universes of T743 51 of the structures sent back to the Sculptor came back
// for «dalla porta non si scende in cantina», and in most of them the way was there: the cellar was as wide as its stair, and the checks looked at it
// before the kernel dug it under all the house. The kernel opens the way after the program and before the checks (`houseCellar`): the house the
// Sculptor's checks, the validator and the world read is one. The cases of the bench (`lab/banco/cantine-porta/`) as small changes of the offline
// country house, at more than one seed; a house already right stays voxel by voxel what it was; a house with no room for a stair goes back.

import { describe, expect, it } from 'vitest';
import { bundledFiles } from '../src/kernel/bundle';
import { MOCK_STRUCTURE_PROGRAM } from '../src/kernel/ai/mockStructure';
import { checkSeed, filesOf } from '../src/kernel/agents/sculptor';
import { CELLAR_SEED_COUNT, cellarSeat, houseCellar, widenCellar } from '../src/kernel/cellar';
import { cellarStoreys, FormCache, Forms, groundOfForm, habitablePartsOf, InlineRunner, runForm, walkIn, type ModelInfo } from '../src/kernel/forms';
import { roomsReached } from '../src/kernel/interior';
import { instanceSeed } from '../src/kernel/rng';
import { classOf } from '../src/mj/classes';
import { compileMjx } from '../src/mj/model';
import { colorTable, type VoxelGrid } from '../src/mj/mesh';
import { runMjx } from '../src/mj/run';

const VPT = 16, BASE = 20, SEEDS = [1, 2, 3];
const structure = classOf('structure')!;

/** A box from its corner (x, y, z), its size and its letter: at Large the body's inside is x 10-94, the hall y 55-84, the room behind y 20-49. */
const box = (x: number, y: number, z: number, w: number, d: number, h: number, color: string) => `<box at="${x + (w - 1) / 2} ${y + (d - 1) / 2} ${z}" size="${w} ${d} ${h}" color="${color}"/>`;
/** The place of the cellar the Architect marks: nine cells of the plan by three, what the part's stair and its walls take. */
const strip = (x: number, y: number, w = 45, d = 15) => box(x, y, 19, w, d, 1, 'D');

/** The offline country house with another cellar (`marked` instead of the one under the whole body), things put in after it, the inner door or not. */
function country(marked: string, after = '', innerDoor = true): string {
  const xml = MOCK_STRUCTURE_PROGRAM.replace('<all in="[hsi] B" out="* D" symmetry="(xy)"/>', marked)
    .replace('<prl in="D/B" out="B/*" symmetry="()" steps="10"/>', '')
    .replace('<import file="part-cellar"/>', `<import file="part-cellar"/>${after}`);
  return innerDoor ? xml : xml.replace(/<one in="fffffffffff\/WWWWWWWWWWW[^>]*\/>/, '');
}

interface Built {
  grid: VoxelGrid;
  model: ReturnType<typeof compileMjx>;
  seed: number;
}

function build(xml: string, seed: number): Built {
  const model = compileMjx(xml, { size: [100, 100, 80 + BASE], base: BASE, files: filesOf(xml, bundledFiles) });
  const r = runMjx(model, instanceSeed(seed), { deadline: 60_000 });
  expect(r.finished).toBe(true);
  return { grid: r.grid, model, seed };
}

const open = (b: Built) => houseCellar(b.grid, b.model.program.palette, VPT, BASE, b.model.actions, b.seed);
const walk = (b: Built, grid: VoxelGrid) => walkIn(grid, b.model.program.palette, VPT, BASE, b.model.actions, b.seed);
const down = (b: Built, grid: VoxelGrid) => cellarStoreys(walk(b, grid), BASE, VPT).length > 0;
const holds = (b: Built, grid: VoxelGrid) => !!groundOfForm(grid, b.model.program.palette, VPT, BASE).hole;
const storeys = (b: Built, grid: VoxelGrid) => habitablePartsOf(walk(b, grid), VPT, 30, BASE).storeys.length;

/** The voxels over the ground the kernel changed. */
function changed(before: VoxelGrid, after: VoxelGrid): Array<[number, number, number]> {
  const { X, Y, Z } = before;
  const out: Array<[number, number, number]> = [];
  for (let i = BASE * X * Y; i < X * Y * Z; i++) if (before.cells[i] !== after.cells[i]) out.push([i % X, Math.floor(i / X) % Y, Math.floor(i / (X * Y))]);
  return out;
}

/** The program passes the Sculptor's checks at a seed, as a structure asked with a cellar. */
const passes = (xml: string, seed: number) => expect(checkSeed(xml, structure, undefined, seed, filesOf(xml, bundledFiles), { cellar: 1 }), `seme ${seed}`).toBeUndefined();

describe('dalla porta si scende in cantina (T820)', () => {
  it('una cantina larga quanto la sua scala: i controlli guardano la casa col suo scavo, e la casa sopra non cambia', () => {
    const xml = country(strip(30, 58));
    for (const seed of SEEDS) {
      const b = build(xml, seed);
      expect(down(b, b.grid), `seme ${seed}`).toBe(false);
      const h = open(b)!;
      expect(h.way).toBeUndefined();
      expect(down(b, h.grid)).toBe(true);
      expect(changed(b.grid, h.grid)).toEqual([]);
      passes(xml, seed);
    }
  }, 300_000);

  it('il piede della scala contro il muro della casa: vanno i muri vecchi accanto al piede, la scala resta', () => {
    const xml = country(strip(10, 58));
    const ways = new Set<string | undefined>();
    for (const seed of SEEDS) {
      const b = build(xml, seed);
      const h = open(b)!;
      ways.add(h.way);
      expect(down(b, h.grid), `seme ${seed}`).toBe(true);
      expect(changed(b.grid, h.grid)).toEqual([]);
      const k = b.grid.alphabet.indexOf('k');
      for (let i = 0; i < BASE * 100 * 100; i++) if (b.grid.cells[i] === k) expect(h.grid.cells[i]).toBe(k);
      passes(xml, seed);
    }
    expect(ways).toEqual(new Set([undefined, 'foot']));
  }, 300_000);

  it('la scala sbuca in una stanza senza porta: il kernel ne apre una nel muro che divide, alta e larga come una porta', () => {
    const xml = country(strip(40, 32), '', false);
    for (const seed of SEEDS) {
      const b = build(xml, seed);
      expect(roomsReached(walk(b, b.grid), VPT, BASE).rooms.some((r) => !r.reached), `seme ${seed}`).toBe(true);
      const h = open(b)!;
      expect(h.way).toBe('door');
      expect(down(b, h.grid)).toBe(true);
      expect(holds(b, h.grid)).toBe(true);
      expect(roomsReached(walk(b, h.grid), VPT, BASE).rooms.every((r) => r.reached)).toBe(true);
      // Only the inner wall is cut (y 50-54), 30 high and at least 11 wide, never up to the slab.
      const cut = changed(b.grid, h.grid);
      expect(cut.every(([, y, z]) => y >= 50 && y <= 54 && z >= BASE + 1 && z <= BASE + 30)).toBe(true);
      const xs = new Set(cut.map(([x]) => x));
      expect(xs.size).toBeGreaterThanOrEqual(11);
      expect(cut).toHaveLength(xs.size * 5 * 30);
      expect(storeys(b, b.grid)).toBe(1);
      expect(storeys(b, h.grid)).toBe(2);
      passes(xml, seed);
    }
  }, 300_000);

  it('l’uscita della scala sotto un mobile: la scala va dove si arriva, il pavimento si richiude, i piani e le stanze restano', () => {
    const xml = country(strip(30, 58), box(69, 56, 21, 10, 20, 14, 'b'));
    for (const seed of SEEDS) {
      const b = build(xml, seed);
      expect(down(b, b.grid), `seme ${seed}`).toBe(false);
      const h = open(b)!;
      expect(h.way).toBe('stair');
      expect(down(b, h.grid)).toBe(true);
      expect(holds(b, h.grid)).toBe(true);
      expect(storeys(b, h.grid)).toBe(2);
      expect(roomsReached(walk(b, h.grid), VPT, BASE).rooms.every((r) => r.reached)).toBe(true);
      // Over the ground only the floor changes, inside the walls: a stairwell shut, another open. The front and the roofs are the Sculptor's.
      const cut = changed(b.grid, h.grid);
      expect(cut.length).toBeGreaterThan(0);
      expect(cut.every(([x, y, z]) => z === BASE && x >= 10 && x <= 94 && y >= 20 && y <= 89)).toBe(true);
      // One stairwell: every opening of the floor over the cellar is a stair's, four treads of five by ten.
      const seen = colorTable(h.grid.alphabet, b.model.program.palette);
      let wells = 0;
      for (let y = 20; y < 85; y++) for (let x = 10; x < 95; x++) if (!seen[h.grid.cells[x + y * 100 + BASE * 10_000]]) wells++;
      expect(wells).toBe(200);
      passes(xml, seed);
    }
  }, 300_000);

  it('una stanza senza pavimento sopra la cantina, e senza porta: il pavimento torna, la porta si apre, si scende', () => {
    const xml = country(strip(10, 20, 85, 30), box(10, 20, 20, 85, 30, 1, 'B'), false);
    for (const seed of [1, 2]) {
      const b = build(xml, seed);
      const h = open(b)!;
      expect(h.way, `seme ${seed}`).toBe('stair');
      expect(down(b, h.grid)).toBe(true);
      expect(holds(b, h.grid)).toBe(true);
      expect(storeys(b, h.grid)).toBe(2);
      passes(xml, seed);
    }
  }, 300_000);

  it('una casa piena di banchi, senza posto per la scala, torna allo Scultore col motivo e la misura che serve', () => {
    const counters: Array<[number, number, number, number]> = [[19, 64, 27, 3], [55, 64, 31, 3], [19, 76, 27, 6], [55, 76, 31, 6], [19, 39, 67, 2], [49, 20, 46, 10], [74, 56, 10, 20]];
    const xml = country(strip(30, 58), counters.map(([x, y, w, d]) => box(x, y, 21, w, d, 10, 'b')).join(''));
    const b = build(xml, 1);
    const h = open(b);
    expect(h?.way).toBeUndefined();
    expect(down(b, h?.grid ?? b.grid)).toBe(false);
    const why = checkSeed(xml, structure, undefined, 1, filesOf(xml, bundledFiles), { cellar: 1 })!;
    expect(cellarSeat(VPT, BASE)).toEqual({ floor: 29, wide: 10, under: 39 });
    expect(why).toMatch(/cantina: dalla porta non si scende in cantina, e il kernel non trova dove posare una scala: servono al piano terra 29 × 10 voxel liberi .* 39 di cantina/);
  }, 120_000);

  it('una casa già giusta resta identica, voxel per voxel, e uguale a ogni giro', () => {
    for (const seed of [...SEEDS, 4]) {
      const b = build(MOCK_STRUCTURE_PROGRAM, seed);
      const wide = widenCellar(b.grid, b.model.program.palette, VPT, BASE, b.model.actions, seed)!;
      const h = open(b)!;
      expect(h.way, `seme ${seed}`).toBeUndefined();
      expect(Buffer.from(h.grid.cells).equals(Buffer.from(wide.grid.cells))).toBe(true);
    }
    // A function of the building: twice the same voxels, where the stair is the kernel's too.
    const b = build(country(strip(30, 58), box(69, 56, 21, 10, 20, 14, 'b')), 1);
    expect(Buffer.from(open(b)!.grid.cells).equals(Buffer.from(open(b)!.grid.cells))).toBe(true);
    // Without a cellar there is nothing to open.
    const none = compileMjx(MOCK_STRUCTURE_PROGRAM, { size: [100, 100, 80], files: filesOf(MOCK_STRUCTURE_PROGRAM, bundledFiles) });
    expect(houseCellar(runMjx(none, instanceSeed(1), { deadline: 60_000 }).grid, none.program.palette, VPT, 0, none.actions, 1)).toBeUndefined();
  }, 300_000);

  it('il mondo fa la stessa casa dei controlli, e la cantina si arreda e regge ancora (ADR-0368)', async () => {
    const id = 'casa-col-mobile';
    const index = JSON.parse(bundledFiles['models/index.json']!) as Record<string, ModelInfo>;
    index[id] = { class: 'structure', name: 'la casa col mobile sulla scala', cellar: 1, seeds: 4 } as ModelInfo;
    const xml = country(strip(30, 58), box(69, 56, 21, 10, 20, 14, 'b'));
    const forms = new Forms(new InlineRunner(new FormCache()));
    forms.load({ ...bundledFiles, 'models/index.json': JSON.stringify(index), [`models/${id}.xml`]: xml });
    for (const seed of [1, 2]) {
      const q = forms.request(id, seed, undefined, { bare: true })!;
      const made = runForm(q).grid;
      const m = compileMjx(q.xml, { size: q.size, base: q.base, files: q.files, self: id });
      const r = runMjx(m, q.seed, { deadline: 60_000 });
      expect(Buffer.from(made.cells).equals(Buffer.from(houseCellar(r.grid, m.program.palette, q.vpt, q.base!, m.actions, q.seed)!.grid.cells))).toBe(true);
      const f = (await forms.settled(id, seed))!;
      expect(f.furnished).toBe(true);
      expect(f.hole).toBeDefined();
      expect((f.result!.furniture ?? []).filter((p) => p.box[2] < f.base).length, `seme ${seed}`).toBeGreaterThanOrEqual(CELLAR_SEED_COUNT);
      expect(groundOfForm(f.result!.grid, f.result!.palette, f.vpt, f.base).hole).toBeDefined();
      expect(cellarStoreys(walkIn(f.result!.grid, f.result!.palette, f.vpt, f.base, m.actions, q.seed), f.base, f.vpt).length).toBeGreaterThan(0);
    }
  }, 300_000);
});
