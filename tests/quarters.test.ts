// The quarters, the growth at world-on and the props from the tags (T595, M5 of docs/design/strutture-modulari.md § 11; ADR-0302): the
// concentrations of the regions as data of the module (`quarters`), the typologies a quarter draws for every building (never the same
// building side by side), the Cartographer's choice for a region and what the Council writes when a region asks it (a typology, a massing),
// within the ceiling of the hour; the props of the set's bricks replaced by the models of the library, a variant by place. Offline.

import { describe, expect, it } from 'vitest';
import { bundledFiles } from '../src/kernel/bundle';
import { apartColumns, buildComplex, complexErrors, complexModelId, complexModules, complexSet, massingFor, moduleFiles, quartersErrors, runMassing, wearableTypologies, type ComplexModule, type QuarterSpec } from '../src/kernel/complex';
import { faceKeeps, PROP_CLASS, propFit, propFloor, propModelId, variantsOf, wantedProps, type PropPiece } from '../src/kernel/complexprops';
import { BAY, BODY_H, brickSetErrors, sideFace, type BrickProp } from '../src/kernel/bricks';
import { walkBrick } from '../src/kernel/brickproof';
import { Forms, InlineRunner, formKey } from '../src/kernel/forms';

const files = bundledFiles;
const modules = complexModules(files);
const mod = (setting: string): ComplexModule => modules.find((m) => m.setting === setting)!;
const quarter = (setting: string, name: string): QuarterSpec => mod(setting).quarters.find((q) => q.name === name)!;
const xmlOf = (m: ComplexModule, name: string) => files[m.dir + m.massings.find((x) => x.name === name)!.program];

describe('i quartieri come dato del modulo (T595)', () => {
  it('ogni modulo del seme ha i suoi quartieri, validi', () => {
    for (const m of modules) {
      expect(m.quarters.length, m.setting).toBeGreaterThanOrEqual(2);
      const man = JSON.parse(files[`${m.dir}manifest.json`]);
      expect(complexErrors(man), m.setting).toEqual([]);
    }
  });

  it('i quartieri invalidi tornano col motivo', () => {
    const m = mod('neapolis');
    const ms = m.massings.map((x) => x.name), ts = m.typologies.map((t) => t.id);
    expect(quartersErrors([{ name: 'Centro!', concept: 'x', massings: { lot: 1 }, typologies: { stecca: 1 } }], ms, ts).join()).toMatch(/nome semplice/);
    expect(quartersErrors([{ name: 'a', concept: 'x', massings: { castello: 1 }, typologies: { stecca: 1 } }], ms, ts).join()).toMatch(/massings che il modulo non ha: castello/);
    expect(quartersErrors([{ name: 'a', concept: 'x', massings: { lot: 1 }, typologies: { stecca: 2 } }], ms, ts).join()).toMatch(/ogni peso da 0 a 1/);
    expect(quartersErrors([{ name: 'a', concept: 'x', massings: { lot: 0 }, typologies: { stecca: 1 } }], ms, ts).join()).toMatch(/almeno uno con un peso/);
    expect(quartersErrors([{ name: 'a', concept: '', massings: { lot: 1 }, typologies: { stecca: 1 } }], ms, ts).join()).toMatch(/concept/);
    const two = { name: 'a', concept: 'x', massings: { lot: 1 }, typologies: { stecca: 1 } };
    expect(quartersErrors([two, two], ms, ts).join()).toMatch(/nome ripetuto/);
    expect(quartersErrors([two], ms, ts)).toEqual([]);
    // A typology names only massings of its module.
    const man = JSON.parse(files[`${m.dir}manifest.json`]);
    expect(complexErrors({ ...man, typologies: [{ ...man.typologies[0], massings: ['castello'] }, ...man.typologies.slice(1)] }).join()).toMatch(/massings che il modulo non ha/);
  });

  it('il modello di un complesso dice il quartiere dopo un punto', () => {
    expect(complexModelId('neapolis', 'lot')).toBe('complex-neapolis-lot');
    expect(complexModelId('neapolis', 'lot', 'centro')).toBe('complex-neapolis-lot.centro');
  });

  it('la massa di un luogo per il quartiere: i suoi pesi, anche nessuna su un terreno', () => {
    const m = mod('neapolis');
    const towers = new Set<string>();
    for (let pick = 0; pick < 1_000_000; pick += 9973) towers.add(massingFor(m, 'lot', pick, quarter('neapolis', 'periferia'))!.name);
    expect([...towers].sort()).toEqual(['lot', 'tower', 'villa']);
    for (let pick = 0; pick < 1_000_000; pick += 9973) expect(massingFor(m, 'lot', pick, quarter('neapolis', 'centro'))!.name).toBe('lot');
    expect(massingFor(m, 'block', 5, { massings: { lot: 1 } })).toBeUndefined();
  });
});

