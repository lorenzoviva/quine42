// The defects the round of the library left (T674, ADR-0355; the measures of T669 in lab/banco/libreria-mondo/giro.md), one test for each cause
// in the kernel: a promise or a region of the Genesis on open sea or in the void (rule 10: only on land one walks, or it waits); the biome an
// environment makes read by the draft's letters (the gravel on the `n` of the snow); the seed's environments of no age coming into a world of
// another age at every load; the Genesis that let the Cartographer read the seed's bible (the «Centro Storico di Valmora» of a city of the
// nineties); the promised person whose very name «is like» one written before, so the promise was never written; the station of a world of
// the void whose people stayed all in the commons, and none came.

import { describe, expect, it } from 'vitest';
import { MockAiModels } from '../src/kernel/ai/mock';
import type { TextCall } from '../src/kernel/ai/models';
import { LAND_SHARE, placeRegion, placeRegionOn, readAtlas, regionAt, type Atlas } from '../src/kernel/atlas';
import { bundledFiles } from '../src/kernel/bundle';
import { madeBiome, terrainBiome } from '../src/kernel/distributions';
import { Kernel } from '../src/kernel/kernel';
import { defaultRoutine, readPeople, reserveErrors, type Individual, type Nucleus, type ReserveContext } from '../src/kernel/npc/model';
import { freeInRegion, freeLand } from '../src/kernel/promises';
import { memoryStore } from '../src/kernel/repo';
import { WORLD_THEMES } from '../src/kernel/themes';
import type { FileMap, TerrainDef } from '../src/kernel/types';

const json = (s: string | undefined) => JSON.parse(s ?? 'null');
const withConfig = (files: FileMap, patch: Record<string, unknown>): FileMap => ({ ...files, 'universe.json': JSON.stringify({ ...json(files['universe.json']), ...patch }, null, 2) + '\n' });

describe('una promessa e una regione solo su terra che si cammina (T674, regola 10)', () => {
  // A sea with an island east of the start, around (6..8, -1..1), and nothing else.
  const island = (x: number, y: number) => x >= 6 && x <= 8 && Math.abs(y) <= 1;
  const empty: Atlas = { regions: [] };

  it('il posto della regione: sulla via detta o poco di lato, mai in mare; nessuno a portata, nessuno', () => {
    // Without a land, as before: the first free place on the way.
    expect(placeRegion(empty, [0, 0], 'east', 3, 0, new Set())).toEqual([3, 0]);
    expect(placeRegionOn(empty, [0, 0], 'east', 3, 0, new Set(), island)).toEqual([6, 0]);
    // North-east of the start the island is aside of the way: found within `REGION_ASIDE`.
    const ne = placeRegionOn(empty, [0, 0], 'north-east', 3, 0, new Set(), (x, y) => island(x, y));
    expect(ne && island(ne[0], ne[1])).toBe(true);
    // West there is only the sea.
    expect(placeRegionOn(empty, [0, 0], 'west', 3, 0, new Set(), island)).toBeUndefined();
  });

  it('la terra libera di una promessa: la via detta, poi le vicine; nessuna terra, la promessa aspetta', () => {
    const at = freeLand({ atlas: empty, from: [0, 0], direction: 'west', seed: 7, name: 'La Costa Annegata', radius: 0, explored: new Set(), land: island });
    // West is sea: it turns to the ways nearest to the one said until one has land.
    expect(at && island(at[0], at[1])).toBe(true);
    expect(freeLand({ atlas: empty, from: [0, 0], direction: 'west', seed: 7, name: 'La Costa Annegata', radius: 0, explored: new Set(), land: () => false })).toBeUndefined();
    // Without a land, the place of before (the same promise, the same place).
    expect(freeLand({ atlas: empty, from: [0, 0], direction: 'west', seed: 7, name: 'La Costa Annegata', radius: 0, explored: new Set() })).toEqual([-3, 0]);
    // The free places of a region, only on land.
    expect(freeInRegion([5, 0], 1, new Set(), new Set(), island)).toEqual([6, -1]);
    expect(freeInRegion([5, 0], 1, new Set(), new Set())).toEqual([5, 0]);
  });

  it('in un arcipelago la Genesi mette le regioni sulle isole e le promesse della bibbia su terra', async () => {
    const pirates = WORLD_THEMES.find((t) => t.nature?.geography === 'archipelago')!;
    const k = await Kernel.boot({ files: bundledFiles, store: memoryStore(), ai: new MockAiModels() });
    expect(await k.runGenesis(pirates.text)).toBe(true);
    expect(k.nature().geography).toBe('archipelago');
    const kk = k as unknown as { onLand(x: number, y: number): boolean; landShare(d: string): number; genDraft(x: number, y: number): string };
    const atlas = readAtlas(k.files);
    const regions = atlas.regions.filter((r) => !r.master && r.island === undefined);
    expect(regions.length).toBeGreaterThan(0);
    for (const r of regions) expect(kk.landShare(kk.genDraft(r.center[0], r.center[1])), `${r.id} a ${r.center}`).toBeGreaterThanOrEqual(LAND_SHARE);
    // A place promised by the bible (bound now, on the land nobody has seen): on land, or waiting with no place at all.
    const made = await k.declarePromises([{ name: 'La Rada dei Cordai', kind: 'place', direction: 'west' }], { task: 'npc.reply', chi: 'comune', by: 'Nina' });
    expect(made).toHaveLength(1);
    if (made[0].at) expect(kk.onLand(made[0].at[0], made[0].at[1])).toBe(true);
  }, 300_000);
});

