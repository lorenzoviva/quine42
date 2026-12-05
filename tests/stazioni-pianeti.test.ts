// The planets and the stations with the complexes (T597, M7 of docs/design/strutture-modulari.md § 11; ADR-0307; D11 A to T568): the
// quarters of a band (a planet's own massings and typologies, the structural set shared), the station of the void as a complex (the domed
// hall, the modules of the hull, the piers), and what the globe of a planet paints of its complexes from afar. Offline.

import { afterEach, describe, expect, it } from 'vitest';
import { bundledFiles } from '../src/kernel/bundle';
import { bandQuarterRule, buildComplex, COMPLEX_DRAW, complexDrawn, complexErrors, complexModules, massingFor, massingsErrors, moduleFiles, quartersErrors, quartersOfBand, typologyErrors, type ComplexModule } from '../src/kernel/complex';
import { domeXml } from '../src/kernel/complexpasses';
import { compileMjx } from '../src/mj/model';
import { Kernel } from '../src/kernel/kernel';
import { memoryStore } from '../src/kernel/repo';
import { MemoryChunks } from '../src/kernel/chunks';
import { MockAiModels } from '../src/kernel/ai/mock';
import type { TextCall } from '../src/kernel/ai/models';
import { asVillage, bootComposing } from './world';
import { QUARTER_TASK } from '../src/kernel/agents/quarters';
import { DEFAULT_NATURE } from '../src/kernel/nature';
import { complexRise, COMPLEX_NEAR, planetPlace } from '../src/kernel/planets';
import { readStructure } from '../src/kernel/agents/cartography';
import type { FileMap } from '../src/kernel/types';

const files = bundledFiles;
const modules = complexModules(files);
const mod = (setting: string): ComplexModule => modules.find((m) => m.setting === setting)!;
const S = 18;