describe('le tipologie di un quartiere (T595, D10 A)', () => {
  it('ogni edificio come si vede tira la sua, coi pesi del quartiere, mai uguale a quella di un vicino', () => {
    const m = mod('neapolis');
    const xml = xmlOf(m, 'lot');
    const q = quarter('neapolis', 'periferia');
    const counts = new Map<string, number>();
    let pairs = 0;
    for (let seed = 1; seed <= 12; seed++) {
      const { massing, buildings } = runMassing(m, m.massings.find((x) => x.name === 'lot')!, xml, seed, 10_000, q);
      for (const b of buildings) {
        counts.set(b.typology.id, (counts.get(b.typology.id) ?? 0) + 1);
        // Every building is one piece (two houses apart are two buildings).
        expect(apartColumns(b.columns)).toHaveLength(1);
      }
      // Side by side, never the same typology (the quarter has more than one for every class).
      for (let y = 0; y < massing.Y; y++)
        for (let x = 0; x < massing.X; x++) {
          const a = massing.building(x, y);
          if (a < 0) continue;
          for (const [dx, dy] of [[1, 0], [0, 1]]) {
            const b = massing.building(x + dx, y + dy);
            if (b < 0 || b === a) continue;
            pairs++;
            expect(buildings[a].typology.id, `seme ${seed} ${x},${y}`).not.toBe(buildings[b].typology.id);
          }
        }
    }
    expect(pairs).toBeGreaterThan(10);
    // Only what the quarter weighs and the massing dresses: the popular houses first, never the tufo of the centre.
    const ids = [...counts.keys()];
    expect(ids.every((id) => (q.typologies[id] ?? 0) > 0), ids.join()).toBe(true);
    expect(counts.get('popolare')!).toBeGreaterThan(counts.get('palazzina-gialla') ?? 0);
  });

  it('senza quartiere la massa tira come prima', () => {
    const m = mod('neapolis');
    const spec = m.massings.find((x) => x.name === 'lot')!;
    const a = runMassing(m, spec, xmlOf(m, 'lot'), 3);
    const b = runMassing(m, spec, xmlOf(m, 'lot'), 3);
    expect(a.buildings.map((x) => x.typology.id)).toEqual(b.buildings.map((x) => x.typology.id));
  });

  it('una tipologia che dice la sua massa si veste lì, solo dove il quartiere la pesa', () => {
    const m = mod('aurora');
    const spec = m.massings.find((x) => x.name === 'lot')!;
    const xml = xmlOf(m, 'lot');
    const extra = { ...m.typologies[0], id: 'casa-nuova', massings: ['lot'] };
    const grown: ComplexModule = { ...m, typologies: [...m.typologies, extra] };
    const can = wearableTypologies(grown, spec, xml);
    expect(can(0).map((k) => grown.typologies[k].id)).toContain('casa-nuova');
    // A quarter of before, which does not weigh it, draws as before.
    const q = quarter('aurora', 'borgo');
    const before = runMassing(m, spec, xml, 4, 10_000, q).buildings.map((b) => b.typology.id);
    expect(runMassing(grown, spec, xml, 4, 10_000, q).buildings.map((b) => b.typology.id)).toEqual(before);
    const only = runMassing(grown, spec, xml, 4, 10_000, { typologies: { 'casa-nuova': 1 } }).buildings.map((b) => b.typology.id);
    expect(new Set(only)).toEqual(new Set(['casa-nuova']));
  });

  it('il complesso di un quartiere regge il cammino e dice il suo quartiere', { timeout: 60_000 }, () => {
    const m = mod('steampunk');
    const r = buildComplex(m, moduleFiles(files, m.dir), 'lot', 7, { quarter: 'viali' });
    expect(r.info.quarter).toBe('viali');
    expect(r.info.proof.groundOut).toEqual([]);
    for (const b of r.info.buildings) expect((quarter('steampunk', 'viali').typologies[b.typology] ?? 0) > 0).toBe(true);
  });
});

