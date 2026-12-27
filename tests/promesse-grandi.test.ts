// T795 (ADR-0454): what the bible, or somebody, promises by a name is the great ground of that name and not a building of the library: the
// shopping centre where it was said, on a land as large as its footprint, one in the world; a defence, in a world with castles, the castle of
// its set, with the promise's name. Where the land round a promise is somebody's it stays as it was. Who is said to be in it comes to it, and
// its doors were never barred.
import { describe, expect, it } from 'vitest';
import { COMUNE } from '../src/kernel/cards';
import { MemoryChunks } from '../src/kernel/chunks';
import { readAtlas } from '../src/kernel/atlas';
import type { Kernel } from '../src/kernel/kernel';
import { readBound } from '../src/kernel/precinct';
import { graphNames } from '../src/kernel/promises';
import type { FileMap } from '../src/kernel/types';
import { at, bootWorld, CouncilAt, need, placesOf, shortfallsOf, worldOf } from './impianti-concilio';

/** A bible that names these places. */
const bible = (places: string[]): FileMap => ({ 'world/bible.json': JSON.stringify({ title: 'Prova', pitch: 'un mondo di prova', tone: 'chiaro', places, characters: [], facts: [] }) + '\n' });
const landOf = (k: Kernel, id: string) => readAtlas(k.files).regions.find((r) => r.promise === id)!;
const promisesFile = (list: unknown[]): FileMap => ({ 'world/promises.json': JSON.stringify({ promises: list }) });

describe('un impianto promesso per nome', () => {
  it('il centro commerciale della bibbia sta dove la promessa lo dice, uno solo, e nessuna bottega si chiede al suo posto', async () => {
    const ai = new CouncilAt();
    const k = await bootWorld(worldOf('neapolis', [], bible(['Centro commerciale Le Gru — oltre la tangenziale, un grande scatolone di vetro', 'Radio Ciok Ciok — due stanze piene di dischi'])), ai);
    const [mall, radio] = await k.biblePromises();
    expect(mall).toMatchObject({ kind: 'structure', role: 'shop' });
    // Its land as large as the footprint; a radio is one building, on the place it always had.
    expect(landOf(k, mall.id).radius).toBe(1);
    expect(landOf(k, radio.id).radius).toBe(0);
    await k.preparePrecincts();
    const bound = readBound(k.files);
    expect(bound.map((b) => [b.id, b.region])).toEqual([['centro-commerciale', landOf(k, mall.id).id]]);
    const b = bound[0];
    expect(placesOf(b).map(String)).toContain(String(mall.at));
    expect(readAtlas(k.files).regions.some((r) => r.id.startsWith('precinct-'))).toBe(false);
    // Written without a structure: the library already has what it is.
    expect(k.promiseAskable(mall.id)).toBe(true);
    expect(await k.enrich(need('promise', mall.id))).toBe(true);
    expect(ai.asked('library.structure')).toEqual([]);
    for (const [cx, cy] of placesOf(b)) await k.planAhead(cx, cy);
    const plans = placesOf(b).map(([cx, cy]) => at(k, cx, cy).plan!);
    expect([...new Set(plans.map((p) => p.place.name))]).toEqual(['Centro commerciale Le Gru']);
    expect(plans.filter((p) => p.structures?.some((s) => s.complex === 'galleria'))).toHaveLength(1);
    expect(k.promises().find((p) => p.id === mall.id)!.state).toBe('kept');
  }, 240_000);

  it('una promessa di prima, con la sua terra di un luogo solo: si allarga se attorno è libero e non visto, se no resta com’è', async () => {
    const promise = { id: 'p3', name: 'Centro commerciale Le Gru', kind: 'structure', role: 'shop', by: 'bible', from: [0, 0], at: [7, -3], region: 'promise-p3', state: 'written' };
    const land = { id: 'promise-p3', name: promise.name, center: [7, -3] as [number, number], radius: 0, promise: 'p3' };
    const files = worldOf('neapolis', [land], promisesFile([promise]));
    const k = await bootWorld(files);
    await k.preparePrecincts();
    const [b] = readBound(k.files);
    expect(b.region).toBe('promise-p3');
    expect(placesOf(b).map(String)).toContain('7,-3');
    const r = landOf(k, 'p3');
    expect(r.radius).toBe(1);
    for (const [x, y] of placesOf(b)) expect(Math.max(Math.abs(x - r.center[0]), Math.abs(y - r.center[1]))).toBeLessThanOrEqual(1);
    // Somebody has walked all round it: the promise stays on its place, and the shopping centre goes to the free land, as before.
    const chunks = new MemoryChunks();
    const walked = await bootWorld(worldOf(undefined, [land], promisesFile([promise])), new CouncilAt(), chunks);
    for (const [cx, cy] of placesOf({ x: 6, y: -4, w: 3, h: 3 })) if (`${cx},${cy}` !== '7,-3') await walked.planAhead(cx, cy);
    const later = await bootWorld(files, new CouncilAt(), chunks);
    await later.preparePrecincts();
    expect(landOf(later, 'p3')).toMatchObject({ center: [7, -3], radius: 0 });
    expect(readBound(later.files)[0].region).toBe('precinct-centro-commerciale');
  }, 240_000);

  it('chi vi è detto dentro arriva quando è scritto, e le sue porte non erano sbarrate', async () => {
    const k = await bootWorld(worldOf('neapolis'));
    const [mall, rosa] = await k.declarePromises([{ name: 'Centro commerciale Le Gru', kind: 'structure', role: 'shop' }, { name: 'Rosa Vetrani', kind: 'person', in: 'Centro commerciale Le Gru', line: 'la commessa' }], { task: 'npc.dialogue', chi: COMUNE });
    expect(rosa.in).toBe(mall.id);
    await k.preparePrecincts();
    const b = readBound(k.files).find((x) => x.id === 'centro-commerciale')!;
    const [cx, cy] = mall.at!;
    expect(placesOf(b).map(String)).toContain(String(mall.at));
    await k.planAhead(cx, cy);
    expect(at(k, cx, cy).plan!.promise).toEqual({ id: mall.id });
    expect(await k.enrich(need('promise', mall.id)), shortfallsOf(k)).toBe(true);
    expect(at(k, cx, cy).plan!.objects.some((o) => o.individual === 'Rosa Vetrani' && o.where === 'outside')).toBe(true);
  }, 240_000);
});

