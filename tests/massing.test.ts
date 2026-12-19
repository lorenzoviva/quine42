// The massings as the Council writes them (T594, M4 of docs/design/strutture-modulari.md § 11; ADR-0301): the author's premises for every
// setting in the seed's modules and the massings' own, measured on the letters of a massing (storeys, footprint, buildings, side by side or
// apart, green) and kept on the seeds of proof; the choice of the typologies the kernel adds to the Architect's program; the proof with
// the wave of the set; the Architect at the Genesis of a world that builds complexes, with one return when its massing breaks a premise;
// the outdoor stairs of aurora and of the steampunk only where the massing puts them (the author's of 29/11). Offline.

import { describe, expect, it } from 'vitest';
import { bundledFiles } from '../src/kernel/bundle';
import { buildComplex, complexErrors, complexModelId, complexModules, moduleFiles, premisesErrors, runMassing, type ComplexModule } from '../src/kernel/complex';
import { apartBuildings, bayErrors, choiceXml, measureMassing, premisesBroken, premisesFor, proveMassing, stairFeetOf, turretErrors, withChoice } from '../src/kernel/massing';
import { declaredPremises, MASSING_TASK, readMassing, sampleMassing, writeMassing } from '../src/kernel/agents/architect';
import { Council } from '../src/kernel/agents/council';
import { CENSUS } from '../src/kernel/coefficients';
import { CARD_MAKERS } from '../src/kernel/cards';
import { Kernel } from '../src/kernel/kernel';
import { memoryStore } from '../src/kernel/repo';
import { MockAiModels } from '../src/kernel/ai/mock';
import type { TextCall } from '../src/kernel/ai/models';
import { WORLD_THEMES } from '../src/kernel/themes';
import { Validator } from '../src/kernel/validator';

const modules = complexModules(bundledFiles);
const mod = (setting: string): ComplexModule => modules.find((m) => m.setting === setting)!;
const filesOf = (m: ComplexModule) => moduleFiles(bundledFiles, m.dir);