// ---------------------------------------------------------------- the props from the tags


/** A piece of the library made by hand: a box of `X × Y × Z` voxels of a colour, with a band of a second one on top. */
function piece(model: string, X: number, Y: number, Z: number, colour = '#7a5a3a', top = '#c04030'): PropPiece {
  const cells = new Uint8Array(X * Y * Z);
  for (let z = 0; z < Z; z++) for (let y = 0; y < Y; y++) for (let x = 0; x < X; x++) cells[x + y * X + z * X * Y] = z >= Z - 2 ? 2 : (x === 0 || y === 0 || x === X - 1 || y === Y - 1) ? 1 : z === 0 ? 1 : 0;
  return { id: model, model, X, Y, Z, cells, alphabet: ['.', 'a', 'b'], palette: { a: { name: 'legno', color: colour }, b: { name: 'tetto', color: top } } };
}

describe('i props dai tag (T595)', () => {
  it('ogni set chiede i modelli dei suoi props e delle loro varianti per posto, mai il lucernario', () => {
    const kinds = wantedProps(mod('neapolis').spec.bricks);
    expect(kinds).toEqual(expect.arrayContaining(['tree', 'bush', 'laundry', 'washhouse', 'well', 'fountain', 'bench', 'lamp']));
    expect(kinds).not.toContain('skylight');
    for (const k of kinds) expect(PROP_CLASS[k], k).toBeDefined();
    // The author's «transenna»: on a terrace the laundry hung out, a wash-house under its canopy, on a tall building the antenna (T645).
    expect(variantsOf('laundry', 'roof')).toEqual(['laundry', 'washhouse', 'antenna']);
    expect(variantsOf('tree', 'yard')).toEqual(['tree']);
    expect(variantsOf('skylight', 'roof')).toEqual([]);
    expect(propModelId('neapolis', 'washhouse')).toBe('prop-neapolis-washhouse');
  });

  it('un modello della libreria entra nel vano fuori dalla fascia dei lati, il cammino del tassello passa ancora', () => {
    const m = mod('neapolis');
    const set = complexSet(m, moduleFiles(files, m.dir));
    const roof = set.bricks.find((b) => b.name === 'tetto-laundry')!;
    const fit = propFit(set, roof, 0, piece('prop-neapolis-washhouse', 40, 40, 40))!;
    expect(fit).toBeDefined();
    const [x0, y0, z0, x1, y1] = fit.box;
    expect(Math.min(x0, y0)).toBeGreaterThanOrEqual(3);
    expect(Math.max(x1, y1)).toBeLessThanOrEqual(28);
    // On the terrace's floor, where the poles stood.
    expect(z0).toBe(2);
    expect(fit.colours.sort()).toEqual(['7a5a3a', 'c04030']);
    // What it holds at a man's height stays off the aprons before the middle of the open sides (a neighbour's door opens there).
    const floor = propFloor([0, 1, 2, 3].map((d) => sideFace(roof.voxels, d, roof.indoor)));
    expect(floor[16 + 1 * BAY]).toBe(0);
    for (let i = 0; i < fit.paint.length; i++) {
      if (!fit.paint[i]) continue;
      const x = i % BAY, y = Math.floor(i / BAY) % BAY, z = Math.floor(i / (BAY * BAY));
      if (z - z0 < BODY_H + 2) expect(floor[x + y * BAY], `${x},${y},${z}`).toBe(1);
    }
    // The faces it keeps: a passage as wide or wider, the same kind.
    const at = { k: 'P', h: 0, io: 'o', u0: 3, u1: 31 } as const;
    expect(faceKeeps(at, { ...at, u0: 0 })).toBe(true);
    expect(faceKeeps(at, { ...at, u0: 5 })).toBe(false);
    expect(faceKeeps(at, { k: 'W' })).toBe(false);
    // Every tree of a yard takes the library's tree.
    const yard = set.bricks.find((b) => b.name === 'cortile-tree')!;
    expect(propFit(set, yard, 0, piece('prop-neapolis-tree', 30, 30, 50, '#5a3a22', '#3f7a3a'))).toBeDefined();
    expect(walkBrick(set, yard)).toEqual([]);
    expect(sideFace(yard.voxels, 0, yard.indoor).k).toBe('P');
  });

  it('le forme portano al complesso i modelli dei props che la libreria ha, e il quartiere; la chiave cambia con loro', () => {
    const id = complexModelId('aurora', 'lot');
    const forms = new Forms(new InlineRunner());
    forms.load(files);
    const before = forms.request(id, 2)!;
    const print = forms.hashOf(id);
    // Without a model of its own a tree and a bush wear the library's of their class (T645); the other props none.
    expect(Object.keys(before.complex!.props ?? {}).sort()).toEqual(['bush', 'tree']);
    expect(before.complex!.props!.tree!.model).toBe('tree');
    expect(forms.info(complexModelId('aurora', 'lot', 'borgo'))).toMatchObject({ class: 'structure' });
    expect(forms.request(complexModelId('aurora', 'lot', 'borgo'), 2)!.complex!.quarter).toBe('borgo');
    expect(formKey(forms.request(complexModelId('aurora', 'lot', 'borgo'), 2)!)).not.toBe(formKey(before));
    expect(forms.complexOf(complexModelId('aurora', 'block', 'contrada'))).toMatchObject({ quarter: 'contrada', setting: 'aurora' });
    // The Artist's tree comes into the library as the prop's model: the complex carries it, and is another form.
    const index = JSON.parse(files['models/index.json']);
    const grown: FileMap = { ...files, 'models/prop-aurora-tree.xml': files['models/quercia.xml'], 'models/index.json': JSON.stringify({ ...index, 'prop-aurora-tree': { ...index.quercia, name: 'albero dei cortili', score: 7 } }) };
    forms.load(grown);
    const after = forms.request(id, 2)!;
    expect(Object.keys(after.complex!.props ?? {}).sort()).toEqual(['bush', 'tree']);
    expect(after.complex!.props!.tree!.model).toBe('prop-aurora-tree');
    expect(formKey(after)).not.toBe(formKey(before));
    expect(forms.hashOf(id)).not.toBe(print);
  });

  it('il complesso coi props della libreria: le varianti per vano, la distinta coi modelli, il seme collaudato', { timeout: 240_000 }, () => {
    const m = mod('neapolis');
    const mf = moduleFiles(files, m.dir);
    const pieces: Partial<Record<BrickProp, PropPiece>> = {
      tree: piece('prop-neapolis-tree', 30, 30, 48, '#5a3a22', '#3f7a3a'),
      laundry: piece('prop-neapolis-laundry', 24, 4, 26, '#6b4a2e', '#f4f1e8'),
      washhouse: piece('prop-neapolis-washhouse', 36, 28, 30, '#b8ad98', '#8a5a32'),
      well: piece('prop-neapolis-well', 16, 16, 20, '#b8ad98', '#8a5a32'),
      bench: piece('prop-neapolis-bench', 14, 6, 6, '#8a5a32', '#6a4a2a'),
    };
    const bare = buildComplex(m, mf, 'block', 3);
    const r = buildComplex(m, mf, 'block', 3, { props: pieces });
    expect(r.info.props!.dressed).toBeGreaterThan(5);
    expect(r.info.proof.groundOut).toEqual([]);
    const worn = r.info.record.bays.flatMap((b) => (b.props ?? []).filter((p) => p.model));
    expect(worn.length).toBe(r.info.props!.dressed);
    // On the terraces both: the laundry hung out and the wash-house (a variant by bay, from the seed).
    const onRoofs = r.info.record.bays.filter((b) => b.tags.includes('roof')).flatMap((b) => (b.props ?? []).filter((p) => p.model).map((p) => p.kind));
    if (onRoofs.length >= 4) expect(new Set(onRoofs).size).toBeGreaterThan(1);
    // The voxels differ where the props are; the rest is the same complex.
    expect(r.info.seed).toBe(bare.info.seed);
    let diff = 0;
    for (let i = 0; i < r.grid.cells.length; i++) if ((r.grid.cells[i] === 0) !== (bare.grid.cells[i] === 0)) diff++;
    expect(diff).toBeGreaterThan(100);
    expect(diff).toBeLessThan(r.grid.cells.length / 20);
    // The same pieces, the same complex (pure).
    const again = buildComplex(m, mf, 'block', 3, { props: pieces });
    expect(Buffer.from(again.grid.cells).equals(Buffer.from(r.grid.cells))).toBe(true);
  });
});

