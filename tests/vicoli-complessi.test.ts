// The lanes of the complexes and their underground (T697, V1 of docs/design/reti-su-piu-blocchi.md; ADR-0363): a model of the library in a
// street or a lane leaves a way of a tile (or the place stays empty), the proof walks on foot with a person's body and finds the open bays a
// cart or a wall closes, the colours of the underground are counted before the passes dress the complex, a seam fed by the next block that the
// program leaves undecided is the earth. Offline: no model is called.

import { describe, expect, it } from 'vitest';
import { bundledFiles } from '../src/kernel/bundle';
import { Colours, buildComplex, complexModules, complexSet, fabricSources, moduleFiles, openGround, runMassing, stitch, wantedBay, weave, type ComplexMassing, type ComplexModule } from '../src/kernel/complex';
import { dressProps, PROP_BAND, propPlace, replaceable, type PropPiece } from '../src/kernel/complexprops';
import { UNDER_INPUT, preparedUnder, programLetters, readUnder } from '../src/kernel/complexunder';
import { cellMasks } from '../src/kernel/brickfabric';
import { BAY, BODY_H, STOREY, fabricVoxels, reachedBays, type Fabric } from '../src/kernel/bricks';
import { BODY_R, PERSON_R, walkIn } from '../src/kernel/forms';

const files = bundledFiles;
const modules = complexModules(files);
const mod = (setting: string): ComplexModule => modules.find((m) => m.setting === setting)!;

/** A piece of the library made by hand: a solid box of `X × Y × Z` voxels of one colour. */
function box(model: string, X: number, Y: number, Z: number): PropPiece {
  return { id: model, model, X, Y, Z, cells: new Uint8Array(X * Y * Z).fill(1), alphabet: ['.', 'a'], palette: { a: { name: 'legno', color: '#7a5a3a' } } };
}

/** A cart, a bench, a fountain as wide as the bay, a post: what the lanes of the seed's settings may take. */
const PIECES = [box('cart', 14, 24, 14), box('bench', 22, 8, 10), box('fountain', 26, 26, 20), box('post', 6, 6, 26)];

