// The deferred generation taken up again (T640): a run that starts after the places were planned by a run before it does not have them in
// memory; it loads them from their plans (`Kernel.reloadPlanned`, at no cost) before the models and the interiors, so that what their lots
// ask for is asked: the common houses, the Cartographer's structures, the complexes' props and the interiors. Offline.

import { afterEach, describe, expect, it } from 'vitest';
import { bundledFiles } from '../src/kernel/bundle';
import { Kernel } from '../src/kernel/kernel';
import { memoryStore } from '../src/kernel/repo';
import { MemoryChunks } from '../src/kernel/chunks';
import { MockAiModels } from '../src/kernel/ai/mock';
import type { TextCall } from '../src/kernel/ai/models';
import type { ChunkPlan } from '../src/kernel/agents/cartography';
import { bootComposing } from './world';
import { spiral, stepsOf, type DeferredRun } from '../src/kernel/deferred';
import { commonHouseModel } from '../src/kernel/modeldirector';
import { placesOf } from '../src/kernel/complexprops';
import { propModelId, propsFor, propsOf } from '../src/kernel/worldprops';
import type { FileMap } from '../src/kernel/types';

const N = 9;
const HOUSE = 'un condominio di quattro piani con i balconi';
const BAKERY = 'il forno di Ortensia';
const BAKERY_MODEL = 'struttura-il-forno-di-ortensia';