// ---------------------------------------------------------------- in the world: the region's quarter, and what it asks to grow

import { afterEach } from 'vitest';
import { Kernel } from '../src/kernel/kernel';
import { memoryStore } from '../src/kernel/repo';
import { MemoryChunks } from '../src/kernel/chunks';
import { MockAiModels } from '../src/kernel/ai/mock';
import type { TextCall } from '../src/kernel/ai/models';
import { readAtlas } from '../src/kernel/atlas';
import { BRICK_TASK, MASSING_WRITE_TASK, QUARTER_TASK, TYPOLOGY_FORMS_TASK, TYPOLOGY_PALETTE_TASK } from '../src/kernel/agents/quarters';
import type { FileMap } from '../src/kernel/types';

/**
 * A Cartographer that answers the quarter of a region as `quarter` says (else the local rule). The places are composed by the kernel (T668,
 * ADR-0352): those of the region of villages are villages, and the quarter is asked by the enrichment (`askQuarter`), not by its first place.
 */
class Quarters extends MockAiModels {
  readonly asked: string[] = [];
  constructor(_at: Set<string>, private quarter?: (d: Record<string, unknown>) => unknown) {
    super();
    this.corruptRate = 0;
  }
  async text(call: TextCall): Promise<string> {
    this.asked.push(call.task);
    if (call.task === QUARTER_TASK && this.quarter) return JSON.stringify(this.quarter(call.data as Record<string, unknown>));
    return super.text(call);
  }
}

