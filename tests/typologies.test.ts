// The typologies as data (T593, M3 of docs/design/strutture-modulari.md § 11; ADR-0299): the kernel's checks of a typology (its data,
// `typologyErrors`; the probe built and measured, `proveTypology`), the new fields (the stairwell, the ground storey of brick, the mezzanine,
// the functions of the rooms), and the seed's typologies and massings with the author's notes of 29/11 (neapolis's two architectures and
// its brutalist greys; in aurora and the steampunk the stairs inside, the fire escape of iron on a few). Offline: no model is called.

import { describe, expect, it } from 'vitest';
import { bundledFiles } from '../src/kernel/bundle';
import { assignRoomUses, type FabricRoom } from '../src/kernel/brickfabric';
import { buildComplex, colourDistance, complexErrors, complexModules, moduleFiles, PROBE_MASSING, probeXml, proveTypology, runMassing, TYPOLOGY_COHERENCE, typologyErrors, type ComplexModule, type TypologySpec } from '../src/kernel/complex';

const files = bundledFiles;
const modules = complexModules(files);
const mod = (setting: string): ComplexModule => modules.find((m) => m.setting === setting)!;
const typology = (setting: string, id: string): TypologySpec => mod(setting).typologies.find((t) => t.id === id)!;

describe('i controlli di una tipologia (T593)', () => {
  it('ogni tipologia del seme è coerente come dato', () => {
    for (const m of modules) for (const t of m.typologies) expect(typologyErrors(t), `${m.setting}/${t.id}`).toEqual([]);
  });

  it('i dati incoerenti tornano col motivo', () => {
    const t = typology('neapolis', 'palazzina-gialla');
    expect(typologyErrors({ ...t, width: 10 }).join()).toMatch(/non stanno in mezza campata/);
    expect(typologyErrors({ ...t, sill: 14, height: 18 }).join()).toMatch(/passano il piano/);
    expect(typologyErrors({ ...t, sill: 1 }).join()).toMatch(/marcapiano/);
    expect(typologyErrors({ ...typology('neapolis', 'popolare'), balconies: 'all' }).join()).toMatch(/portafinestra/);
    expect(typologyErrors({ ...t, panels: true }).join()).toMatch(/nastro/);
    expect(typologyErrors({ ...typology('neapolis', 'stecca'), timber: true }).join()).toMatch(/graticcio/);
    expect(typologyErrors({ ...typology('neapolis', 'palazzina-ocra'), ground: 'dwelling' }).join()).toMatch(/bottega/);
    // What must read on the wall is never its shade.
    expect(typologyErrors({ ...t, palette: { ...t.palette, frame: t.palette.wall } }).join()).toMatch(/palette.frame .* sfumatura del muro/);
    expect(typologyErrors({ ...t, palette: { ...t.palette, roof: 'd0b880' } }).join()).toMatch(/palette.roof/);
    expect(typologyErrors({ ...t, palette: { ...t.palette, wall: '507fa6' } }).join()).toMatch(/colore del vetro/);
    // The rooms: a hall only in a public building, the hotel rooms only in an inn.
    expect(typologyErrors({ ...typology('neapolis', 'stecca'), rooms: { ground: ['saloon'] } }).join()).toMatch(/sala pubblica/);
    expect(typologyErrors({ ...t, rooms: { upper: ['hotel-room'] } }).join()).toMatch(/locanda/);
    expect(colourDistance('000000', 'ffffff')).toBe(765);
  });

  it('il validatore dei moduli prende i campi nuovi e la coerenza dei dati', () => {
    const man = JSON.parse(files['modules/bricks.neapolis/manifest.json']);
    expect(complexErrors(man)).toEqual([]);
    const with_ = (patch: Record<string, unknown>) => complexErrors({ ...man, typologies: [{ ...man.typologies[0], ...patch }, ...man.typologies.slice(1)] }).join();
    expect(with_({ stairwell: 'spirale' })).toMatch(/stairwell/);
    expect(with_({ plinth: 'marmo' })).toMatch(/plinth/);
    expect(with_({ mezzanine: 'sì' })).toMatch(/mezzanine booleano/);
    expect(with_({ rooms: { ground: ['sauna'] } })).toMatch(/rooms/);
    expect(with_({ rooms: { cellar: ['storeroom'] } })).toMatch(/rooms/);
    expect(with_({ plinth: 'brick', stairwell: 'strip', mezzanine: false, rooms: { ground: ['shop', 'storeroom'] } })).toBe('');
    expect(with_({ width: 26 })).toMatch(/tipologia palazzina-ocra: finestre/);
  });

  it('la prova di una tipologia: ogni tipologia del seme regge le misure della quinta prova', { timeout: 120_000 }, () => {
    for (const m of modules) {
      const mf = moduleFiles(files, m.dir);
      for (const t of m.typologies) {
        const p = proveTypology(m, mf, t, 1);
        expect(p.problems, `${m.setting}/${t.id}`).toEqual([]);
        expect(p.coherence!.windows).toBeGreaterThan(0);
        expect(p.coherence!.aligned ?? 1).toBeGreaterThanOrEqual(TYPOLOGY_COHERENCE.aligned);
        expect(p.coherence!.shapes).toBeLessThanOrEqual(TYPOLOGY_COHERENCE.shapes);
      }
    }
  });

  it('una tipologia coerente come dato ma non a vederla torna col motivo misurato', { timeout: 30_000 }, () => {
    // The windows high under a deep cornice: the top storey has none, so the windows below stand alone.
    const t: TypologySpec = { ...typology('aurora', 'pietra'), sill: 18, height: 12, cornice: 'cornice' };
    expect(typologyErrors(t)).toEqual([]);
    const p = proveTypology(mod('aurora'), moduleFiles(files, mod('aurora').dir), t, 1);
    expect(p.problems.join()).toMatch(/una sopra l'altra/);
    // And one that the data refuse is not built at all.
    expect(proveTypology(mod('aurora'), moduleFiles(files, mod('aurora').dir), { ...t, sill: 1 }, 1).coherence).toBeUndefined();
  });
});

describe('i campi nuovi nel complesso (T593)', () => {
  const probe = (setting: string, t: TypologySpec) => {
    const m = mod(setting);
    const program = `massings/${PROBE_MASSING}.xml`;
    return buildComplex({ ...m, massings: [{ name: PROBE_MASSING, concept: 'prova', ground: 'lot', program, layers: 4 }], typologies: [t] }, { ...moduleFiles(files, m.dir), [m.dir + program]: probeXml(t) }, PROBE_MASSING, 1, { retries: 1, measure: true });
  };

  it('il pian terreno di mattoni ha i giunti; la tromba delle scale a vista vetra il nucleo', { timeout: 30_000 }, () => {
    const t = typology('neapolis', 'palazzina-mattoni');
    const r = probe('neapolis', t);
    const plinth = Object.values(r.palette).filter((e) => e.name === 'zoccolo').map((e) => e.color);
    expect(plinth).toEqual(expect.arrayContaining([`#${t.palette.wall2}`]));
    expect(plinth.length).toBe(2);
    // With the stairwell as windows, the core's sides take fewer panes than with the slit.
    const glass = (g: typeof r.grid, palette: typeof r.palette) => {
      const codes = new Set(g.alphabet.flatMap((ch, i) => (palette[ch]?.name === 'vetro' ? [i] : [])));
      let n = 0;
      for (const c of g.cells) if (codes.has(c)) n++;
      return n;
    };
    const blind = probe('neapolis', { ...t, stairwell: 'blind' });
    expect(glass(r.grid, r.palette)).toBeGreaterThan(glass(blind.grid, blind.palette));
  });

  it('una tipologia che rifiuta il soppalco non lo ha in nessun edificio suo', { timeout: 60_000 }, () => {
    const t = typology('steampunk', 'casa-mattoni');
    for (const seed of [1, 2, 3]) {
      const m = mod('steampunk');
      const r = buildComplex({ ...m, typologies: m.typologies.map((x) => ({ ...x, mezzanine: false })) }, moduleFiles(files, m.dir), 'lot', seed, { bare: true });
      expect(r.info.record.bays.filter((b) => b.tags.includes('mezzanine') && b.building !== undefined)).toEqual([]);
    }
    expect(t.mezzanine).toBeUndefined();
  });

  it('le funzioni delle stanze dette dalla tipologia, la più grande prima, le altre come l’ultima', () => {
    const r = (storey: number, tiles: number): FabricRoom => ({ building: 0, storey, bays: [storey * 100 + tiles], tiles, entrance: false });
    const inn = [r(0, 32), r(0, 12), r(0, 4), r(0, 2), r(1, 12), r(1, 12), r(1, 8), r(1, 4)];
    assignRoomUses(inn, 'inn', { ground: ['tavern', 'kitchen'] });
    // The ground as the typology says; above, the kernel's of an inn.
    expect(inn.map((x) => x.use)).toEqual(['tavern', 'kitchen', 'kitchen', 'kitchen', 'hotel-room', 'hotel-room', 'hotel-room', 'bathroom']);
    const saloon = [r(0, 32), r(0, 8), r(1, 16), r(1, 12)];
    assignRoomUses(saloon, 'saloon', { upper: ['hotel-room'] });
    expect(saloon.map((x) => x.use)).toEqual(['saloon', 'kitchen', 'hotel-room', 'hotel-room']);
  });
});

describe('le tipologie e le masse del seme con le note dell’autore (T593)', () => {
  it('neapolis ha le due architetture e il tocco brutalista', () => {
    const ids = mod('neapolis').typologies.map((t) => t.id);
    expect(ids).toEqual(expect.arrayContaining(['palazzina-ocra', 'palazzina-rosa', 'palazzina-gialla', 'palazzina-tufo', 'palazzina-mattoni', 'palazzina-travertino', 'popolare', 'stecca', 'villetta', 'torre']));
    expect(typology('neapolis', 'palazzina-mattoni')).toMatchObject({ plinth: 'brick', stairwell: 'strip' });
    // Colder and greyer: the mean saturation of the walls under T568's.
    const sat = (hex: string) => {
      const n = parseInt(hex, 16), c = [(n >> 16) & 255, (n >> 8) & 255, n & 255];
      return (Math.max(...c) - Math.min(...c)) / Math.max(...c);
    };
    const walls = mod('neapolis').typologies.map((t) => sat(t.palette.wall));
    expect(walls.reduce((a, b) => a + b, 0) / walls.length).toBeLessThan(0.3);
    expect(mod('neapolis').typologies.filter((t) => t.texture === 'concrete').length).toBeGreaterThanOrEqual(4);
  });

  it('aurora e lo steampunk: le scale dentro, la scala d’emergenza di ferro su pochi edifici, la locanda e l’albergo', { timeout: 60_000 }, () => {
    const count = (setting: string, massing: string, seed: number, letter: string) => {
      const m = mod(setting);
      const ms = m.massings.find((x) => x.name === massing)!;
      const { massing: v } = runMassing(m, ms, files[m.dir + ms.program], seed);
      let n = 0;
      for (let z = 0; z < v.Z; z++) for (let y = 0; y < v.Y; y++) for (let x = 0; x < v.X; x++) if (v.letter(x, y, z) === letter) n++;
      return n;
    };
    for (const seed of [1, 2, 3]) {
      expect(count('aurora', 'lot', seed, 'x')).toBe(0);
      expect(count('aurora', 'block', seed, 'x')).toBeLessThanOrEqual(1);
      // T616: one fire escape on the lot of a place, to a door of its first storey; three at most on a block.
      expect(count('steampunk', 'lot', seed, 'x')).toBe(1);
      expect(count('steampunk', 'block', seed, 'x')).toBeLessThanOrEqual(3);
      expect(count('steampunk', 'block', seed, 'u')).toBe(count('steampunk', 'block', seed, 'x'));
    }
    const r = buildComplex(mod('steampunk'), moduleFiles(files, mod('steampunk').dir), 'block', 1, { bare: true });
    const escapes = r.info.record.bays.filter((b) => b.tags.includes('fire-escape'));
    expect(escapes.length).toBeLessThanOrEqual(12);
    expect(typology('aurora', 'intonaco-rosa').rooms?.ground?.[0]).toBe('tavern');
    expect(typology('steampunk', 'albergo-ghisa')).toMatchObject({ use: 'inn', balconies: 'all' });
  });
});
