// T706 (ADR-0373; docs/design/idrografia.md § 4.6, § 8 I6): Genesis hydrography premises, river/lake names from the reserve,
// atlas & world graph integration, and the Narrator / locals speaking of named rivers and springs. No paid AI calls.

import { describe, expect, it } from 'vitest';
import { MockAiModels } from '../src/kernel/ai/mock';
import type { TextCall } from '../src/kernel/ai/models';
import { ATLAS_FILE, directionsFrom, masterRegion, readAtlas, watersAt, waterSummary, withoutMasterRegion, type AtlasWater } from '../src/kernel/atlas';
import { natureSummary } from '../src/kernel/agents/council';
import { bundledFiles } from '../src/kernel/bundle';
import { buildGraph, GRAPH_FILE, readGraph, waterNodeId } from '../src/kernel/graph';
import { HYDRO_DRY, HYDRO_ISLANDS, HYDRO_TEMPERATE, nameSheetWaters, parseSheet, sameHydro, sheetErrors, sheetPath } from '../src/kernel/hydro';
import { Kernel } from '../src/kernel/kernel';
import { libraryDeficits, WATERS_TARGET } from '../src/kernel/library';
import { NAME_KINDS, namesErrors, namesFileErrors, readNames, writeNames, type NameEntry } from '../src/kernel/names';
import { isKnown, knownNames, undeclaredNames, worldNames } from '../src/kernel/promises';
import { memoryStore } from '../src/kernel/repo';
import { WORLD_THEMES } from '../src/kernel/themes';
import { playerFiles } from '../src/session/files';
import { onStart, rises, unequalFronts } from './idrografia-criteri';

const western = WORLD_THEMES.find((t) => t.id === 'western')!;
const medieval = WORLD_THEMES.find((t) => t.id === 'medievale')!;
const pirates = WORLD_THEMES.find((t) => t.id === 'pirates')!;
const space = WORLD_THEMES.find((t) => t.id === 'space')!;

/** Local models claiming online status so LibraryDirector can run in tests. */
class OnlineMock extends MockAiModels {
  readonly name = 'prova' as 'offline';
  calls: string[] = [];
  async text(call: TextCall): Promise<string> {
    this.calls.push(call.task);
    return super.text(call);
  }
}

