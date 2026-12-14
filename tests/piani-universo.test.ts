// The storeys of a universe (T689, ADR-0365; the author's of 6/12: aurora's buildings mostly of one or two storeys, rarely of three, also
// in the complexes): the shares of the storeys in the premises of the module of the complexes, read by the kernel. Every building of a
// complex draws its storeys from them and the kernel lowers the taller (`storeysByShares` in `runMassing`), the massing's own low houses
// counting first (`ownStoreys`, `storeyTakes`); a typology may say its storeys (aurora's inn at most two); the structures the Sculptor
// writes take theirs from the shares (`structureStoreys`) and the checks refuse more than the universe builds.

import { describe, expect, it } from 'vitest';
import { bundledFiles } from '../src/kernel/bundle';
import { complexErrors, complexModules, moduleFiles, normalShares, premisesErrors, runMassing, storeySharesFor, storeyTakes, typologiesErrors, type ComplexModule } from '../src/kernel/complex';
import { apartBuildings, premisesFor, premisesText, proveMassing, STOREY_LETTERS, structureStoreys } from '../src/kernel/massing';
import { checkProgram, filesOf } from '../src/kernel/agents/sculptor';
import { MOCK_STRUCTURE_PROGRAM } from '../src/kernel/ai/mockStructure';
import { classOf } from '../src/mj/classes';

const modules = complexModules(bundledFiles);
const mod = (setting: string): ComplexModule => modules.find((m) => m.setting === setting)!;
const bare = (m: ComplexModule): ComplexModule => ({ ...m, premises: undefined });

/** The storeys of every building of a massing over seeds, as one sees them, with its typology. */
function storeys(m: ComplexModule, massing: string, seeds: number, quarter: ComplexModule['quarters'][number] | null = m.quarters[0]) {
  const files = moduleFiles(bundledFiles, m.dir);
  const spec = m.massings.find((x) => x.name === massing)!;
  const out: Array<{ storeys: number; typology: string }> = [];
  for (let seed = 1; seed <= seeds; seed++) {
    const { massing: g, buildings } = runMassing(m, spec, files[m.dir + spec.program], seed, 10_000, quarter ?? undefined);
    for (const b of apartBuildings(buildings)) {
      const at = g.building(b.columns[0].x, b.columns[0].y);
      const n = Math.max(...b.columns.map((c) => Array.from({ length: g.Z }, (_v, z) => g.letter(c.x, c.y, z)).filter((ch) => STOREY_LETTERS.has(ch)).length));
      out.push({ storeys: n, typology: buildings[at].typology.id });
    }
  }
  return out;
}
const share = (xs: Array<{ storeys: number }>, n: number) => xs.filter((x) => x.storeys === n).length / xs.length;