describe('il bioma che un ambiente fa si legge dal terreno, non dalla lettera della bozza (T674)', () => {
  const ground = (name: string, id?: string): TerrainDef => ({ name, color: '#888888', solid: false, layer: 'ground', ...(id ? { id } : {}) });
  const city: Record<string, TerrainDef> = {
    g: ground('prato'),
    n: ground('brecciolino'),
    s: ground('marciapiede'),
    y: ground("crosta gelata d'asteroide"),
    k: ground('rupe ocra'),
    j: { name: 'serra tropicale', color: '#226622', solid: true, layer: 'vegetation' },
    t: { name: 'platani e siepi', color: '#226622', solid: true, layer: 'vegetation' },
    w: { name: 'acqua del canale', color: '#2244aa', solid: false, layer: 'liquid', cross: 'swim' },
  };
  const of = (codes: string, n = 100) => madeBiome(codes + 'g'.repeat(n - codes.length), city);

  it('il brecciolino sulla n della neve non è neve, il marciapiede sulla s della sabbia non è sabbia', () => {
    expect(of('n'.repeat(60))).toBeUndefined();
    expect(of('s'.repeat(60))).toBeUndefined();
    // The letter of the draft where its terrain is of its kind, else what the terrain is: the ice crust on the reef's `y` is snow.
    expect(of('y'.repeat(60))).toBe('snow');
    expect(of('k'.repeat(60))).toBe('mountain');
    expect(of('j'.repeat(60))).toBe('jungle');
    expect(of('t'.repeat(60))).toBe('forest');
    expect(of('w'.repeat(60))).toBe('water');
  });

  it('i terreni del seme restano quello che erano', () => {
    const seed = json(bundledFiles['modules/world.terrain/manifest.json']).tiles as Record<string, TerrainDef>;
    expect(terrainBiome(seed.n)).toBe('snow');
    expect(terrainBiome(seed.s)).toBe('sand');
    expect(terrainBiome(seed.j)).toBe('jungle');
    expect(terrainBiome(seed.k)).toBe('mountain');
    expect(terrainBiome(seed.t)).toBe('forest');
    expect(terrainBiome(seed.g)).toBe('grassland');
    expect(terrainBiome(seed.p)).toBe('grassland');
    // The base ground the program is laid on is never a biome of its own, whatever it is called (the beach sand of an archipelago).
    expect(madeBiome('g'.repeat(100), { g: ground('sabbia di spiaggia') })).toBeUndefined();
    // The trees of a world's jungle letter are its jungle, whatever they are called (the «warm forest» of a planet of the void).
    const warm: TerrainDef = { name: 'foresta tiepida', color: '#226622', solid: true, layer: 'vegetation' };
    expect(madeBiome('j'.repeat(60) + 'g'.repeat(40), { j: warm })).toBe('jungle');
    // The beach on the sand's letter is sand.
    expect(madeBiome('s'.repeat(60) + 'g'.repeat(40), { s: ground('spiaggia') })).toBe('sand');
  });
});

describe('la Genesi non vede il mondo del seme (T674)', () => {
  it('il Cartografo scrive gli ambienti con la bibbia nuova, mai con quella di Valmora', async () => {
    const ai = new MockAiModels();
    const calls: TextCall[] = [];
    const text = ai.text.bind(ai);
    // The local models write Valmora's bible for every theme: here the Narrator writes a city's, and nothing of it says Valmora.
    const CITY = 'La Città delle Caldaie';
    ai.world = CITY;
    ai.text = async (call: TextCall) => {
      calls.push(call);
      const out = await text(call);
      if (call.task !== 'genesis.bible') return out;
      const b = JSON.parse(out);
      return JSON.stringify(JSON.parse(JSON.stringify({ ...b, title: CITY }).replace(/Valmora/g, 'Caldaia')));
    };
    const k = await Kernel.boot({ files: bundledFiles, store: memoryStore(), ai });
    expect(json(k.files['world/bible.json']).title).toBe('Il Regno di Valmora');
    calls.length = 0;
    expect(await k.runGenesis(WORLD_THEMES.find((t) => t.id === 'steampunk')!.text)).toBe(true);
    const title = json(k.files['world/bible.json']).title as string;
    expect(title).toBe(CITY);
    const of = (task: string) => calls.filter((c) => c.task === task);
    expect(of('genesis.bible').length).toBeGreaterThan(0);
    expect(of('genesis.layouts').length).toBeGreaterThan(0);
    for (const c of [...of('genesis.bible'), ...of('genesis.style'), ...of('genesis.terrain'), ...of('genesis.layouts')]) expect(c.system, c.task).not.toMatch(/Valmora/);
    for (const c of of('genesis.layouts')) expect(c.system).toContain(title);
    // Afterwards the Council sees the world as it is.
    expect((k as unknown as { council: { during?: unknown } }).council.during).toBeUndefined();
  }, 300_000);
});