describe('Genesi dell’idrografia: premesse per ambientazione e foglio del Far West (T706)', () => {
  it('una Genesi offline del Far West scrive e fissa le premesse in universe.json e dà letti asciutti e laghi salati', async () => {
    const k = await Kernel.boot({ files: bundledFiles, store: memoryStore(), ai: new MockAiModels() });
    expect(await k.runGenesis(western.text)).toBe(true);

    // Premises persisted in universe.json beside nature, fixed after Genesis.
    const rawCfg = JSON.parse(k.repo.working['universe.json']);
    expect(rawCfg.hydro).toMatchObject({ ...HYDRO_DRY, plainLakes: 0, cell: 6 });
    expect(sameHydro(k.hydroPremises(0), rawCfg.hydro)).toBe(true);

    // Trying to alter or remove hydro after Genesis is rejected and restored (keepHydro).
    const tampered = { ...k.repo.working, 'universe.json': JSON.stringify({ ...rawCfg, hydro: { ...rawCfg.hydro, rain: 2, dryBeds: false } }, null, 2) + '\n' };
    k.applyFiles(tampered);
    expect(sameHydro(k.hydroPremises(0), rawCfg.hydro)).toBe(true);
    expect(JSON.parse(k.repo.working['universe.json']).hydro).toEqual(rawCfg.hydro);
    const removed = { ...k.repo.working, 'universe.json': JSON.stringify({ ...rawCfg, hydro: undefined }, null, 2) + '\n' };
    k.applyFiles(removed);
    expect(JSON.parse(k.repo.working['universe.json']).hydro).toEqual(rawCfg.hydro);

    // The first hydrographic sheet is written and valid, with both dry beds and salt lakes.
    const path = sheetPath(0, 0, 0);
    expect(k.repo.working[path]).toBeTruthy();
    const sheet = parseSheet(k.repo.working[path], { band: 0, i: 0, j: 0, place: k.config.chunkSize, seed: k.config.seed });
    expect(sheet).toBeDefined();
    expect(sheetErrors(sheet!)).toEqual([]);
    expect(rises(sheet!)).toEqual([]);
    expect(onStart(sheet!)).toEqual([]);
    expect(unequalFronts(sheet!).unequal).toEqual([]);
    const dryBeds = sheet!.rivers.filter((r) => r.end === 'dry' && (r.dry?.length ?? 0) > 0);
    const saltLakes = sheet!.lakes.filter((l) => l.terminal);
    expect(dryBeds.length).toBeGreaterThan(0);
    expect(saltLakes.length).toBeGreaterThan(0);

    // Atlas and client files expose hydro premises and named rivers & salt lakes.
    const atlas = readAtlas(k.files);
    expect(atlas.waters?.length ?? 0).toBeGreaterThan(0);
    expect(atlas.waters!.some((w) => w.kind === 'river')).toBe(true);
    expect(atlas.waters!.some((w) => w.kind === 'lake' && w.terminal)).toBe(true);
    const shownCfg = JSON.parse(playerFiles(k.files)['universe.json']);
    expect(shownCfg.hydro).toEqual(rawCfg.hydro);
    const shownAtlas = JSON.parse(playerFiles(k.files)[ATLAS_FILE]);
    expect(shownAtlas.waters.length).toBe(atlas.waters!.length);
    // Any extra/unknown field on atlas.waters is stripped by WATER_FIELDS allowlist (rule 8f).
    const secretAtlas = { ...atlas, waters: atlas.waters!.map((w) => ({ ...w, segreto: 'NON-ESCE' })) };
    expect(playerFiles({ ...k.files, [ATLAS_FILE]: JSON.stringify(secretAtlas) })[ATLAS_FILE]).not.toContain('NON-ESCE');

    // Council natureSummary mentions arid waters on the frontier (and zero tokens on default Valmora).
    expect(natureSummary(k.files)).toMatch(/arid|dry arroyo|salt lake/i);
    expect(natureSummary(bundledFiles)).toBe('');
  }, 120_000);

  it('altre ambientazioni: colline temperate, isole dei pirati e spazio; un universo di prima tiene hydro assente', async () => {
    // Old universe without hydro: injecting hydro later is rejected.
    const old = await Kernel.boot({ files: bundledFiles, store: memoryStore(), ai: new MockAiModels() });
    expect(old.config.hydro).toBeUndefined();
    const oldRaw = JSON.parse(old.repo.working['universe.json']);
    old.applyFiles({ ...old.repo.working, 'universe.json': JSON.stringify({ ...oldRaw, hydro: HYDRO_TEMPERATE }, null, 2) + '\n' });
    expect(old.config.hydro).toBeUndefined();
    expect(JSON.parse(old.repo.working['universe.json']).hydro).toBeUndefined();

    // Pirates: archipelago premises + sheet 0_0_0.
    const kp = await Kernel.boot({ files: bundledFiles, store: memoryStore(), ai: new MockAiModels() });
    expect(await kp.runGenesis(pirates.text)).toBe(true);
    expect(JSON.parse(kp.repo.working['universe.json']).hydro).toMatchObject({ ...HYDRO_ISLANDS, plainLakes: 0 });
    expect(parseSheet(kp.repo.working[sheetPath(0, 0, 0)])).toBeDefined();

    // Space: orbit has no sheet (void), planets keep their own premises.
    const ks = await Kernel.boot({ files: bundledFiles, store: memoryStore(), ai: new MockAiModels() });
    expect(await ks.runGenesis(space.text)).toBe(true);
    expect(ks.repo.working[sheetPath(0, 0, 0)]).toBeUndefined();
    expect(ks.hydroPremises(1)).toMatchObject({ ...HYDRO_DRY, plainLakes: 0 });
    expect(ks.hydroPremises(2)).toMatchObject({ frozen: true, plainLakes: 0 });
  }, 120_000);
});