describe('le quote dei piani come premessa (T689)', () => {
  it('le premesse accettano le quote per piani intere da 1 a 12 coi pesi 0-1; una tipologia dice i suoi piani', () => {
    expect(premisesErrors({ storeys: { max: 3 }, storeyShares: { 1: 0.45, 2: 0.45, 3: 0.1 } })).toEqual([]);
    expect(premisesErrors({ storeyShares: { 0: 1 } }).join()).toContain('non è un numero di piani');
    expect(premisesErrors({ storeyShares: { '1.5': 1 } }).join()).toContain('non è un numero di piani');
    expect(premisesErrors({ storeyShares: { 2: 2 } }).join()).toContain('un peso da 0 a 1');
    expect(premisesErrors({ storeyShares: { 2: 0 } }).join()).toContain('almeno un numero di piani con un peso');
    expect(premisesErrors({ storeyShares: [1, 2] }).join()).toContain('storeyShares');
    expect(normalShares({ 1: 0.2, 2: 0.2, 3: 0 })).toEqual({ 1: 0.5, 2: 0.5 });
    const inn = mod('aurora').typologies.find((t) => t.id === 'intonaco-rosa')!;
    expect(inn.storeys).toEqual({ max: 2 });
    expect(typologiesErrors([{ ...inn, storeys: { max: 0.5 } }]).join()).toContain('storeys');
    expect(complexErrors(JSON.parse(bundledFiles['modules/bricks.aurora/manifest.json']!))).toEqual([]);
  });

  it('aurora le dice nel seme, neapolis e lo steampunk no; una massa le prende dal modulo, una a sé e la stazione no', () => {
    const a = mod('aurora');
    expect(a.premises?.storeyShares).toEqual({ 1: 0.45, 2: 0.5, 3: 0.05 });
    expect(storeySharesFor(a, a.massings.find((m) => m.name === 'lot')!)).toEqual({ 1: 0.45, 2: 0.5, 3: 0.05 });
    expect(storeySharesFor(a, a.massings.find((m) => m.name === 'station')!)).toBeUndefined();
    expect(storeySharesFor(a, { landmark: true })).toBeUndefined();
    expect(storeySharesFor(a, { premises: { storeyShares: { 2: 1 } } })).toEqual({ 2: 1 });
    expect(mod('neapolis').premises?.storeyShares).toBeUndefined();
    expect(mod('steampunk').premises?.storeyShares).toBeUndefined();
    // What the Architect reads.
    expect(premisesText(premisesFor(a, {}))).toContain('gli edifici per piani: 1 piano il 45 %, 2 piani il 50 %, 3 piani il 5 %');
  });

  it('ogni piano dall’alto prende la sua quota dagli edifici alti abbastanza: con le case basse della massa la distribuzione torna', () => {
    const shares = { 1: 0.45, 2: 0.45, 3: 0.1 };
    // Every building as tall as the tallest share: the shares themselves.
    const all = storeyTakes(shares);
    expect(all[3]).toBeCloseTo(0.1);
    expect(all[2]).toBeCloseTo(0.5);
    expect(all[1]).toBe(1);
    // A massing of 42 % low houses, 27 % of two, 31 % of three (aurora's lot of a place): the final shares are the universe's.
    const own = { 1: 0.42, 2: 0.27, 3: 0.31 };
    const t = storeyTakes(shares, own);
    const at3 = own[3] * t[3];
    const at2 = (own[2] + own[3] * (1 - t[3])) * t[2];
    expect(at3).toBeCloseTo(0.1);
    expect(at2).toBeCloseTo(0.45);
  });

  it('sul lotto di un luogo di aurora gli edifici sono per lo più di uno o due piani, di tre di rado; senza le quote spesso di tre', () => {
    const a = mod('aurora');
    const before = storeys(bare(a), 'lot', 80);
    const after = storeys(a, 'lot', 80);
    expect(after.length).toBe(before.length);
    expect(share(before, 3)).toBeGreaterThan(0.25);
    expect(share(after, 3)).toBeLessThan(0.16);
    expect(share(after, 1) + share(after, 2)).toBeGreaterThan(0.84);
    expect(share(after, 2)).toBeGreaterThan(0.3);
    // Lowering never raises, never another number of buildings.
    expect(Math.max(...after.map((b) => b.storeys))).toBeLessThanOrEqual(3);
  });

  it('nel borgo di un blocco i tre piani scendono al 10 %, e la locanda non sta mai su tre piani', () => {
    const a = mod('aurora');
    const before = storeys(bare(a), 'block', 24);
    const after = storeys(a, 'block', 24);
    expect(share(before, 3)).toBeGreaterThan(0.13);
    expect(share(after, 3)).toBeLessThan(0.13);
    expect(after.filter((b) => b.typology === 'intonaco-rosa' && b.storeys > 2)).toEqual([]);
    expect(after.some((b) => b.typology === 'intonaco-rosa')).toBe(true);
  });

  it('senza quartiere (i complessi di prima dei quartieri) la locanda non sta su tre piani: prende un’altra tipologia che la massa veste', () => {
    const a = mod('aurora');
    const after = storeys(a, 'block', 24, null);
    expect(after.filter((b) => b.typology === 'intonaco-rosa' && b.storeys > 2)).toEqual([]);
    expect(after.some((b) => b.typology === 'intonaco-rosa')).toBe(true);
    // Without the bound of the inn, the program's own draw puts it on three storeys too.
    const loose: ComplexModule = { ...a, typologies: a.typologies.map((t) => ({ ...t, storeys: undefined })) };
    expect(storeys(loose, 'block', 24, null).some((b) => b.typology === 'intonaco-rosa' && b.storeys > 2)).toBe(true);
  });

  it('le masse abbassate tengono le premesse, si tessono e si camminano ai semi di prova; lo stesso seme dà la stessa massa', () => {
    const a = mod('aurora');
    const files = moduleFiles(bundledFiles, a.dir);
    for (const spec of a.massings.filter((m) => !m.body)) {
      const r = proveMassing(a, files, spec, files[a.dir + spec.program]);
      expect(r.errors, spec.name).toEqual([]);
    }
    const lot = a.massings.find((m) => m.name === 'lot')!;
    const one = runMassing(a, lot, files[a.dir + lot.program], 7);
    const two = runMassing(a, lot, files[a.dir + lot.program], 7);
    const letters = (r: typeof one) => Array.from({ length: r.massing.X * r.massing.Y * r.massing.Z }, (_v, i) => r.massing.letter(i % r.massing.X, Math.floor(i / r.massing.X) % r.massing.Y, Math.floor(i / (r.massing.X * r.massing.Y)))).join('');
    expect(letters(one)).toBe(letters(two));
  }, 120_000);
});

describe('le strutture dello Scultore nei piani dell’universo (T689)', () => {
  it('in aurora una struttura chiede due piani o tre, per lo più due, mai oltre tre; senza le quote niente', () => {
    const p = mod('aurora').premises;
    const asked = Array.from({ length: 400 }, (_v, i) => structureStoreys(p, `struttura-${i}`)!);
    expect(asked.every((s) => s.max === 3 && (s.want === 2 || s.want === 3))).toBe(true);
    const three = asked.filter((s) => s.want === 3).length / asked.length;
    expect(three).toBeGreaterThan(0.03);
    expect(three).toBeLessThan(0.18);
    expect(structureStoreys(p, 'struttura-1')).toEqual(structureStoreys(p, 'struttura-1'));
    expect(structureStoreys(mod('neapolis').premises, 'x')).toBeUndefined();
    expect(structureStoreys({ storeyShares: { 1: 1 } }, 'x')).toEqual({ want: 2, max: 2 });
  });

  it('i controlli rifiutano una struttura con più piani di quanti l’universo ne costruisce, col motivo', () => {
    const structure = classOf('structure')!;
    const files = filesOf(MOCK_STRUCTURE_PROGRAM, bundledFiles);
    expect(checkProgram(MOCK_STRUCTURE_PROGRAM, structure, undefined, files, { storeys: 3 }).error).toBeUndefined();
    expect(checkProgram(MOCK_STRUCTURE_PROGRAM, structure, undefined, files, { storeys: 1 }).error).toMatch(/piani: \d+ \(in questo mondo al più 1\)/);
  }, 120_000);
});