describe('le premesse del seme', () => {
  it("ogni ambientazione ha le premesse dell'autore, e ogni massa del seme le tiene su sei semi", () => {
    expect(mod('aurora').premises).toEqual({ storeys: { max: 3 }, footprint: { max: 12 }, touching: { max: 0 }, green: { min: 0.5 }, storeyShares: { 1: 0.45, 2: 0.5, 3: 0.05 } });
    expect(mod('steampunk').premises?.storeys).toEqual({ min: 2, max: 4 });
    expect(mod('neapolis').premises).toEqual({ storeys: { max: 10 }, buildings: { min: 2 }, attic: 0.35 });
    for (const m of modules)
      for (const spec of m.massings) {
        const files = filesOf(m);
        const r = proveMassing(m, files, spec, files[m.dir + spec.program]);
        expect(r.errors, `${m.setting}/${spec.name}`).toEqual([]);
        expect(r.measures).toHaveLength(6);
      }
  });

  it('le masse di aurora sono case staccate, mai oltre tre piani, coi giardini; neapolis accosta i palazzi, la torre ha dieci piani (D4), i bassi sono edifici loro (D6)', () => {
    const measure = (setting: string, name: string, seed: number) => {
      const m = mod(setting), spec = m.massings.find((x) => x.name === name)!;
      const r = runMassing(m, spec, filesOf(m)[m.dir + spec.program], seed);
      return measureMassing(r.massing, r.buildings, seed);
    };
    for (const seed of [1, 2, 3]) {
      const a = measure('aurora', 'block', seed);
      expect(a.touching).toBe(0);
      expect(a.storeys.max).toBeLessThanOrEqual(3);
      expect(a.green).toBeGreaterThan(0.5);
      expect(measure('neapolis', 'block', seed).touching).toBeGreaterThan(0.5);
      expect(measure('neapolis', 'tower', seed)).toMatchObject({ buildings: 1, storeys: { min: 10, max: 10 } });
      expect(measure('steampunk', 'block', seed).storeys.min).toBeGreaterThanOrEqual(2);
    }
    // The bassi: on some seed a palazzo of one storey stands beside the taller ones, a building of its own.
    expect([1, 2, 3, 4, 5, 6].some((s) => measure('neapolis', 'block', s).storeys.min === 1)).toBe(true);
  });

  it('a neapolis il lotto di un luogo è un quartiere: almeno due edifici di altezze diverse, la villetta coi suoi annessi; la torre è una massa a sé (T615)', () => {
    const n = mod('neapolis');
    const measure = (name: string, seed: number) => {
      const spec = n.massings.find((x) => x.name === name)!;
      const r = runMassing(n, spec, filesOf(n)[n.dir + spec.program], seed);
      return measureMassing(r.massing, r.buildings, seed);
    };
    for (let seed = 1; seed <= 12; seed++) {
      const lot = measure('lot', seed);
      expect(lot.buildings, `lotto, seme ${seed}`).toBeGreaterThanOrEqual(2);
      const villa = measure('villa', seed);
      expect(villa.buildings, `villetta, seme ${seed}`).toBeGreaterThanOrEqual(2);
      expect(villa.storeys).toMatchObject({ min: 1, max: 2 });
      expect(villa.touching).toBe(0);
    }
    // The tower keeps only its own bound on the buildings, the others the module's too.
    const tower = n.massings.find((x) => x.name === 'tower')!;
    expect(tower.landmark).toBe(true);
    expect(premisesFor(n, tower).buildings).toEqual({ max: 1 });
    expect(premisesFor(n, n.massings.find((x) => x.name === 'lot')!).buildings).toEqual({ min: 2 });
    // A massing the Council writes is never a landmark: the module's bound holds, and a single house breaks it.
    expect(premisesFor(n, { premises: { buildings: { max: 1 } } }).buildings).toEqual({ min: 2, max: 1 });
    expect(premisesBroken([{ ...measure('tower', 1) }], premisesFor(n, {})).join()).toContain('edifici 1 al seme 1, la premessa almeno 2');
    expect(complexErrors({ massings: [{ ...tower, landmark: 'sì' }], typologies: n.typologies }).join()).toContain('landmark');
  });

  it('due case lontane con la stessa tipologia sono due edifici per le premesse', () => {
    const cols = (x0: number) => [{ x: x0, y: 1, top: 1 }, { x: x0 + 1, y: 1, top: 1 }];
    const b = { index: 0, typology: mod('aurora').typologies[0], columns: [...cols(1), ...cols(4)], storeys: 1, box: { x0: 1, y0: 1, x1: 5, y1: 1 } };
    expect(apartBuildings([b]).map((x) => x.columns.length)).toEqual([2, 2]);
  });

  it('una massa che rompe una premessa non entra, e il motivo lo dice', () => {
    const a = mod('aurora');
    const m = { seed: 1, buildings: 2, storeys: { min: 2, max: 4, mean: 3 }, footprint: { min: 4, max: 9, mean: 6 }, touching: 0.5, gap: 0, green: 0.2, density: 0.4 };
    const why = premisesBroken([m], premisesFor(a, {}));
    expect(why.some((w) => w.includes('piani di un edificio') && w.includes('al più 3'))).toBe(true);
    expect(why.some((w) => w.includes('accostati'))).toBe(true);
    expect(why.some((w) => w.includes('verde'))).toBe(true);
    // Its own premises only tighten the module's: never past them.
    expect(premisesFor(a, { premises: { storeys: { max: 6 }, touching: { max: 0.5 } } })).toMatchObject({ storeys: { max: 3 }, touching: { max: 0 } });
  });

  it('le premesse hanno la loro forma: il validatore rifiuta chiavi ignote, limiti fuori misura, min oltre max', () => {
    expect(premisesErrors({ storeys: { max: 3 } })).toEqual([]);
    expect(premisesErrors({ colour: { max: 1 } }).join()).toContain('non è una premessa');
    expect(premisesErrors({ touching: { min: 2 } }).join()).toContain('da 0 a 1');
    expect(premisesErrors({ storeys: { min: 4, max: 2 } }).join()).toContain('min oltre max');
    expect(complexErrors({ premises: { storeys: { max: 3 } } }).join()).toContain('accanto a massings');
    const man = JSON.parse(bundledFiles['modules/bricks.aurora/manifest.json']);
    expect(new Validator({ check: () => undefined } as never).validateFile('modules/bricks.aurora/manifest.json', JSON.stringify({ ...man, premises: { storeys: { max: 'tre' } } })).join()).toContain('premises.storeys.max');
  });
});

