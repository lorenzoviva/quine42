// T732 (ADR-0398, C10 of the chain of docs/design/catena-delle-scale.md §§ 6.3-6.4, 8.2): the Genesis of the nets and the kinds of net with
// the world on. The author's premises for every setting (the seed's module `world.nets`) and the seed's kinds of the three settings, each
// within its premises and proved on the ground; the Council's answer made a module by the kernel; an offline Genesis writes kinds that pass
// the proof; the director of the library and the Referente add one with the world on; `--rigenera reti`; the census. No paid call.

import { describe, expect, it } from 'vitest';
import { MockAiModels } from '../src/kernel/ai/mock';
import type { TextCall } from '../src/kernel/ai/models';
import { bundledFiles } from '../src/kernel/bundle';
import { CARD_MAKERS } from '../src/kernel/cards';
import { CENSUS } from '../src/kernel/coefficients';
import { Kernel } from '../src/kernel/kernel';
import { libraryDeficits, LIBRARY_GENRES, LIBRARY_TASKS, type LibraryState } from '../src/kernel/library';
import { LIAISON_TASKS } from '../src/kernel/agents/minds';
import { GENESIS_NETS, judgeNet, LIBRARY_NET_TASK, NET_DESIGN_TASK, NETS_GENESIS_TASK, roomFor } from '../src/kernel/agents/nets';
import { assembleNet, DEFAULT_NET_PREMISES, NET_PREMISES_PATH, netIdOf, netIdsOf, netModuleFiles, netPremisesErrors, netPremisesFieldErrors, netPremisesOf, seedAnswer } from '../src/kernel/netgenesis';
import { proveNet } from '../src/kernel/netproof';
import { memoryStore } from '../src/kernel/repo';
import { REGEN_MODES } from '../src/kernel/regenerate';
import { WORLD_THEMES } from '../src/kernel/themes';
import { netTypes } from '../src/kernel/worldnet';
import { parseArgs } from '../tools/generazione/genera';

const SETTINGS = ['aurora', 'neapolis', 'steampunk'] as const;
const premisesFile = () => JSON.parse(bundledFiles[NET_PREMISES_PATH]) as { netPremises: Record<string, unknown> };

/** Local models that say they are not offline (the Council is there for the world), and count what they are asked. */
class Online extends MockAiModels {
  readonly name = 'prova' as 'offline';
  calls: string[] = [];
  async text(call: TextCall): Promise<string> {
    this.calls.push(call.task);
    return super.text(call);
  }
}

/** The files of the seed with the setting said in universe.json. */
function withSetting(files: Record<string, string>, setting: string): Record<string, string> {
  const cfg = JSON.parse(files['universe.json']);
  return { ...files, 'universe.json': JSON.stringify({ ...cfg, setting }, null, 2) + '\n' };
}