/** The enrichment asks the quarter of a region (T668): the writer of the genre `quarter`, as the director calls it. */
const askQuarter = (k: Kernel, region: string) => k.enrich({ genre: 'quarter', target: region, key: `quarter:${region}`, distance: 0, want: 1, lack: 1 });

/** The seed's universe building complexes, with a region of villages of radius 1 around 20,24 (on land, far from the start). */
const world = (ai: Record<string, unknown> = {}): FileMap => {
  const cfg = JSON.parse(bundledFiles['universe.json']);
  const atlas = JSON.parse(bundledFiles['world/atlas.json']);
  atlas.regions.push({ id: 'borghi', name: 'I Borghi', description: 'case e botteghe attorno alle piazze', environment: 'village', center: [20, 24], radius: 1 });
  return { ...bundledFiles, 'world/atlas.json': JSON.stringify(atlas, null, 2) + '\n', 'universe.json': JSON.stringify({ ...cfg, complexes: true, ai: { ...cfg.ai, maxModels: 0, ...ai } }, null, 2) + '\n' };
};

describe('nel mondo: il quartiere di una regione (T595)', () => {
  const chance = Kernel.COMPLEX_CHANCE, blocks = Kernel.COMPLEX_BLOCKS;
  afterEach(() => {
    Kernel.COMPLEX_CHANCE = chance;
    Kernel.COMPLEX_BLOCKS = blocks;
  });
  const region = 'borghi';

  it('il Cartografo lo sceglie una volta per regione, quando l’arricchimento lo chiede; i complessi della regione lo vestono', async () => {
    Kernel.COMPLEX_CHANCE = 1;
    Kernel.COMPLEX_BLOCKS = 0;
    const ai = new Quarters(new Set(['20,24', '21,24']));
    const k = await Kernel.boot({ files: world(), store: memoryStore(), ai, chunks: new MemoryChunks() });
    const mod = k.complexModule()!;
    expect(mod.quarters.map((q) => q.name)).toEqual(['borgo', 'contrada']);
    // What the library lacks: the quarter of every settled region that has none, this one among them; asked, no longer.
    const quarterless = () => k.libraryState().lands.filter((l) => l.quarterless).map((l) => l.region);
    expect(quarterless()).toContain(region);
    expect(await askQuarter(k, region)).toBe(true);
    expect(quarterless()).not.toContain(region);
    expect(await k.planAhead(20, 24)).toBe('nuovo');
    const chosen = readAtlas(k.files).regions.find((r) => r.id === region)!.quarter!;
    expect(mod.quarters.map((q) => q.name)).toContain(chosen);
    const s = k.chunks.get('20,24')!.plan!.structures![0];
    expect(s).toMatchObject({ complex: 'lot', quarter: chosen });
    const sid = k.ecs.query('structure', 'form').find((id) => k.ecs.get(id, 'chunk').key === '20,24')!;
    // With the piece of the world's networks (T613), within those aurora's set digs (T614: none, its cellars only).
    expect(k.ecs.get(sid, 'form').model).toBe(complexModelId('aurora', 'lot', chosen, { sewer: [] }));
    expect(k.repo.log().some((c) => /quartiere/.test(c.message))).toBe(true);
    // The next place of the region reads it: no other call.
    expect(await k.planAhead(21, 24)).toBe('nuovo');
    expect(ai.asked.filter((t) => t === QUARTER_TASK)).toHaveLength(1);
    expect(k.chunks.get('21,24')!.plan!.structures![0]).toMatchObject({ quarter: chosen });
    // The form of the complex is woven in the quarter.
    const f = await k.forms.settled(complexModelId('aurora', 'lot', chosen), s.seed!);
    expect(f?.result?.complex?.quarter).toBe(chosen);
    // A complex in reach: the Sculptor is asked the models of its props (the Artist's from the library, or sculpted), and only what was approved is offered.
    const props = k.sculpting.missing(true).filter((r) => r.id.startsWith('prop-aurora-'));
    expect(props.map((r) => r.id).sort()).toEqual(wantedProps(mod.spec.bricks).map((kind) => propModelId('aurora', kind)).sort());
    for (const r of props) expect(r).toMatchObject({ approved: true, classe: PROP_CLASS[r.id.slice('prop-aurora-'.length) as BrickProp] });
    const tree = props.find((r) => r.id === 'prop-aurora-tree')!;
    const offered = k.sculpting.reuseOptions(tree).map((o) => o.id);
    expect(offered).toContain('tree');
    for (const id of offered) expect((k.forms.info(id)?.score ?? (id === 'tree' ? 6 : 0)) >= 6, id).toBe(true);
  }, 120_000);

  it('una regione chiede una tipologia: le forme dall’Architetto, la tavolozza dall’Artista, la prova del kernel; entra col quartiere nuovo', async () => {
    Kernel.COMPLEX_CHANCE = 1;
    Kernel.COMPLEX_BLOCKS = 0;
    const asks = (d: Record<string, unknown>) => ({
      quarter: 'new',
      name: 'Mercanti',
      concept: 'il borgo dei mercanti',
      massings: [{ massing: 'lot', weight: 1 }],
      typologies: [{ typology: 'pietra', weight: 0.3 }],
      ...(Array.isArray(d.typologies) ? { typology: { name: 'casa dei mercanti', look: 'case di pietra a due piani con la bottega a terra', use: 'dwelling', massing: 'lot', weight: 0.7 } } : {}),
    });
    const ai = new Quarters(new Set(['20,24']), asks);
    const k = await Kernel.boot({ files: world(), store: memoryStore(), ai, chunks: new MemoryChunks() });
    expect(await askQuarter(k, region)).toBe(true);
    expect(await k.planAhead(20, 24)).toBe('nuovo');
    const mod = k.complexModule()!;
    const q = mod.quarters.find((x) => x.name === 'mercanti')!;
    expect(q).toBeDefined();
    const t = mod.typologies.find((x) => x.massings?.includes('lot'))!;
    expect(t).toMatchObject({ name: 'casa dei mercanti', use: 'dwelling' });
    expect(q.typologies).toEqual({ pietra: 0.3, [t.id]: 0.7 });
    expect(ai.asked).toEqual(expect.arrayContaining([TYPOLOGY_FORMS_TASK, TYPOLOGY_PALETTE_TASK]));
    expect(readAtlas(k.files).regions.find((r) => r.id === region)!.quarter).toBe('mercanti');
    expect(k.chunks.get('20,24')!.plan!.structures![0]).toMatchObject({ quarter: 'mercanti' });
    // The module still holds (the validator's checks), and a complex of the quarter weaves its typology.
    expect(complexErrors(JSON.parse(k.files[`${mod.dir}manifest.json`]))).toEqual([]);
    const r = buildComplex(mod, moduleFiles(k.files, mod.dir), 'lot', 5, { quarter: 'mercanti' });
    expect(r.info.buildings.some((b) => b.typology === t.id)).toBe(true);
  }, 180_000);

  it('oltre le strutture nuove dell’ora la regione sceglie fra ciò che c’è', async () => {
    Kernel.COMPLEX_CHANCE = 1;
    Kernel.COMPLEX_BLOCKS = 0;
    let offered: unknown;
    const ai = new Quarters(new Set(['20,24']), (d) => {
      offered = d;
      return { quarter: 'new', name: 'sobborgo', concept: 'il sobborgo', massings: [{ massing: 'lot', weight: 1 }], typologies: [{ typology: 'pietra', weight: 1 }], typology: { name: 'casa nuova', look: 'una casa', use: 'dwelling', massing: 'lot', weight: 1 } };
    });
    const k = await Kernel.boot({ files: world({ newStructuresPerHour: 0 }), store: memoryStore(), ai, chunks: new MemoryChunks() });
    expect(await askQuarter(k, region)).toBe(true);
    expect(await k.planAhead(20, 24)).toBe('nuovo');
    expect(offered).toBeDefined();
    const mod = k.complexModule()!;
    expect(mod.quarters.find((x) => x.name === 'sobborgo')?.typologies).toEqual({ pietra: 1 });
    expect(mod.typologies.some((x) => x.massings)).toBe(false);
    expect(ai.asked).not.toContain(TYPOLOGY_FORMS_TASK);
  }, 120_000);
});

