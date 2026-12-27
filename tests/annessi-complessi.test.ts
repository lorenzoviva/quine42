// The buildings too small to live in (T721, TM5 of docs/design/taglia-minima-abitabile.md; ADR-0380; the author's of 15/12 to D6 of T700): a
// building one lives in has on its ground a square of 2 × 2 covered bays (4 × 4 tiles); a building of one bay is an annex (a storeroom, a shed,
// a garage), never lived in and rare (at most one for every three buildings one lives in, one at least); a small building beside one that has
// the square joins it (the inner wall open, the room extended), small ones side by side that together hold it are one; what is left is a
// terrace on the ground. On 12 seeds of the massings of neapolis, aurora and the steampunk, the seed's and the three the Council wrote for the
// quarters of the run 4 (the podere of aurora, the palazzo with the houses in the green of neapolis, the workshops in the lanes of orichalcum,
// in tests/fixtures/masse-del-concilio/), and the kernel's walk on what it made. Offline.

import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { bundledFiles } from '../src/kernel/bundle';
import { annexCap, apartColumns, buildComplex, complexModules, furnishingRooms, moduleFiles, runMassing, SMALL_BUILDINGS, type ComplexModule, type MassingSpec, type QuarterSpec } from '../src/kernel/complex';
import { proveMassing, withChoice } from '../src/kernel/massing';

const modules = complexModules(bundledFiles);
const mod = (setting: string): ComplexModule => modules.find((m) => m.setting === setting)!;

interface Fixture {
  setting: string;
  spec: MassingSpec;
  quarters: QuarterSpec[];
}
const fixtures = JSON.parse(readFileSync(new URL('./fixtures/masse-del-concilio/masse.json', import.meta.url), 'utf8')) as Record<string, Fixture>;

/** A module with its files and one massing to try (the seed's, or one of the Council's of the fixtures added to it). */
const withMassing = (setting: string, spec?: MassingSpec, xml?: string, quarters: QuarterSpec[] = []) => {
  const m = mod(setting);
  const files = moduleFiles(bundledFiles, m.dir);
  if (!spec || xml === undefined) return { mod: m, files };
  return { mod: { ...m, massings: [...m.massings.filter((x) => x.name !== spec.name), spec], quarters: [...m.quarters, ...quarters] }, files: { ...files, [m.dir + spec.program]: xml } };
};
const council = (name: string) => {
  const f = fixtures[name];
  return { ...withMassing(f.setting, f.spec, readFileSync(new URL(`./fixtures/masse-del-concilio/${name}.xml`, import.meta.url), 'utf8').replace(/\r\n/g, '\n'), f.quarters), spec: f.spec };
};

const COVERED = new Set([...'HPqQ']);
const SEEDS = Array.from({ length: 12 }, (_v, i) => i + 1);

/** Whether a set of columns holds a square of 2 × 2 covered bays on the ground. */
const lived = (cols: ReadonlyArray<{ x: number; y: number }>, letter: (x: number, y: number, z: number) => string): boolean => {
  const at = new Set(cols.filter((c) => COVERED.has(letter(c.x, c.y, 0))).map((c) => `${c.x},${c.y}`));
  return cols.some((c) => [0, 1].every((j) => [0, 1].every((i) => at.has(`${c.x + i},${c.y + j}`))));
};