describe('le premesse delle reti per ambientazione (T732)', () => {
  it('il modulo del seme world.nets regge il validatore, e ogni ambientazione ha le sue premesse coi suoi tipi', async () => {
    expect(netPremisesFieldErrors(premisesFile().netPremises)).toEqual([]);
    const k = await Kernel.boot({ files: bundledFiles, store: memoryStore(), ai: new MockAiModels() });
    expect(k.faults.list().filter((f) => f.key.includes('world.nets'))).toEqual([]);
    expect(k.validator.validateFile(NET_PREMISES_PATH, bundledFiles[NET_PREMISES_PATH])).toEqual([]);
    // The seed's module is data, not a kind of net: the seed has none, and a universe of before stays as it was.
    expect(netTypes(bundledFiles)).toEqual([]);
    expect(k.netsWorld()).toBe(false);
    for (const s of SETTINGS) {
      const p = netPremisesOf(bundledFiles, s);
      expect(p.own, s).toBe(true);
      expect(p.seed.length, s).toBeGreaterThan(0);
      expect(p.seed.length).toBeLessThanOrEqual(p.types);
    }
    // No rail in the medieval setting; rails, streets and a riverside walk in the modern one, and under its streets the sewers and
    // the underground railway (T735, ADR-0404), over them a power line (T740, ADR-0405).
    const aurora = netPremisesOf(bundledFiles, 'aurora');
    expect(aurora.strips).not.toContain('track');
    expect(aurora.routes).not.toContain('line');
    expect(aurora.levels).toEqual(['ground']);
    const neapolis = netPremisesOf(bundledFiles, 'neapolis');
    expect(neapolis.seed.map((n) => n.id)).toEqual(['net.rail', 'net.road', 'net.street', 'net.riverside', 'net.sewer', 'net.metro', 'net.power']);
    expect(neapolis.levels).toEqual(expect.arrayContaining(['under', 'deep', 'above']));
    expect(neapolis.seed.filter((n) => n.net.level === 'under' || n.net.level === 'deep').map((n) => [n.id, n.net.section, n.net.offset])).toEqual([['net.sewer', 'sewer', -7], ['net.metro', 'subway', -14]]);
    // A world of its own: the kernel's premises, no kind of the seed.
    expect(netPremisesOf(bundledFiles, 'astra')).toMatchObject({ own: false, seed: [] });
    expect(netPremisesOf(bundledFiles, undefined).types).toBe(DEFAULT_NET_PREMISES.types);
    expect(netPremisesOf({}, 'aurora').own).toBe(false);
  });

  it.each(SETTINGS)('i tipi del seme di %s stanno nelle loro premesse e reggono la prova sul suolo (otto semi, due rilievi)', (setting) => {
    const p = netPremisesOf(bundledFiles, setting);
    for (const s of p.seed) {
      expect(netPremisesErrors(p, s.net), s.id).toEqual([]);
      const proof = proveNet(s.id, s.name, s.net, { ctx: { nets: new Set(p.seed.map((x) => x.id)) } });
      expect(proof.errors, `${setting} ${s.id}`).toEqual([]);
      if (s.net.support !== 'field') expect(proof.measure.borders, `${setting} ${s.id}`).toBeGreaterThan(0);
      // What the local models answer is the seed's kind, made a module again by the kernel.
      expect(assembleNet(seedAnswer(s))).toEqual({ id: s.id, name: s.name, net: s.net });
    }
  }, 300_000);

  it('un tipo fuori dalle premesse torna col motivo; le premesse scritte male non reggono', () => {
    const aurora = netPremisesOf(bundledFiles, 'aurora');
    const rail = netPremisesOf(bundledFiles, 'neapolis').seed.find((s) => s.id === 'net.rail')!;
    const errors = netPremisesErrors(aurora, rail.net);
    expect(errors.some((e) => e.startsWith('net.route'))).toBe(true);
    expect(errors.some((e) => e.startsWith('net.section') && e.includes('track'))).toBe(true);
    expect(errors.some((e) => e.startsWith('net.station'))).toBe(true);
    expect(netPremisesErrors(aurora, { rank: 5, level: 'under', route: 'grid', section: 'tube', slope: 0.25 }).join(' ')).toMatch(/net\.level.*net\.section/);
    expect(netPremisesErrors(aurora, 'no')).toEqual(['net: un oggetto']);
    expect(netPremisesFieldErrors({})).not.toEqual([]);
    expect(netPremisesFieldErrors({ aurora: { types: 0, levels: [], routes: ['x'], strips: ['y'], seed: 'z' } }).length).toBeGreaterThanOrEqual(4);
    // A seed kind outside its own premises, or more kinds than the premises allow.
    const bad = { types: 1, levels: ['ground'], routes: ['wards'], strips: ['roadway', 'verge'], seed: [rail, rail] };
    expect(netPremisesFieldErrors({ x: bad }).join(' ')).toMatch(/due volte|più tipi/);
    expect(netPremisesFieldErrors({ x: { ...bad, types: 2, seed: [rail] } }).join(' ')).toMatch(/net\.route/);
  });

  it('la risposta del Concilio diventa un modulo del kernel: id semplice, nome del mondo, campi noti; il resto lo giudicano validatore e prova', () => {
    expect(netIdOf('Rail')).toBe('net.rail');
    expect(netIdOf('net.Strada Ferrata!')).toBe('net.strada-ferrata');
    expect(netIdOf('../../x')).toBe('net.x');
    expect(netIdOf('')).toBeUndefined();
    expect(netIdOf(7)).toBeUndefined();
    expect(assembleNet({ key: 'road', name: '' })).toBeUndefined();
    const s = assembleNet({ key: 'towpath', name: 'l’alzaia', rank: 4, route: 'bank', along: 'all', section: 'footpath', slope: 0.5, level: 'ground', bridge: 0 })!;
    expect(s).toEqual({ id: 'net.towpath', name: 'l’alzaia', net: { rank: 4, route: 'bank', support: 'field', along: 'all', section: 'footpath', slope: 0.5, works: { bridge: 0 } } });
    const files = netModuleFiles(s, 'genesi');
    expect(Object.keys(files)).toEqual(['modules/net.towpath/manifest.json']);
    expect(JSON.parse(files['modules/net.towpath/manifest.json'])).toMatchObject({ id: 'net.towpath', kind: 'data', origin: 'genesi', net: s.net });
    expect(netIdsOf({ ...files, 'modules/net.x/routes/a.xml': '' })).toEqual(['net.towpath']);
    // The judge: a kind the world has, another route than the one asked, a name that tells of the game, a kind outside the premises.
    const p = netPremisesOf(bundledFiles, 'neapolis');
    const road = p.seed.find((x) => x.id === 'net.road')!;
    expect(judgeNet(road, { premises: p, have: [{ id: 'net.road', name: 'x' }] }).errors[0]).toMatch(/già/);
    expect(judgeNet(road, { premises: p, have: [], route: 'grid' }).errors[0]).toMatch(/grid/);
    expect(judgeNet({ ...road, name: 'la strada della simulazione' }, { premises: p, have: [] }).errors.join(' ')).toMatch(/non è del mondo/);
    expect(judgeNet(p.seed.find((x) => x.id === 'net.rail')!, { premises: netPremisesOf(bundledFiles, 'aurora'), have: [] }).errors.join(' ')).toMatch(/net\.section/);
    expect(judgeNet(road, { premises: p, have: [] })).toMatchObject({ errors: [] });
    // How many a request may still write.
    expect(roomFor({ task: NETS_GENESIS_TASK, premises: p, have: [] })).toBe(GENESIS_NETS);
    expect(roomFor({ task: LIBRARY_NET_TASK, premises: p, have: [] })).toBe(1);
    expect(roomFor({ task: NET_DESIGN_TASK, premises: { ...p, types: 2 }, have: [{ id: 'a', name: 'a' }, { id: 'b', name: 'b' }] })).toBe(0);
  });

  it('il censimento: la Genesi senza manopola, la libreria con quella dei luoghi e il tetto dei contenuti, il Referente con lo studio; le carte; il genere del direttore; --rigenera reti', () => {
    expect(CENSUS.find((c) => c.compito === NETS_GENESIS_TASK)).toMatchObject({ agente: 'cartographer', modo: 'non regolabile' });
    expect(CENSUS.find((c) => c.compito === LIBRARY_NET_TASK)).toMatchObject({ agente: 'cartographer', modo: 'diretta', coefficiente: 'chunks', tetto: 'newContentsPerHour' });
    expect(CENSUS.find((c) => c.compito === NET_DESIGN_TASK)).toMatchObject({ agente: 'cartographer', modo: 'diretta', coefficiente: 'studio' });
    expect(CARD_MAKERS['genesis.cast']).toContain(NETS_GENESIS_TASK);
    expect(CARD_MAKERS[LIBRARY_NET_TASK]).toEqual([LIBRARY_NET_TASK]);
    expect(LIBRARY_GENRES).toContain('nets');
    expect(LIBRARY_TASKS.nets).toBe(LIBRARY_NET_TASK);
    expect(LIAISON_TASKS).toContain('net');
    expect(REGEN_MODES).toContain('reti');
    expect(parseArgs(['vecchio', '--rigenera', 'reti'], 'H:/x')).toMatchObject({ rigenera: 'reti', name: 'vecchio' });
    // A land near a wanderer asks for a route the world lacks; one far away does not.
    const base: LibraryState = { wanderers: [[0, 0]], lands: [], regions: 0, rolesUsed: [], roleInteriors: [], furniture: false, structures: {}, kinds: 0, kindsWanted: 0, items: 0, itemsWanted: 0, session: false, promises: [] };
    const d = libraryDeficits({ ...base, netsLacking: [{ route: 'grid', distance: 2 }, { route: 'wards', distance: 40 }] });
    expect(d.filter((x) => x.genre === 'nets').map((x) => x.key)).toEqual(['nets:grid']);
    expect(libraryDeficits({ ...base, netsLacking: [{ route: 'wards', distance: 40 }] }, Infinity).some((x) => x.key === 'nets:wards')).toBe(true);
  });
});