describe('un luogo che solo la bibbia nomina', () => {
  it('è una promessa anche se il grafo del mondo lo sa già dalla bibbia', async () => {
    const line = 'Radio Ciok Ciok — due stanze piene di dischi';
    const graph = { nodes: [{ id: 'chunk:radio', label: line, tipo: 'chunk', source_file: 'world/bible.json', dalla_bibbia: true }, { id: 'chunk:0_0', label: 'Piazza Vecchia', tipo: 'chunk', source_file: 'maps/' }], links: [] };
    expect(graphNames({ 'world/graph.json': JSON.stringify(graph) })).toEqual(['Piazza Vecchia']);
    const k = await bootWorld(worldOf('neapolis', [], { ...bible([line]), 'world/graph.json': JSON.stringify(graph) }));
    expect((await k.biblePromises()).map((p) => p.name)).toEqual(['Radio Ciok Ciok']);
  }, 120_000);
});

describe('una difesa promessa', () => {
  const castles = (k: Kernel) => [...k.chunks.values()].flatMap((c) => (c.plan?.structures ?? []).filter((s) => s.quarter === 'castello').map((s) => [c.key, s.complex]));

  it('in un mondo coi castelli è un castello, col nome della promessa, uno solo', async () => {
    const ai = new CouncilAt();
    const k = await bootWorld(worldOf('aurora', [], bible(['Rocca di Pietrafiera — il forte del barone, sul passo'])), ai);
    const [fort] = await k.biblePromises();
    expect(fort.role).toBe('defense');
    const land = landOf(k, fort.id);
    expect(land.radius).toBe(1);
    expect(k.promiseAskable(fort.id)).toBe(true);
    expect(await k.enrich(need('promise', fort.id))).toBe(true);
    expect(ai.asked('library.structure')).toEqual([]);
    for (const [x, y] of placesOf({ x: land.center[0] - 1, y: land.center[1] - 1, w: 3, h: 3 })) await k.planAhead(x, y);
    const [[seat, complex], ...more] = castles(k);
    expect(more).toEqual([]);
    expect(complex).toBe('castle-block');
    const plan = k.chunks.get(seat!)!.plan!;
    expect(plan.place.name).toBe('Rocca di Pietrafiera');
    expect(plan.promise).toEqual({ id: fort.id });
    expect(k.promises().find((p) => p.id === fort.id)!.state).toBe('kept');
    // No second building of the promise beside it.
    expect([...k.chunks.values()].filter((c) => c.plan?.promise).map((c) => c.key)).toEqual([seat]);
  }, 240_000);

  it('di prima, con la sua terra di un luogo solo, è la rocca di un lotto; dove il set non ha castelli resta l’edificio della libreria', async () => {
    const old = { id: 'p1', name: 'Rocca di Pietrafiera', kind: 'structure', role: 'defense', by: 'bible', from: [0, 0], at: [20, 24], region: 'promise-p1', state: 'written' };
    const land = { id: 'promise-p1', name: old.name, center: [20, 24] as [number, number], radius: 0, promise: 'p1' };
    const small = await bootWorld(worldOf('aurora', [land], promisesFile([old])));
    await small.planAhead(20, 24);
    expect(castles(small)).toEqual([['20,24', 'castle-lot']]);
    expect(small.chunks.get('20,24')!.plan!.place.name).toBe('Rocca di Pietrafiera');
    const modern = await bootWorld(worldOf('neapolis', [land], promisesFile([old])));
    await modern.planAhead(20, 24);
    expect(castles(modern)).toEqual([]);
    expect(modern.chunks.get('20,24')!.plan!.promise).toEqual({ id: 'p1' });
  }, 240_000);
});