describe('riserva dei nomi di fiumi e laghi e arricchimento (T706)', () => {
  it('river e lake sono generi della riserva, validati e arricchiti quando scarseggiano', async () => {
    expect(NAME_KINDS).toContain('river');
    expect(NAME_KINDS).toContain('lake');
    const sample: NameEntry[] = [
      { name: 'Fiume Brenta', kind: 'river' },
      { name: 'Salina del Corvo', kind: 'lake' },
    ];
    expect(namesFileErrors(writeNames(sample))).toEqual([]);
    const checked = namesErrors(
      [
        { name: 'Fiume Brenta', kind: 'river' },
        { name: 'Fiume Brento', kind: 'river' },
        { name: 'Salina del Corvo', kind: 'lake' },
      ],
      { regions: new Set(), taken: [] },
    );
    expect(checked.kept.map((e) => e.name)).toEqual(['Fiume Brenta', 'Salina del Corvo']);
    expect(checked.errors.join('\n')).toMatch(/somiglia a/);

    // Deficit and enrichment when free river/lake names run out.
    const cfg = JSON.parse(bundledFiles['universe.json']);
    const files = {
      ...bundledFiles,
      'universe.json': JSON.stringify({ ...cfg, ai: { ...cfg.ai, coefficients: { chunks: 1, models: 0, sessions: 0, plots: 0, dialogues: 0, people: 0, packs: 0, entities: 0, inhabitants: 0, pieces: 0, reviews: 0, interiors: 0, lives: 0 } } }),
    };
    const ai = new OnlineMock();
    const k = await Kernel.boot({ files, store: memoryStore(), ai });
    const deficits = libraryDeficits(k.libraryState());
    const wd = deficits.find((d) => d.genre === 'names' && d.target === WATERS_TARGET);
    expect(wd).toBeDefined();
    expect(wd!.distance).toBe(Infinity);
    expect(await k.enriching.make(wd!)).toBe(true);
    const after = readNames(k.files);
    expect(after.filter((n) => n.kind === 'river' && !n.at).length).toBeGreaterThanOrEqual(6);
    expect(after.filter((n) => n.kind === 'lake' && !n.at).length).toBeGreaterThanOrEqual(3);
    expect(libraryDeficits(k.libraryState()).some((d) => d.key === `names:${WATERS_TARGET}`)).toBe(false);
  }, 60_000);
});