// ---------------------------------------------------------------- the set that grows: the variants of a bay

describe('il set che cresce: le varianti di un vano (T595)', () => {
  /** aurora's module with a variant of its plain garden: a stone bench in the middle, the same faces. */
  /** aurora's manifest with the variant of its plain garden (and `extra` on it). */
  const manifestWith = (extra: Record<string, unknown> = {}) => {
    const man = JSON.parse(files['modules/bricks.aurora/manifest.json']);
    const base = man.bricks.bricks.find((b: { name: string }) => b.name === 'giardino');
    man.bricks.bricks.push({ ...base, name: 'giardino-panca', weight: 1, props: [{ kind: 'bench', letters: 'S' }], note: 'il giardino con la panca di pietra', program: 'bricks/giardino-panca.xml', variantOf: 'giardino', ...extra });
    man.quarters.push({ name: 'panche', concept: 'il borgo delle panche', massings: { lot: 1, block: 1 }, typologies: { pietra: 1 }, variants: { 'giardino-panca': 1 } });
    return man;
  };
  const grownAurora = (program: string): { mod: ComplexModule; files: Record<string, string> } => {
    const m = mod('aurora');
    const all = { ...files, [`${m.dir}manifest.json`]: JSON.stringify(manifestWith()), [`${m.dir}bricks/giardino-panca.xml`]: program };
    const grown = complexModules(all).find((x) => x.setting === 'aurora')!;
    return { mod: grown, files: moduleFiles(all, grown.dir) };
  };
  const bench = '<sequence values="BgS" size="32 32 32"><box at="15.5 15.5 0" size="32 32 1" color="g"/><box at="15.5 15.5 1" size="8 4 4" color="S"/></sequence>';

  it('una variante ha le facce del suo tassello: l’onda non la vede, il set la tiene accanto', () => {
    const { mod: m, files: mf } = grownAurora(bench);
    expect(complexErrors(JSON.parse(mf[`${m.dir}manifest.json`]))).toEqual([]);
    const set = complexSet(m, mf);
    expect(set.variants.get('giardino')?.map((b) => b.name)).toEqual(['giardino-panca']);
    expect(set.patterns.some((p) => p.brick.name === 'giardino-panca')).toBe(false);
    expect(set.problems).toEqual([]);
    // A variant that would shut a side (a wall across it) is no variant: its faces are not the brick's.
    const wall = '<sequence values="BgS" size="32 32 32"><box at="15.5 15.5 0" size="32 32 1" color="g"/><box at="0 15.5 1" size="1 32 28" color="S"/></sequence>';
    const bad = grownAurora(wall);
    const badSet = complexSet(bad.mod, bad.files);
    expect(badSet.variants.size).toBe(0);
    expect(badSet.problems.join()).toMatch(/giardino-panca: il lato -x/);
    // Only a brick of one bay of an open family, the same roles.
    expect(brickSetErrors(manifestWith({ variantOf: 'porta' }).bricks).join()).toMatch(/una variante è di un vano solo/);
    expect(brickSetErrors(manifestWith({ variantOf: 'castello' }).bricks).join()).toMatch(/variantOf/);
    expect(brickSetErrors(manifestWith({ roles: { '*': 'S' } }).bricks).join()).toMatch(/una variante è di un vano solo/);
    // A quarter names only the variants of its set.
    expect(complexErrors({ ...manifestWith(), quarters: [{ name: 'x', concept: 'x', massings: { lot: 1 }, typologies: { pietra: 1 }, variants: { 'giardino-orto': 1 } }] }).join()).toMatch(/variants che il set non ha/);
  });

  it('i complessi del quartiere che la dice la vestono; gli altri, e quelli di prima, restano come erano', { timeout: 90_000 }, () => {
    const { mod: m, files: mf } = grownAurora(bench);
    const before = buildComplex(mod('aurora'), moduleFiles(files, mod('aurora').dir), 'lot', 2);
    const other = buildComplex(m, mf, 'lot', 2, { quarter: 'borgo' });
    expect(other.info.variants).toBeUndefined();
    const plain = buildComplex(m, mf, 'lot', 2);
    expect(Buffer.from(plain.grid.cells).equals(Buffer.from(before.grid.cells))).toBe(true);
    const worn = buildComplex(m, mf, 'lot', 2, { quarter: 'panche' });
    expect(worn.info.variants).toBeGreaterThan(0);
    expect(worn.info.record.bays.filter((b) => b.brick === 'giardino-panca')).toHaveLength(worn.info.variants!);
    expect(worn.info.record.bays.some((b) => b.brick === 'giardino')).toBe(false);
    expect(worn.info.proof.groundOut).toEqual([]);
  });

  it('nel mondo una regione chiede un vano suo: l’Architetto lo scrive, il kernel lo prova, il quartiere lo veste', async () => {
    Kernel.COMPLEX_CHANCE = 1;
    Kernel.COMPLEX_BLOCKS = 0;
    try {
      const ai = new Quarters(new Set(['20,24']), () => ({ quarter: 'new', name: 'orti', concept: 'il borgo degli orti', massings: [{ massing: 'lot', weight: 1 }], typologies: [{ typology: 'pietra', weight: 1 }], brick: { place: 'garden', look: 'un orto con le zucche', weight: 0.5 }, massing: { concept: 'case sparse fra gli orti', look: 'case basse lontane fra loro, orti attorno', weight: 0.5 } }));
      const k = await Kernel.boot({ files: world(), store: memoryStore(), ai, chunks: new MemoryChunks() });
      expect(await askQuarter(k, 'borghi')).toBe(true);
      expect(await k.planAhead(20, 24)).toBe('nuovo');
      expect(ai.asked).toContain(BRICK_TASK);
      const m = k.complexModule()!;
      const v = m.spec.bricks.find((b) => b.variantOf);
      expect(v).toMatchObject({ variantOf: 'giardino', family: 'yard' });
      expect(k.files[`${m.dir}${v!.program}`]).toBeDefined();
      expect(m.quarters.find((q) => q.name === 'orti')?.variants).toEqual({ [v!.name]: 0.5 });
      expect(complexSet(m, moduleFiles(k.files, m.dir)).variants.get('giardino')?.[0].name).toBe(v!.name);
      // And the massing it asked (the Architect with the world on): in the module, its program beside, in the quarter by its weight.
      expect(ai.asked).toContain(MASSING_WRITE_TASK);
      const grownMassing = m.massings.find((x) => !mod('aurora').massings.some((y) => y.name === x.name))!;
      expect(grownMassing).toMatchObject({ ground: 'lot' });
      expect(k.files[`${m.dir}${grownMassing.program}`]).toMatch(/<sequence/);
      expect(m.quarters.find((q) => q.name === 'orti')?.massings).toEqual({ lot: 1, [grownMassing.name]: 0.5 });
      expect(complexErrors(JSON.parse(k.files[`${m.dir}manifest.json`]))).toEqual([]);
    } finally {
      Kernel.COMPLEX_CHANCE = 0.3;
      Kernel.COMPLEX_BLOCKS = 0.35;
    }
  }, 120_000);
});