describe('la scelta delle tipologie', () => {
  it('il kernel aggiunge la scelta al programma dell’Architetto: i simboli nei valori, i pesi; un programma che sceglie da sé resta com’è', () => {
    const a = mod('aurora');
    const xml = withChoice(sampleMassing(), a.typologies, { [a.typologies[0].id]: 1, [a.typologies[2].id]: 0.5 });
    expect(xml).toMatch(/values="ASUOGHBFqQjJbwW#100#108"/);
    expect(xml).toContain('<rule in="[b]" out="#108" p="0.5"/>');
    expect(xml.trimEnd().endsWith('</sequence>')).toBe(true);
    expect(withChoice(xml, a.typologies, {})).toBe(xml);
    expect(() => withChoice('<markov><one in="U" out="G"/></markov>', a.typologies, { x: 1 })).toThrow(/sequence/);
    expect(() => withChoice(sampleMassing(), a.typologies, {})).toThrow(/peso/);
    // The seed's choice is the same node (tools/bricks writes it with the kernel's `choiceXml`).
    expect(choiceXml({ typologies: [{ id: 'x', weight: 1 }] }, ['a']).symbols).toBe('#100');
  });
});

describe("l'Architetto", () => {
  it('la massa del campione regge le premesse e il set di ogni ambientazione, con l’onda e il cammino', () => {
    for (const m of modules) {
      const r = readMassing({ name: 'lot', concept: 'case sparse', layers: 4, program: sampleMassing(), weights: m.typologies.map((t) => ({ typology: t.id, weight: 0.5 })), premises: { storeysMax: 2 } }, m, new Set(m.massings.map((x) => x.name)));
      if ('error' in r) throw new Error(r.error);
      // A name taken gets another; the module's premises go with it.
      expect(r.spec.name).toBe('lot-2');
      expect(r.spec.premises?.storeys?.max).toBe(2);
      const p = proveMassing(m, filesOf(m), r.spec, r.xml, { weave: true });
      expect(p.errors, m.setting).toEqual([]);
    }
  }, 120_000);

  it('le premesse dette in piano diventano limiti; una forma sbagliata torna col motivo', () => {
    expect(declaredPremises({ storeysMax: 3, touchingMax: 0, greenMin: 0.4, nonsense: 1 })).toEqual({ storeys: { max: 3 }, touching: { max: 0 }, green: { min: 0.4 } });
    const a = mod('aurora');
    expect(readMassing({ name: 'x', concept: 'c', layers: 4, program: sampleMassing(), weights: [] }, a, new Set())).toEqual({ error: 'nessuna tipologia ha un peso' });
    expect('error' in readMassing({ name: '', concept: 'c', layers: 4, program: 'x', weights: [] }, a, new Set())).toBe(true);
  });

  it('una massa che rompe le premesse torna una volta col motivo; la seconda che regge entra', async () => {
    // The bound alone (T689: with the shares of the storeys the kernel lowers a building of four, and the massing keeps the bound).
    const { storeyShares: _shares, ...bounds } = mod('aurora').premises!;
    const a: ComplexModule = { ...mod('aurora'), premises: bounds };
    // Four storeys: aurora never more than three.
    const tall = sampleMassing()
      .replace(/<rule in="A A A A ([bwW])" out="b A A A [bwW]"\/>/g, (_m, c) => `<rule in="A A A A A ${c}" out="b A A A A ${c}"/>`)
      .replace('<rule in="A A b" out="F B H"/>', '<rule in="A A A A b" out="F B B B H"/>')
      .replace('<rule in="A A w" out="F j q"/>', '<rule in="A A A A w" out="F j k k q"/>')
      .replace('<rule in="A A W" out="F J Q"/>', '<rule in="A A A A W" out="F J K K Q"/>');
    expect(tall).toContain('A A A A A b');
    const prompts: string[] = [];
    class Twice extends MockAiModels {
      async text(call: TextCall): Promise<string> {
        if (call.task !== MASSING_TASK) return super.text(call);
        prompts.push(call.prompt);
        const ids = a.typologies.map((t) => ({ typology: t.id, weight: 0.5 }));
        return JSON.stringify(prompts.length === 1 ? { name: 'alte', concept: 'case alte', layers: 5, program: tall, weights: ids } : { name: 'basse', concept: 'case basse', layers: 4, program: sampleMassing(), weights: ids });
      }
    }
    const c = new Council(new Twice(), () => ({ files: bundledFiles, palette: {}, catalog: [] }));
    const r = await writeMassing(c, { mod: a, files: filesOf(a), world: 'un borgo di colline' });
    expect(r?.calls).toBe(2);
    expect(prompts[1]).toContain('does not hold');
    expect(prompts[1]).toContain('piani di un edificio 4');
    expect(r!.spec.premises?.storeys?.max).toBe(3);
  }, 120_000);

  it('alla Genesi di un mondo che costruisce complessi, l’Architetto scrive la massa del suo universo accanto a quelle del seme', async () => {
    const k = await Kernel.boot({ files: bundledFiles, store: memoryStore(), ai: new MockAiModels() });
    expect(await k.runGenesis(WORLD_THEMES.find((t) => t.id === 'medievale')!.text)).toBe(true);
    expect(k.config.complexes).toBe(true);
    const m = k.complexModule()!;
    const written = m.massings.find((x) => x.name === 'case-sparse')!;
    expect(written).toMatchObject({ ground: 'lot', program: 'massings/case-sparse.xml', premises: { storeys: { max: 2 }, touching: { max: 0 }, green: { min: 0.5 } } });
    expect(m.massings.length).toBe(mod('aurora').massings.length + 1);
    const xml = k.files[`${m.dir}massings/case-sparse.xml`];
    expect(xml).toContain('the choice, once per building');
    // It is a complex of the world: its form is known, and it weaves.
    expect(k.forms.info(complexModelId(m.setting, 'case-sparse'))).toBeTruthy();
    const r = buildComplex(m, moduleFiles(k.files, m.dir), 'case-sparse', 7, { bare: true });
    expect(r.info.buildings.length).toBeGreaterThan(0);
    // In the commit of the Genesis, not a working file only.
    expect(k.repo.head().files[`${m.dir}massings/case-sparse.xml`]).toBe(xml);
    // Its underground too (T614, ADR-0317): the Architect's, within aurora's premises (the cellars only), in the same commit, and it weaves.
    expect(written.under).toBe('massings/under-case-sparse.xml');
    const under = k.repo.head().files[`${m.dir}massings/under-case-sparse.xml`];
    expect(under).toContain('written by the Architect at the Genesis (T614)');
    expect(under).not.toContain('<one in="*ll wEE"');
    const seeds = [1, 2, 3].map((s) => buildComplex(m, moduleFiles(k.files, m.dir), 'case-sparse', s, { net: { sewer: [0, 2] } }).info);
    expect(seeds.every((i) => !i.underProblem)).toBe(true);
    expect(seeds.some((i) => (i.under?.bays.C ?? 0) > 0)).toBe(true);
  }, 180_000);

  it('il compito è nel censimento e nelle carte della Genesi', () => {
    expect(CENSUS.find((c) => c.compito === MASSING_TASK)).toMatchObject({ agente: 'sculptor', modo: 'non regolabile' });
    expect(CARD_MAKERS['genesis.cast']).toContain(MASSING_TASK);
    expect(CENSUS.find((c) => c.compito === 'genesis.under')).toMatchObject({ agente: 'sculptor', modo: 'non regolabile' });
    expect(CARD_MAKERS['genesis.cast']).toContain('genesis.under');
  });
});