describe('gli edifici troppo piccoli per viverci (T721)', () => {
  const all = [
    ...modules.flatMap((m) => m.massings.map((spec) => ({ label: `${m.setting}/${spec.name}`, ...withMassing(m.setting), spec, seed: true }))),
    ...Object.keys(fixtures).map((name) => ({ label: `${fixtures[name].setting}/${name} (Concilio)`, ...council(name), seed: false })),
  ];

  it('su 12 semi delle masse di neapolis, aurora e orichalcum: nessuna abitazione senza 2 × 2 vani coperti a terra, gli annessi di un vano ed entro il tetto', () => {
    expect(SMALL_BUILDINGS.side).toBe(2);
    expect([annexCap(1), annexCap(2), annexCap(3), annexCap(9)]).toEqual([1, 1, 1, 3]);
    let annexes = 0, before = 0;
    for (const { label, mod: m, files, spec } of all)
      for (const seed of SEEDS) {
        const r = runMassing(m, spec, files[m.dir + spec.program], seed);
        before += r.small.before.small;
        let homes = 0, sheds = 0;
        for (const b of r.buildings) {
          // A wall round a court with its towers (T837, `TypologySpec.walk`): a bay deep, and nobody's house.
          if (b.typology.walk) continue;
          for (const part of apartColumns(b.columns)) {
            if (b.annex) {
              sheds++;
              expect(part, `${label} seme ${seed}: un annesso è di un vano`).toHaveLength(1);
              expect(COVERED.has(r.massing.letter(part[0].x, part[0].y, 0)), `${label} seme ${seed}: l'annesso è coperto`).toBe(true);
              continue;
            }
            homes++;
            expect(lived(part, r.massing.letter), `${label} seme ${seed}: l'edificio in ${part[0].x},${part[0].y} ha a terra 2 × 2 vani coperti`).toBe(true);
          }
        }
        expect(sheds, `${label} seme ${seed}: annessi ${sheds} con ${homes} edifici in cui si vive`).toBeLessThanOrEqual(annexCap(homes));
        expect(r.small.annexes).toHaveLength(sheds);
        annexes += sheds;
      }
    // The massings of before drew small buildings, and the kernel kept some of them as annexes.
    expect(before).toBeGreaterThan(50);
    expect(annexes).toBeGreaterThan(12);
  });

  it('il seme non ne butta via nessuno; le masse del Concilio sì, e la prova di una massa nuova che li disegna la rimanda col motivo', () => {
    for (const { label, mod: m, files, spec, seed: ofSeed } of all) {
      const runs = SEEDS.map((seed) => runMassing(m, spec, files[m.dir + spec.program], seed).small);
      if (ofSeed) expect(runs.map((r) => r.terraces), `${label}: nessun vano del seme diventa terrazza`).toEqual(SEEDS.map(() => 0));
      else expect(runs.some((r) => r.terraces > 0), `${label}: il kernel ne fa terrazze`).toBe(true);
    }
    // The insulae of neapolis: the small palazzi join the one beside (T543's bassi and the palazzi one bay long), never a terrace.
    const n = withMassing('neapolis');
    const lot = n.mod.massings.find((x) => x.name === 'lot')!;
    const merged = SEEDS.map((seed) => runMassing(n.mod, lot, n.files[n.mod.dir + lot.program], seed).small.merged);
    expect(merged.some((v) => v > 0)).toBe(true);
    // The podere of aurora as the Architect wrote it would not come in now: the reason says the rule.
    const p = council('podere-sparso');
    const proof = proveMassing(p.mod, p.files, p.spec, p.files[p.mod.dir + p.spec.program]);
    expect(proof.errors.join(' ')).toContain('diventano terrazze');
    expect(proof.errors.join(' ')).toContain('almeno 2 × 2 vani');
  });

  /** A massing written by hand on the lot of a place (inner bays 1-5): a house of 2 × 2 (`a`), a bay beside it (`b`), two bays apart (`d`), a row of three (`c`). */
  const handXml = withChoice(
    `<sequence values="ASUOYGHFabcd" symmetry="()">
  <one steps="1">
    <rule in="UUUUU/UUUUU/UUUUU/UUUUU/UUUUU" out="aabUc/aaUUc/UUUUc/UUUUU/dUUUd"/>
  </one>
  <prl>
    <rule in="A A a" out="a A a"/>
    <rule in="A A b" out="b A b"/>
    <rule in="A A c" out="c A c"/>
    <rule in="A A d" out="d A d"/>
  </prl>
  <prl>
    <rule in="A a" out="F H"/>
    <rule in="A b" out="F H"/>
    <rule in="A c" out="F H"/>
    <rule in="A d" out="F H"/>
  </prl>
  <prl in="U" out="G"/>
  <prl in="O" out="S"/>
</sequence>
`,
    mod('aurora').typologies,
    { 'graticcio-bianco': 1 },
  );
  const handSpec: MassingSpec = { name: 'prova-annessi', concept: 'una casa col suo casotto', ground: 'lot', program: 'massings/prova-annessi.xml', layers: 2 };

  it('una massa scritta a mano: il vano accanto alla casa vi si fonde col muro aperto, un vano solo è l’annesso, il secondo e la fila di tre diventano terrazze', () => {
    const h = withMassing('aurora', handSpec, handXml);
    const r = runMassing(h.mod, handSpec, handXml, 1);
    const X = r.massing.X;
    expect(r.small.before).toEqual({ buildings: 5, small: 4, single: 3 });
    expect(r.small.merged).toBe(1);
    // The inner wall between the bay at 3,1 and the house's room at 2,1, on both sides (−x from 3,1, +x from 2,1).
    expect(r.small.opened).toEqual([(3 + X) * 4 + 2, (2 + X) * 4 + 0]);
    expect(r.small.annexes).toEqual([1 + 5 * X]);
    expect(r.small.terraces).toBe(4);
    for (const [x, y] of [[5, 5], [5, 1], [5, 2], [5, 3]]) {
      expect(r.massing.letter(x, y, 0), `terrazza in ${x},${y}`).toBe('Y');
      expect(r.massing.letter(x, y, 1)).toBe('A');
      expect(r.massing.building(x, y)).toBe(-1);
    }
    const house = r.buildings.find((b) => !b.annex)!;
    expect(house.columns.map((c) => `${c.x},${c.y}`).sort()).toEqual(['1,1', '1,2', '2,1', '2,2', '3,1']);
    const annex = r.buildings.find((b) => b.annex)!;
    expect(annex.columns).toEqual([{ x: 1, y: 5, top: 1 }]);
    expect(r.massing.building(1, 5)).toBe(annex.index);
  });

  it('fusi, annessi e terrazze si camminano: il collaudo arriva a ogni stanza a terra e a ogni vano aperto, e un annesso è un ripostiglio', { timeout: 120_000 }, () => {
    const h = withMassing('aurora', handSpec, handXml);
    const cases = [
      { label: 'a mano', ...h, name: handSpec.name, seed: 1, quarter: undefined as string | undefined },
      { label: 'neapolis/lot', ...withMassing('neapolis'), name: 'lot', seed: 3, quarter: undefined },
      { label: 'aurora/podere-sparso', ...council('podere-sparso'), name: 'podere-sparso', seed: 2, quarter: 'borgo-dei-cavatori' },
      { label: 'steampunk/officine-e-vicoli', ...council('officine-e-vicoli'), name: 'officine-e-vicoli', seed: 1, quarter: undefined },
    ];
    for (const c of cases) {
      const r = buildComplex(c.mod, c.files, c.name, c.seed, { under: false, ...(c.quarter ? { quarter: c.quarter } : {}) });
      expect(r.info.seed, `${c.label}: il seme chiesto si tesse`).toBe(c.seed);
      expect(r.info.proof.groundOut, `${c.label}: ogni stanza a terra raggiunta`).toEqual([]);
      expect(r.info.proof.onlyGraph, c.label).toEqual([]);
      expect(r.info.proof.openOut ?? [], `${c.label}: ogni vano aperto (le terrazze comprese) raggiunto da una persona`).toEqual([]);
      expect(r.info.small, c.label).toBeDefined();
      const sheds = r.info.buildings.flatMap((b, k) => (b.annex ? [k] : []));
      expect(sheds.length, c.label).toBe(r.info.small!.annexes);
      const rooms = furnishingRooms(r.info).filter((x) => sheds.includes(x.building));
      if (sheds.length) expect(rooms.length, `${c.label}: l'annesso ha la sua stanza`).toBeGreaterThan(0);
      // On its plan (T724) an annex is a storeroom or, on a street, a garage (the record says it since T727); never lived in.
      for (const room of rooms) expect([undefined, 'storeroom', 'garage'], `${c.label}: la stanza di un annesso`).toContain(room.use);
      const units = r.info.plan!.units.filter((u) => sheds.includes(u.building));
      if (sheds.length) expect(units.length, `${c.label}: l'annesso ha la sua unità`).toBeGreaterThan(0);
      for (const u of units) expect(['storage', 'garage'], `${c.label}: l'unità di un annesso`).toContain(u.kind);
    }
  });
});