describe('i quartieri di una fascia e le masse di una stazione: i dati (T597)', () => {
  it('un quartiere dice la sua fascia, da 0 a 8; una massa di stazione sta sul lotto di un luogo', () => {
    const m = mod('aurora');
    const ms = m.massings.map((x) => x.name), ts = m.typologies.map((t) => t.id);
    const q = { name: 'colonia', concept: 'la colonia', massings: { lot: 1 }, typologies: { pietra: 1 } };
    expect(quartersErrors([{ ...q, band: 2 }], ms, ts)).toEqual([]);
    expect(quartersErrors([{ ...q, band: 0 }], ms, ts)).toEqual([]);
    expect(quartersErrors([{ ...q, band: 9 }], ms, ts).join()).toMatch(/band, la fascia/);
    expect(quartersErrors([{ ...q, band: 1.5 }], ms, ts).join()).toMatch(/band, la fascia/);
    const station = m.massings.find((x) => x.body === 'station')!;
    expect(massingsErrors([station])).toEqual([]);
    expect(massingsErrors([{ ...station, ground: 'block' }]).join()).toMatch(/una stazione sta sul lotto/);
    expect(massingsErrors([{ ...station, body: 'asteroid' }]).join()).toMatch(/body, solo station/);
    // The dome is a roof a typology may have.
    const hall = m.typologies.find((t) => t.id === 'stazione-cupola')!;
    expect(hall.roof).toBe('dome');
    expect(typologyErrors(hall)).toEqual([]);
  });

  it('ogni modulo del seme ha la sua stazione, coi suoi tipi; le masse delle città non la tirano mai, una stazione tira solo la sua', () => {
    for (const m of modules) {
      expect(complexErrors(JSON.parse(files[`${m.dir}manifest.json`])), m.setting).toEqual([]);
      const station = m.massings.filter((x) => x.body === 'station');
      expect(station.map((x) => x.name), m.setting).toEqual(['station']);
      for (let pick = 0; pick < 1_000_000; pick += 7919) {
        expect(massingFor(m, 'lot', pick)?.body, m.setting).toBeUndefined();
        expect(massingFor(m, 'lot', pick, m.quarters[0])?.body, m.setting).toBeUndefined();
        expect(massingFor(m, 'lot', pick, m.quarters[0], 'station')?.name, m.setting).toBe('station');
      }
      expect(massingFor(m, 'block', 5, undefined, 'station')).toBeUndefined();
    }
  });

  it('i quartieri di una fascia: con i pianeti solo i suoi, senza solo quelli senza fascia', () => {
    const m = mod('neapolis');
    const grown: ComplexModule = { ...m, quarters: [...m.quarters, { name: 'colonia', concept: 'la colonia', massings: { lot: 1 }, typologies: { stecca: 1 }, band: 1 }] };
    expect(quartersOfBand(grown, undefined).map((q) => q.name)).toEqual(m.quarters.map((q) => q.name));
    expect(quartersOfBand(grown, 1).map((q) => q.name)).toEqual(['colonia']);
    expect(quartersOfBand(grown, 2)).toEqual([]);
  });

  it('la regola del kernel per un pianeta: un quartiere della terra coi pesi tirati di nuovo, della sua fascia, mai la copia di un altro', () => {
    const m = mod('neapolis');
    const a = bandQuarterRule(m, 1, 1234)!;
    expect(a).toEqual(bandQuarterRule(m, 1, 1234));
    expect(a.band).toBe(1);
    expect(m.quarters.some((q) => q.name === a.name)).toBe(false);
    const base = m.quarters.find((q) => a.name.startsWith(`${q.name}-`))!;
    expect(Object.keys(a.massings)).toEqual(Object.keys(base.massings));
    expect(Object.keys(a.typologies)).toEqual(Object.keys(base.typologies));
    for (const [k, v] of Object.entries(a.typologies)) expect(v > 0).toBe(base.typologies[k] > 0);
    // Two planets (or two seeds) never the same shares.
    const others = [2, 3, 4, 5].map((band) => bandQuarterRule(m, band, 1234 + band)!);
    expect(new Set([a, ...others].map((q) => JSON.stringify(q.typologies))).size).toBeGreaterThan(1);
    // Written beside the module's, it holds.
    const man = JSON.parse(files[`${m.dir}manifest.json`]);
    expect(complexErrors({ ...man, quarters: [...man.quarters, a, ...others] })).toEqual([]);
    // A module without quarters of the land: none.
    expect(bandQuarterRule({ quarters: [] }, 1, 5)).toBeUndefined();
  });

  it('l’estrazione del complesso di un luogo è una funzione pura del seme e del luogo', () => {
    let n = 0, blocks = 0;
    for (let cx = 0; cx < 100; cx++) {
      const d = complexDrawn(7, cx, 3);
      expect(d).toEqual(complexDrawn(7, cx, 3));
      if (d) n++, (blocks += d.block ? 1 : 0);
    }
    expect(n).toBeGreaterThan(15);
    expect(n).toBeLessThan(45);
    expect(blocks).toBeLessThan(n);
    expect(complexDrawn(7, 1, 1, 1, 0)).toMatchObject({ block: false });
    expect(complexDrawn(7, 1, 1, 0)).toBeUndefined();
    expect(COMPLEX_DRAW.chance).toBe(Kernel.COMPLEX_CHANCE);
  });
});

describe('la stazione del vuoto come complesso (T597)', () => {
  it('la cupola: un programma del kernel che il motore compila', () => {
    expect(() => compileMjx(domeXml(6, 5), { size: [64, 64, 64] })).not.toThrow();
  });

  for (const setting of ['neapolis', 'aurora', 'steampunk']) {
    it(`${setting}: la sala con la cupola, i moduli dello scafo dove l’ambientazione li vuole, i moli; la prova piena`, { timeout: 60_000 }, () => {
      const m = mod(setting);
      const r = buildComplex(m, moduleFiles(files, m.dir), 'station', 3);
      expect(r.info.proof.groundOut).toEqual([]);
      expect(r.info.proof.onlyGraph).toEqual([]);
      const ids = r.info.buildings.map((b) => b.typology);
      expect(ids).toContain('stazione-cupola');
      expect(ids.every((id) => id.startsWith('stazione-'))).toBe(true);
      if (setting === 'steampunk') expect(ids).toEqual(['stazione-cupola']);
      expect(r.roofKinds).toContain('dome');
      // The dome rises over its hall: voxels well above the slab of the second storey, round (fewer at the top than at the drum).
      const g = r.grid;
      const slab = 2 * Math.round(g.Z / 6);
      const row = (z: number) => {
        let n = 0;
        for (let i = 0; i < g.X * g.Y; i++) if (g.cells[i + z * g.X * g.Y]) n++;
        return n;
      };
      const tops: number[] = [];
      for (let z = 0; z < g.Z; z++) if (row(z)) tops.push(z);
      const top = Math.max(...tops);
      expect(top).toBeGreaterThan(slab + 20);
      expect(row(top)).toBeLessThan(row(slab + 8));
    });
  }
});