/** The local models, every call counted; the bakery among the houses of one place is the composed plan's (`bakery`, T668). */
class Planner extends MockAiModels {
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
/** The place with the bakery, and its plan as composed with it. */
const BAKERY_AT = ['0,-1'];
const bakery = (plan: ChunkPlan): ChunkPlan => ({ ...plan, structures: [{ concept: BAKERY }] });

/** The seed building complexes, a region of villages around the start, and condominiums for its common houses. */
const world = (): FileMap => {
  const cfg = JSON.parse(bundledFiles['universe.json']);
  const atlas = JSON.parse(bundledFiles['world/atlas.json']);
  atlas.regions.push({ id: 'borghi', name: 'I Borghi', description: 'case e botteghe attorno alle piazze', environment: 'village', center: [1, 0], radius: 1 });
  const terrain = JSON.parse(bundledFiles['modules/world.terrain/manifest.json']);
  return {
    ...bundledFiles,
    'world/atlas.json': JSON.stringify(atlas, null, 2) + '\n',
    'modules/world.terrain/manifest.json': JSON.stringify({ ...terrain, commonHouse: HOUSE }, null, 2) + '\n',
    'universe.json': JSON.stringify({ ...cfg, complexes: true }, null, 2) + '\n',
  };
};

/** The ids of the steps of a run taken up after the places, listed without running them (a step not run is not asked again). */
async function stepsAfter(k: Kernel): Promise<string[]> {
  const done = new Set(spiral(N).map(([x, y]) => `luogo:${x},${y}`));
  const ids: string[] = [];
  for await (const s of stepsOf(k, { luoghi: N, modelli: 100, brani: 0, libreria: 0 } as DeferredRun, done)) if (s.id !== 'genesi') ids.push(s.id);
  return ids;
}

describe('la generazione differita ripresa dopo i luoghi (T640)', () => {
  const chance = Kernel.COMPLEX_CHANCE, blocks = Kernel.COMPLEX_BLOCKS, from = Kernel.COMPLEX_FROM;
  afterEach(() => {
    Kernel.COMPLEX_CHANCE = chance;
    Kernel.COMPLEX_BLOCKS = blocks;
    Kernel.COMPLEX_FROM = from;
  });

  it('chiede i modelli delle case comuni, delle strutture e dei props dei complessi, e gli interni, dei luoghi pianificati da un processo di prima', async () => {
    Kernel.COMPLEX_CHANCE = 0.5;
    Kernel.COMPLEX_BLOCKS = 0;
    Kernel.COMPLEX_FROM = 0;
    // The first process plans the places, and is interrupted before the models.
    const chunks = new MemoryChunks();
    const first = await bootComposing({ files: world(), store: memoryStore(), ai: new Planner(), chunks }, BAKERY_AT, bakery);
    for (const [x, y] of spiral(N)) expect(await first.planAhead(x, y)).toBe('nuovo');
    const house = commonHouseModel(HOUSE, 'structure');
    const asked = first.sculpting.missing(true).map((r) => r.id);
    const complexes = first.complexModule()!;
    const props = propsFor(propsOf(first.files, complexes.setting), placesOf(complexes.spec.bricks)).map((t) => propModelId(complexes.setting, t.key));
    // The world as the test wants it: the common houses, the bakery and complexes with their props.
    expect(asked).toEqual(expect.arrayContaining([house, BAKERY_MODEL, ...props]));
    const interiors = first.furnishing.missing();
    expect(interiors.length).toBeGreaterThan(0);
    // The complexes', and those of the structures of the library the composed places wear that have none yet (T668).
    expect(interiors.some((m) => m.startsWith('complex-'))).toBe(true);

    // The second process: the same universe, nothing loaded. Before the steps it sees none of it.
    const ai = new Planner();
    const second = await Kernel.boot({ files: first.files, store: memoryStore(), ai, chunks });
    expect(second.sculpting.missing(true).map((r) => r.id)).not.toContain(house);
    expect(second.furnishing.missing()).toEqual([]);
    const calls = ai.asked.length;
    const steps = await stepsAfter(second);
    // The common houses first, the bakery, the props; the interiors of the complexes.
    expect(steps[0]).toMatch(/^modello:casa-comune-/);
    expect(steps).toContain(`modello:${house}`);
    expect(steps).toEqual(expect.arrayContaining([`modello:${BAKERY_MODEL}`, ...props.map((p) => `modello:${p}`), ...interiors.map((m) => `interno:${m}`)]));
    // Loading them asked the Council nothing, and planned no place anew.
    expect(ai.asked.slice(calls)).toEqual([]);
    for (const [x, y] of spiral(N)) expect(second.chunks.get(`${x},${y}`)?.stage).toBe('planned');
  }, 120_000);

  it('l’interno di una struttura scolpita da un processo di prima; un luogo senza piano non si pianifica', async () => {
    Kernel.COMPLEX_FROM = 1000;
    const chunks = new MemoryChunks();
    const first = await bootComposing({ files: world(), store: memoryStore(), ai: new Planner(), chunks }, BAKERY_AT, bakery);
    for (const [x, y] of spiral(N)) await first.planAhead(x, y);
    // The bakery sculpted by a process in between (here the generic structure under its id).
    const index = JSON.parse(first.files['models/index.json']);
    const files = { ...first.files, [`models/${BAKERY_MODEL}.xml`]: first.files['models/structure.xml'], 'models/index.json': JSON.stringify({ ...index, [BAKERY_MODEL]: { ...index.structure, name: BAKERY } }) };
    const ai = new Planner();
    const second = await Kernel.boot({ files, store: memoryStore(), ai, chunks });
    const steps = await stepsAfter(second);
    expect(steps).toContain(`interno:${BAKERY_MODEL}`);
    expect(steps).not.toContain(`modello:${BAKERY_MODEL}`);
    // A place the universe has no plan of stays as it is: the reload never plans (that costs).
    const calls = ai.asked.length;
    expect(await second.reloadPlanned(5, 5)).toBe(false);
    expect(second.chunks.get('5,5')?.stage).not.toBe('planned');
    expect(ai.asked.slice(calls)).toEqual([]);
  }, 120_000);
  it('con pochi posti per i modelli, prima le case comuni e le strutture dei luoghi, poi le cose e le forme (T656)', async () => {
    Kernel.COMPLEX_FROM = 1000;
    const chunks = new MemoryChunks();
    const first = await bootComposing({ files: world(), store: memoryStore(), ai: new Planner(), chunks }, BAKERY_AT, bakery);
    for (const [x, y] of spiral(N)) await first.planAhead(x, y);
    // A thing of the Forge without its model, met before the structures in the list of before.
    const lamp = { id: 'obj.lanterna-di-prova', name: 'Lanterna di prova', kind: 'entity', appearance: { glyph: 'L', color: '#fc0', model: 'obj-lanterna-di-prova', class: 'object' } };
    const second = await bootComposing({ files: { ...first.files, 'modules/obj.lanterna-di-prova/manifest.json': JSON.stringify(lamp) }, store: memoryStore(), ai: new Planner(), chunks }, BAKERY_AT, bakery);
    // The run of orichalcum: 40 places, spent on items, terrains, covers, people and shapes before its station, its stable, its pumps.
    const done = new Set(spiral(N).map(([x, y]) => `luogo:${x},${y}`));
    const ids: string[] = [];
    for await (const s of stepsOf(second, { luoghi: N, modelli: 2, brani: 0, libreria: 0 } as DeferredRun, done)) if (s.id.startsWith('modello:')) ids.push(s.id);
    // The two places go to what stands on the lots (the common houses of both classes come first, then the bakery), never to the lantern.
    expect(ids).toHaveLength(2);
    for (const id of ids) expect(id.startsWith('modello:casa-comune-') || id === `modello:${BAKERY_MODEL}`, id).toBe(true);
    // And in the whole list, nothing drawn as a building comes after something that is not.
    const all = second.sculpting.missing(true);
    const built = all.map((r) => ['structure', 'building', 'monument'].includes(r.classe));
    expect(built.indexOf(false)).toBeGreaterThan(-1);
    expect(built.lastIndexOf(true)).toBeLessThan(built.indexOf(false));
  }, 120_000);
});