describe('il nome promesso non somiglia a nessuno: è già detto (T674)', () => {
  const member = (name: string, bond: [string, string, string]): Individual => ({
    name,
    kind: 'npc.villager',
    gender: 'male',
    job: 'barista',
    family: [{ name: bond[0], bond: bond[1], kind: bond[2] }],
    routine: defaultRoutine('barista'),
    repertoire: ['greet', 'work', 'rest', 'bye'].map((on) => ({ on: on as 'greet', text: `Una riga per ${on}.` })),
  });
  const nucleus: Nucleus = { world: 'La Città dei Platani', members: [member('Nino Ferraris', ['Assunta Ferraris', 'madre', 'parent']), member('Assunta Ferraris', ['Nino Ferraris', 'figlio', 'child'])] };
  const ctx: ReserveContext = { world: 'La Città dei Platani', kinds: new Map([['npc.villager', 'person']]), regions: new Set(), fits: new Set(['inn']), taken: ['Gino Pellacani'], meta: () => undefined };

  it('il nucleo di «Nino Ferraris» passa anche se il mondo ha già un Gino; un nome nuovo simile no', () => {
    expect(reserveErrors([nucleus], ctx).errors.join('\n')).toMatch(/Nino Ferraris somiglia a Gino Pellacani/);
    const said = reserveErrors([nucleus], { ...ctx, said: ['Nino Ferraris'] });
    expect(said.errors).toEqual([]);
    expect(said.kept).toHaveLength(1);
    // The others of the nucleus are new names: still never like one written.
    const gina = { ...nucleus, members: [nucleus.members[0], { ...member('Gina Pellacani', ['Nino Ferraris', 'moglie', 'spouse']) }] };
    expect(reserveErrors([gina], { ...ctx, said: ['Nino Ferraris'] }).errors.join('\n')).toMatch(/Gina Pellacani somiglia a Gino Pellacani/);
  });
});

describe('una regione senza nuclei suoi prende quelli delle terre comuni che le stanno (T674)', () => {
  const villager = (name: string, other: string, job: string): Individual => ({
    name,
    kind: 'npc.villager',
    gender: 'female',
    job,
    family: [{ name: other, bond: 'sorella', kind: 'sibling' }],
    routine: defaultRoutine(job),
    repertoire: [{ on: 'greet', text: 'Buona giornata.' }],
  });
  const pair = (a: string, b: string, over: Partial<Nucleus> = {}): Nucleus => ({ world: 'Il Regno di Valmora', members: [villager(a, b, 'fornaia'), villager(b, a, 'mugnaia')], ...over });
  const withReserve = (reserve: Nucleus[]): FileMap => ({ ...withConfig(bundledFiles, { ai: { ...json(bundledFiles['universe.json']).ai, coefficients: { chunks: 0 } } }), 'world/people.json': JSON.stringify({ people: [], expected: [], reserve }, null, 2) + '\n' });
  const peopleAt = (plan: { objects: Array<{ individual?: string }> } | undefined) => (plan?.objects ?? []).flatMap((o) => (o.individual ? [o.individual] : []));

  it('il villaggio di capanne senza nuclei suoi ha la gente delle terre comuni; con un nucleo suo, il suo', async () => {
    const k = await Kernel.boot({ files: withReserve([pair('Rosaura', 'Ludovica')]), store: memoryStore(), ai: new MockAiModels() });
    const huts = readAtlas(k.files).regions.find((r) => r.environment === 'huts')!;
    // A place of it that has a hut (T819: where there is no home nobody lives).
    const near: Array<[number, number]> = [-1, 0, 1].flatMap((y) => [-1, 0, 1].map((x): [number, number] => [huts.center[0] + x, huts.center[1] + y]));
    const [x, y] = (await Promise.all(near.map(async (at) => ({ at, lots: k.structureLotSizes(at[0], at[1], (await k.composeAt(at[0], at[1]))!).length })))).find((p) => p.lots > 0)!.at;
    expect(regionAt(readAtlas(k.files), x, y)?.id).toBe(huts.id);
    expect(peopleAt(await k.composeAt(x, y))).toEqual(['Rosaura', 'Ludovica']);
    const own = await Kernel.boot({ files: withReserve([pair('Rosaura', 'Ludovica'), pair('Palmira', 'Severina', { region: huts.id })]), store: memoryStore(), ai: new MockAiModels() });
    expect(peopleAt(await own.composeAt(x, y))).toEqual(['Palmira', 'Severina']);
    // Nothing was taken: composing is only looking.
    expect(readPeople(own.files).reserve).toHaveLength(2);
  }, 120_000);
});
