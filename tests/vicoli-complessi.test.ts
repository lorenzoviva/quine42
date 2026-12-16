// The lanes of the complexes and their underground (T697, V1 of docs/design/reti-su-piu-blocchi.md; ADR-0363): a model of the library in a
// street or a lane leaves a way of a tile (or the place stays empty), the proof walks on foot with a person's body and finds the open bays a
// cart or a wall closes, the colours of the underground are counted before the passes dress the complex, a seam fed by the next block that the
// program leaves undecided is the earth. Offline: no model is called.

import { describe, expect, it } from 'vitest';
import { bundledFiles } from '../src/kernel/bundle';
import { Colours, buildComplex, complexModules, complexSet, fabricSources, moduleFiles, openGround, runMassing, stitch, wantedBay, weave, type ComplexMassing, type ComplexModule } from '../src/kernel/complex';
import { PASSAGE_PLACES, PROP_BAND, PROP_WAY, propFit, propPlace, replaceable, type PropPiece } from '../src/kernel/complexprops';
import { UNDER_INPUT, preparedUnder, programLetters, readUnder } from '../src/kernel/complexunder';
import { cellMasks } from '../src/kernel/brickfabric';
import { BAY, BODY_H, BrickVoxels, STOREY, reachedBays, sideFace, type Fabric } from '../src/kernel/bricks';
import { BODY_R, PERSON_R, walkIn } from '../src/kernel/forms';

const files = bundledFiles;
const modules = complexModules(files);
const mod = (setting: string): ComplexModule => modules.find((m) => m.setting === setting)!;

/** A piece of the library made by hand: a solid box of `X × Y × Z` voxels of one colour. */
function box(model: string, X: number, Y: number, Z: number): PropPiece {
  return { id: model, model, X, Y, Z, cells: new Uint8Array(X * Y * Z).fill(1), alphabet: ['.', 'a'], palette: { a: { name: 'legno', color: '#7a5a3a' } } };
}

/** A cart, a bench, a fountain as wide as the bay: what the lanes of the seed's settings may take. */
const PIECES = [box('cart', 14, 24, 14), box('bench', 22, 8, 10), box('fountain', 26, 26, 20), box('post', 6, 6, 26)];

describe('un modello in un vano di strada o di vicolo lascia la via (T697)', () => {
  it('in ogni tassello di strada e di vicolo dei set del seme: il modello sta contro un lato con una casella libera accanto, o il posto resta vuoto', () => {
    let fitted = 0, tried = 0;
    for (const m of modules) {
      const set = complexSet(m, moduleFiles(files, m.dir));
      for (const b of set.bricks) {
        if (!replaceable(b) || !PASSAGE_PLACES.has(propPlace(b)!)) continue;
        b.props!.forEach((_, k) => {
          for (const piece of PIECES) {
            tried++;
            const fit = propFit(set, b, k, { ...piece, model: `${m.setting}-${b.name}-${piece.model}` });
            if (!fit) continue;
            fitted++;
            // Its box (t = 0): one side of the bay with a tile free beside it, never the band of the sides.
            const [x0, y0, , x1, y1] = fit.box;
            const gaps = [x0, BAY - 1 - x1, y0, BAY - 1 - y1];
            expect(Math.max(...gaps), `${m.setting} ${b.name} ${piece.model}`).toBeGreaterThanOrEqual(PROP_WAY);
            expect(Math.min(...gaps)).toBeGreaterThanOrEqual(PROP_BAND);
            // The bay keeps its faces (its passages as wide as the wave knew them).
            const v = new BrickVoxels(BAY, BAY, STOREY, fit.cells);
            for (let d = 0; d < 4; d++) expect(sideFace(v, d, b.indoor).k).toBe(sideFace(b.voxels, d, b.indoor).k);
          }
        });
      }
    }
    expect(tried).toBeGreaterThan(8);
    // The cart, the bench, the post find their place in the seed's lanes: the rule leaves the place empty only where nothing leaves the way.
    expect(fitted).toBeGreaterThan(tried / 3);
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
      // T721: the lot of neapolis at seed 1 digs its sewers since its small palazzi joined the one beside; where a stair of the underground
      // comes up in the ring (the railing round its flights) its bay is closed to a person, as at the seeds that dug them before (4, 5, 8):
      // the only bays allowed.
      const mouths = (r.info.under?.stairs ?? []).filter((s) => s.kind !== 'cellar').map((s) => s.at);
      const closed = (r.info.proof.openOut ?? []).filter((t) => {
        const [x, y] = t.split(' ')[0].split(',').map(Number);
        return !mouths.some(([mx, my]) => Math.abs(mx - x) + Math.abs(my - y) <= 1);
      });
      expect(closed, setting).toEqual([]);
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