describe('le scale esterne', () => {
  it('in aurora e nello steampunk solo dove la massa le posa; neapolis come in T543', () => {
    const stair = (setting: string) => JSON.parse(bundledFiles[`modules/bricks.${setting}/manifest.json`]).bricks.bricks.find((b: { family: string }) => b.family === 'xstair');
    expect(stair('aurora').roles).toMatchObject({ '0,0,0': 'x', '0,1,0': 'u' });
    expect(stair('steampunk').roles).toMatchObject({ '0,0,0': 'x', '0,1,0': 'u' });
    expect(stair('steampunk').tags).toContain('fire-escape');
    expect(stair('neapolis').roles).toMatchObject({ '0,0,0': 'YRx', '0,1,0': 'YRu' });
    // The steampunk's massing of a block puts a fire escape now and then; aurora's lot none, its block two at most.
    const feet = (setting: string, name: string, seed: number) => {
      const m = mod(setting), spec = m.massings.find((x) => x.name === name)!;
      const r = runMassing(m, spec, filesOf(m)[m.dir + spec.program], seed);
      let n = 0;
      for (let y = 0; y < r.massing.Y; y++) for (let x = 0; x < r.massing.X; x++) if (r.massing.letter(x, y, 0) === 'x') n++;
      return n;
    };
    const seeds = [1, 2, 3, 4, 5, 6, 7, 8];
    expect(seeds.reduce((n, s) => n + feet('steampunk', 'block', s), 0)).toBeGreaterThan(0);
    expect(seeds.every((s) => feet('aurora', 'lot', s) === 0)).toBe(true);
    expect(seeds.every((s) => feet('aurora', 'block', s) <= 2)).toBe(true);
  });
});