describe('una cosa in un vano di strada o di vicolo lascia la via (T697, T834)', () => {
  it('in ogni tassello di strada e di vicolo dei set del seme, nel mezzo di una via larga un vano: la cosa sta contro un lato e una persona passa, o il posto resta vuoto', () => {
    let stood = 0, tried = 0;
    for (const m of modules) {
      const set = complexSet(m, moduleFiles(files, m.dir));
      const plain = set.patterns.findIndex((p) => p.brick.name === 'strada' && p.t === 0);
      for (const b of set.bricks) {
        if (!replaceable(b) || !['street', 'lane'].includes(propPlace(b)!)) continue;
        // The walls of two rows of rooms, and the lane between them.
        const wall = (d: number) => set.patterns.findIndex((p) => p.brick.family === 'room' && p.brick.size.every((n) => n === 1) && p.faces[d].k === 'W' && !p.brick.props?.length);
        const at = Int32Array.of(wall(1), wall(1), wall(1), plain, set.patterns.findIndex((p) => p.brick.name === b.name && p.t === 0), plain, wall(3), wall(3), wall(3));
        const fabric: Fabric = { set, X: 3, Y: 3, Z: 1, at };
        const v = fabricVoxels(fabric);
        for (const piece of PIECES)
          for (const seed of [1, 2, 3]) {
            tried++;
            const cells = new Uint8Array(v.X * v.Y * 2 * STOREY);
            cells.set(v.cells);
            const r = dressProps(set, fabric, { X: v.X, Y: v.Y, Z: 2 * STOREY, cells, code: () => 200 }, [{ key: piece.model, places: ['street', 'lane'], weight: 1, back: true, piece }], seed);
            if (!r.dressed.length) continue;
            stood++;
            // As large as it is, off the band of the sides where its bays do not meet; beside it a person of the world goes by.
            const [x0, y0, , x1, y1] = r.dressed[0].box;
            expect([x1 - x0 + 1, y1 - y0 + 1].sort((p, q) => p - q)).toEqual([piece.X, piece.Y].sort((p, q) => p - q));
            const [above, below] = [y0 - BAY, 2 * BAY - 1 - y1];
            expect(Math.min(above, below), `${m.setting} ${b.name} ${piece.model}`).toBeGreaterThanOrEqual(PROP_BAND);
            expect(Math.max(above, below)).toBeGreaterThanOrEqual(Math.ceil(2 * PERSON_R * 16));
          }
      }
    }
    expect(tried).toBeGreaterThan(24);
    // The bench and the post find their place in the seed's lanes; the fountain as wide as the bay never does.
    expect(stood).toBeGreaterThan(tried / 4);
    expect(stood).toBeLessThan(tried);
  });

  it('una persona del mondo passa dove passa il viandante: il cammino del kernel col corpo più largo', () => {
    // A corridor 10 voxels wide between two walls: the wanderer (7) goes through, a person of the world (11) does not.
    const X = 64, Y = 48, Z = 40;
    const cells = new Uint8Array(X * Y * Z);
    for (let z = 0; z < Z; z++)
      for (let y = 0; y < Y; y++)
        for (let x = 0; x < X; x++) {
          const wall = y >= 16 && y < 32 && (x < 27 || x > 36);
          if (z < 2 || (wall && z < 30)) cells[x + y * X + z * X * Y] = 1;
        }
    const grid = { X, Y, Z, cells, alphabet: ['.', 'W'], log: [], epoch: 0 };
    const palette = { W: { name: 'muro', color: '#888888' } };
    const beyond = (r: number) => walkIn(grid, palette, 16, 2, [], 1, { jumps: false, closed: true, radius: r, from: [[32, 44, 2]] }).celle.some((c) => c.y < 10);
    expect(2 * BODY_R * 16).toBeLessThan(10);
    expect(2 * PERSON_R * 16).toBeGreaterThan(10);
    expect(beyond(BODY_R)).toBe(true);
    expect(beyond(PERSON_R)).toBe(false);
    // Without the radius, the wanderer's.
    expect(walkIn(grid, palette, 16, 2, [], 1, { jumps: false, closed: true, from: [[32, 44, 2]] }).celle.some((c) => c.y < 10)).toBe(true);
    expect(BODY_H).toBeGreaterThan(0);
  });
});

describe('il collaudo del complesso a piedi, coi vani aperti (T697)', () => {
  it('un complesso del seme: nessun vano aperto a terra chiuso a una persona del mondo, e il collaudo lo dice', { timeout: 120_000 }, () => {
    for (const [setting, massing] of [['aurora', 'lot'], ['neapolis', 'lot']] as const) {
      const m = mod(setting);
      if (!m.massings.some((x) => x.name === massing)) continue;
      const r = buildComplex(m, moduleFiles(files, m.dir), massing, 1);
      // T721: the lot of neapolis at seed 1 digs its sewers since its small palazzi joined the one beside; the bay over the flights of the
      // stair that comes up in the ring is the stair's, not an open bay (T710): none is closed.
      expect(r.info.proof.openOut, setting).toEqual([]);
      expect(r.info.proof.groundOut, setting).toEqual([]);
    }
  });

  it('la ricucitura raggiunge anche i vani aperti del piano terra', () => {
    const m = mod('neapolis');
    const mf = moduleFiles(files, m.dir);
    const spec = m.massings.find((x) => x.name === 'lot')!;
    const { massing, buildings } = runMassing(m, spec, mf[m.dir + spec.program], 1);
    const set = complexSet(m, mf);
    const masks = cellMasks(set, { X: massing.X, Y: massing.Y, Z: massing.Z, letter: massing.letter, building: massing.building, shops: (b) => buildings[b]?.typology.ground === 'shops' });
    const w = weave(set, masks, massing.X, massing.Y, massing.Z, 1);
    const f: Fabric = { set, X: massing.X, Y: massing.Y, Z: massing.Z, at: w.at! };
    const sources = fabricSources(f, massing);
    stitch(f, masks, sources, (p, i) => wantedBay(massing)(p, i, massing.X, massing.Y) || openGround(p, i, massing.X, massing.Y));
    const seen = reachedBays(f, sources);
    const shut = Array.from({ length: massing.X * massing.Y }, (_, i) => i).filter((i) => openGround(set.patterns[f.at[i]], i, massing.X, massing.Y) && !seen[i]);
    expect(shut).toEqual([]);
    // Only the ground storey's open bays: a terrace is the roof's.
    const p0 = set.patterns[f.at[0]];
    expect(openGround(p0, massing.X * massing.Y, massing.X, massing.Y)).toBe(false);
  });
});