describe('atlante, grafo del mondo e parole del Narratore: un fiume ha un nome detto da chi ci vive (T706)', () => {
  it('fiumi e laghi stanno in atlas.json (preservati dai cambi delle regioni), in graph.json e nei nomi noti', () => {
    const river: AtlasWater = {
      id: 'river-0_0_0-0',
      name: 'Fiume Chiaro',
      kind: 'river',
      sheet: '0_0_0:0',
      center: [2, 1],
      places: [[2, 0], [2, 1], [2, 2]],
      spring: [2, 0],
      mouth: [2, 2],
      end: 'sea',
    };
    const lake: AtlasWater = {
      id: 'lake-0_0_0-0',
      name: 'Salina del Corvo',
      kind: 'lake',
      sheet: '0_0_0:0',
      center: [4, 0],
      places: [[4, 0]],
      terminal: true,
    };
    const atlas = { regions: [{ id: 'valle', name: 'Valle Alta', description: 'una valle aperta', environment: 'woods', center: [2, 1] as [number, number], radius: 1 }], waters: [river, lake] };
    // Master region add/remove preserves atlas.waters.
    const added = masterRegion(atlas, { name: 'Passo', center: [10, 10], radius: 1, environment: 'woods' }, { woods: {} });
    expect('atlas' in added && added.atlas.waters).toEqual([river, lake]);
    const freed = 'atlas' in added ? withoutMasterRegion(added.atlas, added.region.id) : undefined;
    expect(freed?.atlas.waters).toEqual([river, lake]);

    // watersAt & directionsFrom use «il fiume», «la sorgente», «lago salato».
    expect(watersAt(atlas, 2, 0).map((w) => w.name)).toEqual(['Fiume Chiaro']);
    expect(waterSummary(river, 2, 0)).toMatch(/la sorgente del fiume «Fiume Chiaro»/);
    expect(waterSummary(river, 2, 1)).toMatch(/scorre il fiume «Fiume Chiaro».*la sorgente/);
    expect(waterSummary(lake, 4, 0)).toMatch(/lago salato «Salina del Corvo»/);
    const dirs = directionsFrom(atlas, [], 2, 1);
    expect(dirs.some((d) => d.includes('Fiume Chiaro') && d.includes('sorgente'))).toBe(true);
    expect(dirs.some((d) => d.includes('Salina del Corvo'))).toBe(true);

    // Graph nodes, edges, describe, and known names.
    const files = {
      ...bundledFiles,
      [ATLAS_FILE]: JSON.stringify(atlas, null, 2) + '\n',
      'world/bible.json': JSON.stringify({ title: 'Prova', facts: ['I pastori abbeverano le greggi al Fiume Chiaro.'] }),
    };
    const g = buildGraph(files, [{ cx: 2, cy: 1, nome: 'Guado del Mulino', ambiente: 'woods' }]);
    const rid = waterNodeId(river);
    const lid = waterNodeId(lake);
    expect(g.node(rid)).toMatchObject({ tipo: 'river', label: 'Fiume Chiaro', sorgente: [2, 0] });
    expect(g.node(lid)).toMatchObject({ tipo: 'lake', label: 'Salina del Corvo', salato: true });
    expect(g.links.some((l) => l.source === rid && l.target === 'chunk:2_1' && l.relation === 'bagna')).toBe(true);
    expect(g.links.some((l) => l.source === rid && l.target === 'region:valle' && l.relation === 'in_regione')).toBe(true);
    expect(g.links.some((l) => l.source === 'fact:1' && l.target === rid && l.relation === 'cita')).toBe(true);
    expect(g.describe(rid)).toMatch(/Fiume Chiaro \(fiume, sorgente a 2,0; sfocia nel mare\): in Valle Alta; bagna Guado del Mulino/);
    expect(g.describe(lid)).toMatch(/Salina del Corvo \(lago salato\)/);

    // Promises / known names recognize the river and lake without requiring declaration.
    const wn = worldNames({ ...files, [GRAPH_FILE]: g.toJson() });
    const known = knownNames(wn.names, wn.texts);
    expect(isKnown('Fiume Chiaro', known)).toBe(true);
    expect(isKnown('Salina del Corvo', known)).toBe(true);
    expect(undeclaredNames(['Qui scorre il Fiume Chiaro verso la Salina del Corvo.'], known)).toEqual([]);
  });

  it('un fiume nato alla Genesi ha un nome della riserva, entra nel grafo e viene detto da chi ci vive', async () => {
    const k = await Kernel.boot({ files: bundledFiles, store: memoryStore(), ai: new MockAiModels() });
    expect(await k.runGenesis(medieval.text)).toBe(true);

    const atlas = readAtlas(k.files);
    const river = atlas.waters?.find((w) => w.kind === 'river');
    expect(river).toBeDefined();
    // The name comes from the reserve, marked taken at river:<sheet> and never duplicated.
    const reserve = readNames(k.files);
    expect(reserve.find((e) => e.name === river!.name)?.at).toBe(`river:${river!.sheet}`);
    const sheet = parseSheet(k.files[sheetPath(0, 0, 0)])!;
    expect(nameSheetWaters(sheet, atlas, reserve, k.config.seed).waters).toEqual([]);

    // The river is a node in world/graph.json.
    const savedGraph = readGraph(k.repo.head().files)!;
    const rid = waterNodeId(river!);
    expect(savedGraph.nodes.some((n) => n.id === rid && n.tipo === 'river' && n.label === river!.name)).toBe(true);

    // Pick a place the river crosses (its spring if it has one, else its centre) and place an inhabitant living there.
    const [cx, cy] = river!.spring ?? river!.center;
    const S = k.config.chunkSize;
    const pos = { x: (cx + 0.5) * S, y: (cy + 0.5) * S };
    expect(k.focusOn([], pos)).toContain(rid);
    expect(k.graph().context(k.focusOn([], pos))).toContain(river!.name);

    const npcMod = [...k.modules.values()].find((m) => m.manifest.kind === 'entity' && !!m.manifest.persona && k.speciesOf(m.manifest.id) !== 'animal');
    expect(npcMod).toBeDefined();
    const npcId = k.spawnModuleEntity(npcMod!, pos.x, pos.y, `${cx},${cy}`);
    // Talking to who lives by the river: they name the river (and its spring when standing at it).
    const reply = await k.talk(npcId, 'Come si chiama il fiume che passa qui?');
    expect(reply.say).toContain(river!.name);
    if (river!.spring && river!.spring[0] === cx && river!.spring[1] === cy) {
      expect(reply.say).toMatch(/sorgente/i);
    }
    // Narrator prompt mentions rivers and springs in world terms.
    expect(k.files['prompts/agents/narrator.md']).toMatch(/il fiume.*la sorgente/i);
    expect(sheetErrors(sheet)).toEqual([]);
    expect(rises(sheet)).toEqual([]);
    expect(onStart(sheet)).toEqual([]);
    expect(unequalFronts(sheet).unequal).toEqual([]);
  }, 120_000);
});