// ---------------------------------------------------------------- in the world

const PLANETS = [
  { name: 'Aldora', sky: 'earth' },
  { name: 'Velmar', sky: 'earth', seed: 777 },
];

/** A world of the void with planets building complexes (aurora's module), the models off. */
const voidWorld = (): FileMap => {
  const cfg = JSON.parse(bundledFiles['universe.json']);
  return { ...bundledFiles, 'universe.json': JSON.stringify({ ...cfg, seed: 11, complexes: true, nature: { ...DEFAULT_NATURE, geography: 'void', sky: 'stars', planets: PLANETS }, ai: { ...cfg.ai, maxModels: 0 } }, null, 2) + '\n' };
};

/** The local models, counting what they are asked; every place composed is a village (`asVillage`, T668). */
class Villages extends MockAiModels {
  readonly asked: string[] = [];
  constructor() {
    super();
    this.corruptRate = 0;
  }
  async text(call: TextCall): Promise<string> {
    this.asked.push(call.task);
    return super.text(call);
  }
}

describe('nel mondo: le città dei pianeti e le sale delle stazioni (T597)', () => {
  const chance = Kernel.COMPLEX_CHANCE, blocks = Kernel.COMPLEX_BLOCKS;
  afterEach(() => {
    Kernel.COMPLEX_CHANCE = chance;
    Kernel.COMPLEX_BLOCKS = blocks;
  });

  const complexOf = (k: Kernel, key: string) => (k.chunks.get(key)?.plan?.structures ?? []).map(readStructure).find((s) => s.complex !== undefined);

  it('su un pianeta i complessi vestono il suo quartiere, scritto una volta per pianeta; un altro pianeta il suo', async () => {
    Kernel.COMPLEX_CHANCE = 1;
    Kernel.COMPLEX_BLOCKS = 0;
    const ai = new Villages();
    const k = await bootComposing({ files: voidWorld(), store: memoryStore(), ai, chunks: new MemoryChunks() }, undefined, asVillage);
    const land = k.complexModule()!.quarters.map((q) => q.name);
    const seen = new Map<number, string>();
    for (const band of [1, 2]) {
      const x0 = planetPlace(band, S);
      // The quarter of the planet's towns is asked by the enrichment (T668, ADR-0352), once a planet: no place asks it.
      expect(await k.enrich({ genre: 'quarter', target: `band:${band}`, key: `quarter:band:${band}`, distance: 0, want: 1, lack: 1 })).toBe(true);
      // The places around the landing are never a complex; farther, the first of land that is one.
      expect(await k.planAhead(x0 + 1, 1)).toBe('nuovo');
      expect(complexOf(k, `${x0 + 1},1`)).toBeUndefined();
      for (const [dx, dy] of [[3, 0], [3, 1], [0, 3], [4, 2], [-3, 0], [2, -3], [5, 5]]) {
        await k.planAhead(x0 + dx, dy);
        const s = complexOf(k, `${x0 + dx},${dy}`);
        if (!s) continue;
        expect(s.quarter).toBeDefined();
        if (seen.has(band)) expect(s.quarter).toBe(seen.get(band));
        seen.set(band, s.quarter!);
      }
      expect(seen.has(band), `un complesso sul pianeta ${band}`).toBe(true);
    }
    const mod = k.complexModule()!;
    const [a, b] = [mod.quarters.find((q) => q.name === seen.get(1))!, mod.quarters.find((q) => q.name === seen.get(2))!];
    expect(a.band).toBe(1);
    expect(b.band).toBe(2);
    expect(a.name).not.toBe(b.name);
    expect(land).not.toContain(a.name);
    // Once per planet: the Cartographer asked at most once a planet, and the module holds.
    expect(ai.asked.filter((t) => t === QUARTER_TASK).length).toBeLessThanOrEqual(2);
    expect(complexErrors(JSON.parse(k.files[`${mod.dir}manifest.json`]))).toEqual([]);
    // The globe paints the planned complexes as they are, nothing around the landing.
    const x0 = planetPlace(1, S);
    const planned = [...k.chunks.keys()].find((key) => key.startsWith(`${x0 + 3},`) && complexOf(k, key));
    if (planned) {
      const [cx, cy] = planned.split(',').map(Number);
      const town = k.planetComplexAt(1, (cx - x0) * S + 4, cy * S + 4)!;
      expect(town.storeys).toBeGreaterThanOrEqual(1);
      expect(town.color).toMatch(/^#[0-9a-f]{6}$/i);
    }
    expect(k.planetComplexAt(1, 5, 5)).toBeUndefined();
    expect(k.planetComplexAt(9, 500, 500)).toBeUndefined();
  }, 240_000);

  it('il globo dipinge dal seme, dove nessuno è passato, una parte dei luoghi; mai fuori da un mondo che costruisce complessi', async () => {
    const k = await bootComposing({ files: voidWorld(), store: memoryStore(), ai: new Villages(), chunks: new MemoryChunks() }, undefined, asVillage);
    let towns = 0, n = 0;
    for (let i = 0; i < 400; i++) {
      const x = 200 * S + i * 7 * S, y = (i % 13) * 11 * S;
      n++;
      const t = k.planetComplexAt(1, x, y);
      if (t) {
        towns++;
        expect(t).toEqual(k.planetComplexAt(1, x, y));
      }
    }
    // About a share chance × settled of the places.
    expect(towns / n).toBeGreaterThan(0.03);
    expect(towns / n).toBeLessThan(0.3);
    const cfg = JSON.parse(voidWorld()['universe.json']);
    const off = await Kernel.boot({ files: { ...voidWorld(), 'universe.json': JSON.stringify({ ...cfg, complexes: false }) }, store: memoryStore(), ai: new Villages(), chunks: new MemoryChunks() });
    for (let i = 0; i < 50; i++) expect(off.planetComplexAt(1, 200 * S + i * 7 * S, 0)).toBeUndefined();
    // Near, a complex as tall as it is; far, a step over the rock.
    expect(complexRise(16, 8)).toBe(8);
    expect(complexRise(COMPLEX_NEAR * 4, 8)).toBeGreaterThan(8);
  }, 120_000);

  it('una sala sulla stazione: un luogo tutto di pavimento è un complesso della stazione, mai un luogo col vuoto', async () => {
    Kernel.COMPLEX_CHANCE = 1;
    Kernel.COMPLEX_BLOCKS = 1;
    const k = await bootComposing({ files: voidWorld(), store: memoryStore(), ai: new Villages(), chunks: new MemoryChunks() }, undefined, asVillage);
    // The start's station is 40 tiles round the origin: the place (-2, 0) is all of its floor, (2, 0) reaches the void.
    expect(await k.planAhead(-2, 0)).toBe('nuovo');
    const s = complexOf(k, '-2,0')!;
    expect(s).toMatchObject({ complex: 'station' });
    expect(s.quarter).toBeUndefined();
    await k.planAhead(2, 0);
    expect(complexOf(k, '2,0')).toBeUndefined();
    // The start never.
    await k.planAhead(1, 0);
    expect(complexOf(k, '1,0')).toBeUndefined();
  }, 120_000);
});