describe('il torrino si apre dal pianerottolo (T596)', () => {
  const grid = (rows: string[]) => ({ X: rows[0].length, Y: rows.length, Z: 1, letter: (x: number, y: number) => rows[y]?.[x] ?? 'A' });
  it('vuole una terrazza R oltre T, sulla linea del nucleo; le terrazze solo di lato non bastano, e il motivo dice dove', () => {
    expect(turretErrors(grid(['RTV', 'RRR']))).toEqual([]);
    expect(turretErrors(grid(['VTR']))).toEqual([]);
    const side = turretErrors(grid(['TV', 'RR']));
    expect(side).toHaveLength(1);
    expect(side[0]).toContain('verso -1,0');
    expect(turretErrors(grid(['TR']))[0]).toContain('non ha la sua rampa');
  });
});

describe('le regole dei tasselli sulle lettere, prima dell’onda (T634)', () => {
  /** A massing of layers (z = 0 first), each rows of letters; the buildings a row of digits a column ('.' none). */
  const grid = (layers: string[][], owners?: string[]) => ({
    X: layers[0][0].length,
    Y: layers[0].length,
    Z: layers.length,
    letter: (x: number, y: number, z: number) => (x < 0 || y < 0 || x >= layers[0][0].length || y >= layers[0].length ? (z === 0 ? 'S' : 'A') : layers[z]?.[y]?.[x] ?? 'A'),
    building: (x: number, y: number) => {
      const c = owners?.[y]?.[x];
      return c === undefined ? 0 : c === '.' ? -1 : Number(c);
    },
  });
  it('il pianerottolo si apre solo dal lato opposto alla rampa: una stanza dello stesso edificio, mai l’aria né un altro edificio', () => {
    // A house of two storeys, the core along x: the landing's door at -x onto the rooms.
    const house = [['HHqQ'], ['BBkK'], ['FFjJ']];
    expect(bayErrors(grid(house))).toEqual([]);
    // The core turned: the landing at the end of the house, its door onto the air from the first storey.
    const out = bayErrors(grid([['HHQq'], ['BBKk'], ['FFJj']]));
    expect(out).toHaveLength(2);
    expect(out[0]).toMatch(/il pianerottolo `k` in 3,0,1 ha la porta solo sul lato opposto alla rampa `K`, verso 4,0: lì c'è `A`/);
    expect(out[1]).toMatch(/il pianerottolo `j` in 3,0,2/);
    // On the ground the street beyond the landing (out of the grid) is a door to it.
    expect(bayErrors(grid([['HQq']]))).toEqual([]);
    // Another building beyond the landing: a wall between them, never a door.
    expect(bayErrors(grid([['HqQ']], ['100']))[0]).toMatch(/il pianerottolo `q` in 1,0,0 .*verso 0,0: lì c'è un altro edificio/);
    // Without its flights, or a flight without its landing.
    expect(bayErrors(grid([['HqH']]))[0]).toMatch(/il pianerottolo `q` in 1,0,0 non ha la sua rampa/);
    expect(bayErrors(grid([['HQH']]))[0]).toMatch(/la rampa `Q` in 1,0,0 non ha il suo pianerottolo/);
  });
  it('l’aria oltre il pianerottolo va dove una scala esterna del set può stare sotto: neapolis sul cortile, aurora e lo steampunk solo dove la massa la mette', () => {
    expect([...stairFeetOf(mod('neapolis').spec)].sort().join('')).toBe('RYux');
    expect([...stairFeetOf(mod('aurora').spec)].sort().join('')).toBe('ux');
    expect([...stairFeetOf(mod('steampunk').spec)].sort().join('')).toBe('ux');
    // A room whose only way in is the landing's door (the air beyond it over a yard).
    const yard = grid([['YHqQ'], ['ABkK']]);
    expect(bayErrors(yard, { feet: stairFeetOf(mod('steampunk').spec) })).toEqual([]);
    expect(bayErrors(grid([['YHQq'], ['ABKk']]), { feet: stairFeetOf(mod('steampunk').spec) }).join(' ')).toMatch(/la stanza `B` in 1,0,1 non ha da dove entrare/);
    const onYard = grid([['HHQqY'], ['BBKkA']]);
    expect(bayErrors(onYard, { feet: stairFeetOf(mod('neapolis').spec) })).toEqual([]);
    expect(bayErrors(onYard, { feet: stairFeetOf(mod('steampunk').spec) })[0]).toMatch(/verso 4,0: lì c'è `A`/);
  });
  it('ogni stanza ha da dove entrare: la stanza d’angolo chiusa fra il nucleo, l’aria e un altro edificio no', () => {
    // The corner room of the court of neapolis, on the first storey: the flights at -x, the air at +x and -y, the neighbour at +y.
    const corner = grid([['HqQH', 'SSSH'], ['BkKB', 'AAAB'], ['FjJF', 'AAAF']], ['0000', '...1']);
    expect(bayErrors(corner).slice(0, 1)).toEqual(["la stanza `B` in 3,0,1 non ha da dove entrare: attorno solo aria, rampe del nucleo o un altro edificio (fra due edifici c'è sempre muro); accanto ci vuole una stanza dello stesso edificio, il pianerottolo con la porta verso di lei, una terrazza"]);
    // On the ground the same room opens on the street of the ring (out of the grid, y = -1).
    expect(bayErrors(grid([['HqQH', 'SSSH']], ['0000', '...1']))).toEqual([]);
    // A terrace of its building beside it is a way in.
    expect(bayErrors(grid([['HqQH'], ['BkKB'], ['FjJF']]))[0]).toMatch(/la stanza `B` in 3,0,1 non ha da dove entrare/);
    expect(bayErrors(grid([['HqQHH'], ['BkKBR'], ['FjJFA']]))).toEqual([]);
  });
  it('un solaio sopra ogni stanza, portico e cima del nucleo; il nucleo sale coi suoi segmenti', () => {
    expect(bayErrors(grid([['HH'], ['BA']]))[0]).toMatch(/sopra `H` in 1,0,0 c'è `A`: .*mai l'aria/);
    expect(bayErrors(grid([['HH'], ['BF']]))).toEqual([]);
    expect(bayErrors(grid([['HqQ'], ['BAK'], ['FFF']])).join(' ')).toMatch(/sopra `q` in 1,0,0 c'è `A`: il nucleo sale coi suoi segmenti/);
    // The top layer has nothing over it in the wave: the roofs are the kernel's.
    expect(bayErrors(grid([['HqQ'], ['BjJ']]))).toEqual([]);
  });
  it('mai una massa che si tesse: le masse del seme dove le regole dicono qualcosa non si tessono a quel seme', () => {
    for (const m of modules) {
      const files = filesOf(m);
      const feet = stairFeetOf(m.spec);
      for (const spec of m.massings)
        for (const seed of [1, 2, 3, 4, 5, 6, 7, 8]) {
          const said = bayErrors(runMassing(m, spec, files[m.dir + spec.program], seed).massing, { feet });
          if (said.length) expect(() => buildComplex(m, files, spec.name, seed, { bare: true, retries: 0 }), `${m.setting}/${spec.name} ${seed}: ${said[0]}`).toThrow(/le condizioni iniziali sono contraddittorie/);
        }
    }
    expect(bayErrors(runMassing(mod('aurora'), mod('aurora').massings[0], filesOf(mod('aurora'))[mod('aurora').dir + mod('aurora').massings[0].program], 1).massing)).toEqual([]);
  }, 120_000);
});