describe('la Genesi delle reti e i tipi a mondo acceso (T732)', () => {
  it('una Genesi offline del medievale scrive i tipi della sua ambientazione, che reggono validatore e prova; la rigenerazione non ne riscrive', async () => {
    const theme = WORLD_THEMES.find((t) => t.id === 'medievale')!;
    const k = await Kernel.boot({ files: bundledFiles, store: memoryStore(), ai: new MockAiModels() });
    expect(await k.runGenesis(theme.text)).toBe(true);
    expect(k.netsSetting()).toBe('aurora');
    const ids = netIdsOf(k.repo.working);
    expect(ids).toEqual(['net.riverside', 'net.road']);
    for (const id of ids) {
      const text = k.repo.working[`modules/${id}/manifest.json`];
      expect(k.validator.validateFile(`modules/${id}/manifest.json`, text)).toEqual([]);
      const man = JSON.parse(text);
      expect(man.origin).toBe('genesi');
      expect(netPremisesErrors(netPremisesOf(bundledFiles, 'aurora'), man.net)).toEqual([]);
      expect(proveNet(id, man.name, man.net).errors, id).toEqual([]);
    }
    expect(k.netKinds().map((t) => t.id).sort()).toEqual(ids);
    expect(k.faults.list()).toEqual([]);
    // In the genesis commit, and nothing more to write: the world has its kinds.
    expect(k.repo.log()[0]?.message ?? '').toMatch(/genesi/);
    expect(await k.regenerateNets()).toMatchObject({ written: [] });
  }, 300_000);

  it('una Genesi di un mondo che non ha le premesse della sua ambientazione non scrive reti', async () => {
    const theme = WORLD_THEMES.find((t) => t.id === 'western')!;
    const k = await Kernel.boot({ files: bundledFiles, store: memoryStore(), ai: new MockAiModels() });
    expect(await k.runGenesis(theme.text)).toBe(true);
    expect(netIdsOf(k.repo.working)).toEqual([]);
    expect(k.netsWorld()).toBe(false);
  }, 300_000);

  it('il direttore della libreria chiede la strada maestra e le vie che un abitato vicino chiede; il Referente traccia la ferrovia del master; --rigenera reti su un universo di prima', async () => {
    const ai = new Online();
    const k = await Kernel.boot({ files: withSetting(bundledFiles, 'neapolis'), store: memoryStore(), ai });
    expect(k.netsSetting()).toBe('neapolis');
    // The start is a settled place: the world lacks its high road.
    const lacking = k.libraryState().netsLacking ?? [];
    expect(lacking.map((n) => n.route)).toContain('wards');
    const wards = libraryDeficits(k.libraryState()).find((d) => d.key === 'nets:wards')!;
    expect(wards).toBeDefined();
    expect(k.enriching.askable(wards)).toBe(true);
    expect(await k.enrich(wards)).toBe(true);
    expect(ai.calls).toContain(LIBRARY_NET_TASK);
    expect(k.netKinds().map((t) => t.id)).toContain('net.road');
    expect(JSON.parse(k.repo.working['modules/net.road/manifest.json']).origin).toBe('cartografo');
    expect(k.libraryState().netsLacking?.some((n) => n.route === 'wards') ?? false).toBe(false);
    // The master asks the Referente for a railway: the Cartographer writes it, one commit of the Council.
    const said = await k.talkToAgent('liaison', 'tracciate una ferrovia fra le città');
    expect(said.forged).toMatch(/Nasce «la ferrovia»/);
    expect(ai.calls).toContain(NET_DESIGN_TASK);
    expect(k.netKinds().map((t) => t.id)).toContain('net.rail');
    expect(k.repo.log()[0]?.message).toMatch(/la rete «la ferrovia»/);
    // Asked again: the world has it, the Cartographer writes another or nothing; never the same twice.
    const again = await k.addNetKind(NET_DESIGN_TASK, 'una ferrovia', 'line');
    expect(again.ok).toBe(false);
    // A universe of before: --rigenera reti writes the rest of the setting's kinds within the premises.
    const r = await k.regenerateNets();
    expect(r.written.length).toBeGreaterThan(0);
    expect(k.netKinds().length).toBeLessThanOrEqual(netPremisesOf(bundledFiles, 'neapolis').types);
  }, 300_000);
});