describe('il sottosuolo che non cade (T697)', () => {
  it('i colori: oltre le 255 lettere ciò che veste il complesso prende il colore più vicino, il sottosuolo li ha contati prima', () => {
    const c = new Colours();
    for (let i = 1; i <= 255; i++) c.code(`k${i}`, 'muro', (i * 0x010101).toString(16).padStart(6, '0'));
    expect(c.alphabet).toHaveLength(256);
    expect(() => c.code('ancora', 'muro', 'ff0000')).toThrow(/255 colori/);
    // The nearest: a red near the reddest grey, the same letter again for the same key.
    const near = c.near('facciata:rosso', 'muro', 'fefefe');
    expect(near).toBe(c.code('k254', 'muro', 'fefefe'));
    expect(c.near('facciata:rosso', 'muro', '000000')).toBe(near);
    expect(c.alphabet).toHaveLength(256);
    // Under 255 the same as `code`.
    const d = new Colours();
    expect(d.near('a', 'muro', '123456')).toBe(d.code('a', 'muro', '123456'));
  });

  it('una cucitura che il blocco accanto alimenta, lasciata indecisa dal programma, è terra: il resto regge e la cucitura è detta', () => {
    const m = mod('neapolis');
    const mf = moduleFiles(files, m.dir);
    const spec = m.massings.find((x) => x.name === 'lot')!;
    const { massing, buildings } = runMassing(m, spec, mf[m.dir + spec.program], 1);
    const set = complexSet(m, mf);
    const masks = cellMasks(set, { X: massing.X, Y: massing.Y, Z: massing.Z, letter: massing.letter, building: massing.building, shops: (b) => buildings[b]?.typology.ground === 'shops' });
    const f: Fabric = { set, X: massing.X, Y: massing.Y, Z: massing.Z, at: weave(set, masks, massing.X, massing.Y, massing.Z, 1).at! };
    const lot: { m: ComplexMassing; f: Fabric } = { m: massing, f };
    // A program that settles the kernel's letters but the seam fed by the next block.
    const xml = `<sequence values="Ew${UNDER_INPUT.colours}${UNDER_INPUT.sewerFed}C"><prl in="w" out="E"/>${[...UNDER_INPUT.colours].map((c) => `<prl in="${c}" out="E"/>`).join('')}</sequence>`;
    const prep = preparedUnder(lot.m, lot.f, { sewer: [0, 2], fed: { sewer: [0] } }, programLetters(xml));
    const seam = prep.seams.find((s) => s.fed)!;
    expect(seam).toBeDefined();
    expect(prep.grid.alphabet[prep.grid.cells[seam.at[0] + seam.at[1] * prep.grid.X + seam.at[2] * prep.grid.X * prep.grid.Y]]).toBe(UNDER_INPUT.sewerFed);
    const um = readUnder(xml, prep, lot.m, 1);
    expect(um.letter(seam.at[0], seam.at[1], seam.at[2])).toBe('E');
    expect(um.dropped).toContain('sewer-seam');
    // Any other letter left is still the program's error, which goes back to it (rule 2).
    const left = `<sequence values="Ew${UNDER_INPUT.colours}"><prl in="w" out="E"/></sequence>`;
    expect(() => readUnder(left, preparedUnder(lot.m, lot.f, { sewer: [0, 2] }, programLetters(left)), lot.m, 1)).toThrow(/lascia "[a-f]"/);
  });
});
