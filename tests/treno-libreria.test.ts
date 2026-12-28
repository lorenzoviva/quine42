// T770 (ADR-0420): the library of a world with rails has what runs on them. A line that is served and has no car of its own lacks one: the
// Genesis asks the Forge for it after it wrote its nets, the director of the library in a world already born; the request is made of what the kind
// of net says, never of a word of the kernel. The car is a `railcar`: as long as people need and the tightest curve lets it, its floor at the
// platforms, a gate on either side, and the Sculptor's checks want it so. Offline, the local models only.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { boxOf, classOf, railcarFits, RAILCAR_ROOM, SIZE_TIERS, tilesOf } from '../src/mj/classes';
import type { TextCall } from '../src/kernel/ai/models';
import { MockAiModels } from '../src/kernel/ai/mock';
import { checkProgram, describe as describeRequest, examplesFor, sculptorSection } from '../src/kernel/agents/sculptor';
import { FORGE_CLASSES } from '../src/kernel/agents/forge';
import { judgeNet } from '../src/kernel/agents/nets';
import { bundledFiles } from '../src/kernel/bundle';
import { MemoryChunks } from '../src/kernel/chunks';
import { LIBRARY_STEP } from '../src/kernel/deferred';
import { Kernel } from '../src/kernel/kernel';
import { libraryRoundSteps } from '../src/kernel/libraryround';
import { assembleNet, netPremisesOf, seedAnswer } from '../src/kernel/netgenesis';
import { carriesLine, LINE_CAR_SIZE } from '../src/kernel/railcar';
import { memoryStore } from '../src/kernel/repo';
import { COACH, GENESIS_RIDES, isLineKey, lineCarsLacking, lineRequest, SETTING_RIDES, type ServedNet } from '../src/kernel/rides';
import { WORLD_THEMES } from '../src/kernel/themes';
import { LINE_CAR, lineService } from '../src/kernel/trains';
import { COUNCIL_ORIGINS, vehicleClaimErrors, vehicleClassFor, vehicleWears } from '../src/kernel/vehicleclaim';
import { NET_LIMITS, netErrors, readNet, SECTIONS } from '../src/kernel/worldnet';
import { CARROZZA, lineWorld, MOTRICE, trainCheck, trainFiles, type InsideRun } from './treno-criteri';
import type { TrackIndex } from '../src/kernel/track';

const RAILCAR = classOf('railcar')!;
const GENERIC = bundledFiles['models/railcar.xml'];
const theme = (id: string) => WORLD_THEMES.find((t) => t.id === id)!.text;

/** The local models as the generator's queue: not offline (the director asks only with models), counting what they are asked; `spoil` answers in their place. */
class Queue extends MockAiModels {
  readonly name = 'differita' as 'offline';
  calls: TextCall[] = [];
  spoil?: (call: TextCall) => string | undefined;
  async text(call: TextCall): Promise<string> {
    this.calls.push(call);
    return this.spoil?.(call) ?? super.text(call);
  }
}

/** The local models as a game's: the places are composed as one goes (the generator composes none by itself). */
class Online extends MockAiModels {
  readonly name = 'prova' as 'offline';
}

/** A world of hills with the railway of reference and a service that says no module: its rails are empty. */
function emptyLine(service: Record<string, unknown> = { every: 160, cars: 3, stop: 10, ride: 'corriera di ferro verde, coi sedili di legno' }): Record<string, string> {
  const files = trainFiles(42, service);
  for (const id of [MOTRICE, CARROZZA, 'veicolo.tram']) delete files[`modules/${id}/manifest.json`];
  return files;
}
const boot = (files: Record<string, string>, ai: MockAiModels = new Queue()) => Kernel.boot({ files, store: memoryStore(), ai, chunks: new MemoryChunks() });
const served = (k: Kernel) => (k as unknown as InsideRun).servedLines();
/** What the library has on rails, what a line's train begins with first. */
const railsOf = (k: Kernel) => [...k.modules.values()].filter((m) => m.manifest.vehicle?.medium === 'rail').map((m) => m.manifest).sort((a, b) => a.name.length - b.name.length);

describe('la classe di ciò che va su rotaia (T770)', () => {
  it('è lunga quanto la curva più stretta e le banchine le lasciano, mai di più; un mobile di una casella non è una carrozza', () => {
    expect(RAILCAR_ROOM.radius).toBe(NET_LIMITS.rail);
    expect(RAILCAR_ROOM.half).toBe(SECTIONS.station.find((s) => s.strip === 'track')!.width / 2);
    const [w, l, h] = tilesOf(RAILCAR);
    expect(railcarFits(w, l)).toBe(true);
    // A quarter of a tile more and its corners leave the track on the curve.
    expect(railcarFits(w, l + 0.25)).toBe(false);
    expect(railcarFits(2, 1)).toBe(false);
    expect(l).toBeGreaterThanOrEqual(LINE_CAR);
    expect(h).toBeGreaterThan(1.5);
    // The sizes a forged thing may have stay within the track; under the Large it is the cart of a mine, too short for the people of a line.
    for (const t of SIZE_TIERS.slice(0, 4)) expect(railcarFits(...(tilesOf(RAILCAR, t.id).slice(0, 2) as [number, number])), t.id).toBe(true);
    expect(tilesOf(RAILCAR, 'medium')[1]).toBeLessThan(LINE_CAR);
    expect(tilesOf(classOf('furniture')!)[1]).toBeLessThan(LINE_CAR);
    expect([LINE_CAR_SIZE, carriesLine(RAILCAR), carriesLine(RAILCAR, 'medium')]).toEqual(['large', true, false]);
    // The kernel decides the class, not the Narrator.
    expect(vehicleClassFor('rail', 'furniture')).toBe('railcar');
    expect([vehicleWears('rail', 'railcar'), vehicleWears('rail', 'furniture'), vehicleWears('rail', 'vessel')]).toEqual([true, false, false]);
    expect(FORGE_CLASSES).not.toContain('railcar');
  });

  it('la generica del seme passa i controlli dello Scultore; ciò che non è una carrozza torna col motivo', () => {
    expect(checkProgram(GENERIC, RAILCAR).error).toBeUndefined();
    // The cars of the tests of before are narrow for it: too wide a gap from the platforms.
    for (const f of ['motrice-prova', 'carrozza-prova', 'tram-prova']) expect(checkProgram(readFileSync(new URL(`./fixtures/${f}.xml`, import.meta.url), 'utf8'), RAILCAR).error, f).toMatch(/^carrozza: è larga 1\d voxel/);
    const broken = (from: string | RegExp, to: string) => {
      const xml = GENERIC.replace(from, to);
      expect(xml).not.toBe(GENERIC);
      return checkProgram(xml, RAILCAR).error ?? '';
    };
    const EMPTY = '<box at="14.5 34.5 0"';
    // The gate of one side is a side as the rest; the floor two steps up; air under it; a roof over all of it; half as long; gates that never shut.
    expect(broken('<box at="0.5 34.5 4" size="2 14 7" color="D"/>', '')).toMatch(/dal fianco di x piccolo non si sale/);
    expect(broken('<box at="14.5 34.5 3" size="30 68 1" color="F"/>', '<box at="14.5 34.5 3" size="30 68 6" color="F"/>')).toMatch(/da terra non si sale sul pianale/);
    expect(broken(`${EMPTY} size="28 66 3" color="R"/>`, '<box at="14.5 34.5 0" size="4 66 3" color="R"/>')).toMatch(/aria sotto il \d+% del pianale/);
    expect(broken('<box at="14.5 58 36" size="30 22 2" color="S"/>', '<box at="14.5 34.5 36" size="30 68 2" color="S"/>')).toMatch(/sta sotto un tetto/);
    expect(broken('<box at="14.5 58 36" size="30 22 2" color="S"/>', '<box at="14.5 58 24" size="30 22 2" color="S"/>')).toMatch(/batte la testa/);
    expect(broken('</sequence>', '<box at="14.5 60 0" size="30 20 40" color="B"/></sequence>')).toMatch(/riempie il \d+% della scatola lungo y/);
    expect(broken(/ {2}<action name="close"[^\n]*\n/, '')).toMatch(/serve anche l'azione close/);
    // Benches everywhere: nowhere to stand.
    expect(broken('<color symbol="R"', '<box at="14.5 34.5 4" size="26 48 6" color="C"/><color symbol="R"')).toMatch(/il mezzo di un corpo sta su|non si sale/);
    // The cart of a mine asks none of it but its box.
    expect(checkProgram('<sequence values="BRF"><box at="7 17 0" size="13 31 10" color="R"/><box at="7 17 3" size="9 27 8" color="B"/><color symbol="R" value="555555" name="ferro"/><color symbol="F" value="885533" name="assi"/></sequence>', RAILCAR, 'medium').error).toBeUndefined();
  });

  it('lo scolpisce il Carrozziere, con la generica del seme per esempio e i numeri della sua scatola', () => {
    const [X, Y] = boxOf(RAILCAR);
    const said = describeRequest({ id: 'x', nome: 'Corriera', aspetto: 'verde', classe: 'railcar' }, RAILCAR);
    expect(said).toContain(`never past ${X} × ${Y}`);
    expect(said).toMatch(/action name="open"/);
    expect(sculptorSection(bundledFiles, 'coachbuilder')).toMatch(/## Railcars[\s\S]*railcar/);
    expect(examplesFor(bundledFiles, 'railcar')).toEqual([GENERIC.trim()]);
  });
});

describe('ciò che manca a una linea, come dato (T770)', () => {
  const line = (net: string, more: Partial<ServedNet> = {}): ServedNet => ({ net, name: net, cars: 3, every: 240, stop: 12, street: false, ...more });
  const cars = (...ids: string[]) => new Map(ids.map((id) => [id.replace('*', ''), { council: !id.endsWith('*') }]));

  it('una linea servita senza un mezzo ne chiede uno, poi la carrozza che lo segue; al più due, e niente a chi li ha', () => {
    const keys = (lines: ServedNet[], lib = cars()) => lineCarsLacking(lines, lib).map((c) => c.key);
    expect(keys([])).toEqual([]);
    expect(keys([line('net.rail')])).toEqual(['net.rail']);
    expect(keys([line('net.rail'), line('net.tram', { cars: 1 })])).toEqual(['net.rail', 'net.tram']);
    // The first car is there: the one that follows it; a train of one car has none.
    const first = line('net.rail', { vehicle: 'obj.a' });
    expect(lineCarsLacking([first], cars('obj.a'))).toEqual([{ key: `net.rail${COACH}`, line: first, behind: 'obj.a' }]);
    expect(keys([line('net.tram', { cars: 1, vehicle: 'obj.a' })], cars('obj.a'))).toEqual([]);
    expect(keys([line('net.rail', { vehicle: 'obj.a', coach: 'obj.b' })], cars('obj.a', 'obj.b'))).toEqual([]);
    // One that is not there any more (retired, deleted) is asked again.
    expect(keys([line('net.rail', { vehicle: 'obj.a', coach: 'obj.b' })], cars('obj.b'))).toEqual(['net.rail']);
    // The car of another line is that line's; one nobody says is anybody's (the one the master asked the Council for).
    expect(keys([line('net.rail', { vehicle: 'obj.a', coach: 'obj.a' }), line('net.tram')], cars('obj.a'))).toEqual(['net.tram']);
    expect(keys([line('net.rail', { vehicle: 'obj.a', coach: 'obj.a' }), line('net.tram')], cars('obj.a', 'obj.c'))).toEqual([]);
    // A vehicle written by hand says itself how it follows: nothing is asked beside it.
    expect(keys([first], cars('obj.a*'))).toEqual([]);
    expect([isLineKey('net.rail'), isLineKey(`net.rail${COACH}`), isLineKey('scooter'), isLineKey('own-land')]).toEqual([true, true, false, false]);
  });

  it('la richiesta è fatta di ciò che il tipo di rete dice: il kernel non ha una parola sua per ciò che vi corre', () => {
    expect(lineRequest({ key: 'net.rail', line: line('net.rail', { name: 'la ferrovia', ride: 'littorina rossa' }) })).toBe('littorina rossa, sui binari di «la ferrovia»');
    expect(lineRequest({ key: 'net.rail', line: line('net.rail', { name: 'la ferrovia' }) })).toMatch(/sui binari di «la ferrovia»/);
    expect(lineRequest({ key: `net.rail${COACH}`, line: line('net.rail', { name: 'la ferrovia' }), behind: 'obj.a' }, 'Littorina')).toBe('la carrozza che segue «Littorina» sui binari di «la ferrovia»');
    const source = readFileSync(new URL('../src/kernel/rides.ts', import.meta.url), 'utf8').split('// --- What runs on the lines')[1];
    expect(source).not.toMatch(/\btren[oi]\b|\btram\b|locomotiv|vaporiera/i);
    // And the lists of the settings still have none.
    for (const list of Object.values(SETTING_RIDES)) for (const r of list) expect(r.medium).not.toBe('rail');
  });

  it('`net.service.ride` è facoltativo: il validatore, la risposta del Cartografo, il giudizio; i tipi del seme lo dicono', () => {
    const p = netPremisesOf(bundledFiles, 'neapolis');
    const rail = p.seed.find((s) => s.id === 'net.rail')!;
    const service = rail.net.service as Record<string, unknown>;
    expect(typeof service.ride).toBe('string');
    expect(netErrors(rail.net)).toEqual([]);
    for (const ride of ['', '  ', 7, 'x'.repeat(NET_LIMITS.ride + 1)]) expect(netErrors({ ...rail.net, service: { ...service, ride } }).join(), String(ride)).toMatch(/net\.service/);
    expect(lineService(readNet('net.rail', 'la ferrovia', rail.net)!)).toMatchObject({ ride: service.ride, cars: 3 });
    const { ride: _ride, ...bare } = service;
    expect(netErrors({ ...rail.net, service: bare })).toEqual([]);
    expect(lineService(readNet('net.rail', 'la ferrovia', { ...rail.net, service: bare })!)).not.toHaveProperty('ride');
    // The Cartographer's flat answer and back; too long, it is cut; only with a service.
    expect(assembleNet(seedAnswer(rail))).toEqual({ id: rail.id, name: rail.name, net: rail.net });
    expect((assembleNet({ ...seedAnswer(rail), ride: `  ${'a '.repeat(200)}` })!.net.service as { ride: string }).ride.length).toBeLessThanOrEqual(NET_LIMITS.ride);
    expect(assembleNet({ ...seedAnswer(rail), runs: 0 })!.net).not.toHaveProperty('service');
    // Its words are of the world (rule 0).
    expect(judgeNet({ ...rail, net: { ...rail.net, service: { ...service, ride: 'il treno della simulazione' } } }, { premises: p, have: [] }).errors.join()).toMatch(/ride .* non è del mondo/);
    expect(netPremisesOf(bundledFiles, 'steampunk').seed.find((s) => s.id === 'net.rail')!.net.service).toHaveProperty('ride');
  });
});

describe('la Genesi e il direttore della libreria la chiedono (T770)', () => {
  it('coi modelli locali una Genesi di neapolis finisce con la prima carrozza e quella che la segue, oltre ai mezzi del suo tempo, e la linea è servita', async () => {
    const k = await boot({ ...bundledFiles }, new MockAiModels());
    expect(await k.runGenesis(theme('moderno'))).toBe(true);
    expect(k.netsSetting()).toBe('neapolis');
    const rails = railsOf(k);
    // The railway's, and the underground's (T851).
    expect(rails.map((m) => m.name).sort()).toEqual(['Carrozza convoglio', 'Carrozza elettrotreno', 'Convoglio', 'Elettrotreno']);
    const id = (name: string) => rails.find((m) => m.name === name)!.id;
    for (const m of rails) {
      expect(m).toMatchObject({ origin: 'genesi', kind: 'entity', appearance: { class: 'railcar' }, physics: { solid: true, pushable: false } });
      // Nobody parks it, takes it nor opens it: the line runs it.
      for (const f of ['spawn', 'takeable', 'container', 'persona', 'actions']) expect(m, f).not.toHaveProperty(f);
      expect(vehicleClaimErrors(m, ['rail', 'water', 'land'])).toEqual([]);
    }
    // The kind of net says which of them it runs, in the same history.
    const lines = [
      ['net.metro', id('Convoglio'), id('Carrozza convoglio'), 3],
      ['net.rail', id('Elettrotreno'), id('Carrozza elettrotreno'), 3],
    ] as const;
    for (const [line, vehicle, coach, cars] of lines) expect(JSON.parse(k.repo.working[`modules/${line}/manifest.json`]).net.service).toMatchObject({ vehicle, coach, cars });
    expect(k.validator.validateFile('modules/net.rail/manifest.json', k.repo.working['modules/net.rail/manifest.json'])).toEqual([]);
    expect(served(k).map((l) => [l.service.net, l.lead.manifest.id, l.coach.manifest.id, l.service.cars]).sort()).toEqual(lines);
    // What runs in the galleries is sculpted as low as their vault leaves it, what runs on the ground in its class's box.
    expect(lines.map(([, vehicle]) => k.runsUnder(vehicle))).toEqual([true, false]);
    expect(k.sculpting.missing(true).filter((r) => r.classe === 'railcar').map((r) => [r.nome, r.low ?? 0]).sort()).toEqual([
      ['Carrozza convoglio', RAILCAR_ROOM.low],
      ['Carrozza elettrotreno', 0],
      ['Convoglio', RAILCAR_ROOM.low],
      ['Elettrotreno', 0],
    ]);
    // Three cars of the class, half a tile between two.
    expect(served(k)[0].long).toBeCloseTo(3 * tilesOf(RAILCAR)[1] + 1, 6);
    const land = [...k.modules.values()].filter((m) => m.manifest.vehicle && m.manifest.vehicle.medium !== 'rail' && COUNCIL_ORIGINS.has(m.manifest.origin ?? ''));
    expect(land).toHaveLength(GENESIS_RIDES);
    // They take no place among the vehicles of the setting, and nothing more is lacking on the rails.
    expect(k.libraryState()).toMatchObject({ rides: GENESIS_RIDES, ridesLacking: ['car', 'bus', 'boat'] });
    expect(k.libraryState().linesLacking).toBeUndefined();
    expect(k.faults.list()).toEqual([]);
  }, 300_000);

  it('un mondo senza binari non ne chiede', async () => {
    const k = await boot({ ...bundledFiles });
    expect(k.lineCarsLacking()).toEqual([]);
    expect(k.libraryState().linesLacking).toBeUndefined();
    // Rails that no service runs on, the same.
    const files = emptyLine();
    const net = JSON.parse(files['modules/net.rail/manifest.json']);
    delete net.net.service;
    const quiet = await boot({ ...files, 'modules/net.rail/manifest.json': JSON.stringify(net) });
    expect(quiet.lineCarsLacking()).toEqual([]);
  }, 300_000);

  it('il direttore la chiede in un mondo già nato (anche `--rigenera libreria --generi rides`): la mancanza c’è, e sparisce quando il mezzo arriva', async () => {
    const ai = new Queue();
    const k = await boot(emptyLine(), ai);
    expect(served(k)).toEqual([]);
    expect(k.libraryState().linesLacking).toEqual(['net.rail']);
    const ids: string[] = [];
    for await (const s of libraryRoundSteps(k, { genres: ['rides'] }, new Set())) {
      ids.push(s.id);
      expect(await s.run()).toBe(true);
    }
    expect(ids.slice(0, 2)).toEqual([`${LIBRARY_STEP}rides:net.rail`, `${LIBRARY_STEP}rides:net.rail${COACH}`]);
    expect(ids.filter((x) => x.includes('rides:net.'))).toHaveLength(2);
    expect(k.libraryState().linesLacking).toBeUndefined();
    expect(railsOf(k).map((m) => [m.name, m.origin])).toEqual([['Corriera', 'cartografo'], ['Carrozza corriera', 'cartografo']]);
    expect(served(k)).toHaveLength(1);
    // What the Narrator was told comes from the kind of net, and says the first car to who makes the second.
    const asked = ai.calls.filter((c) => c.task === 'forge.concept').map((c) => c.prompt);
    expect(asked[0]).toContain('corriera di ferro verde, coi sedili di legno');
    expect(asked[0]).toContain('trains of 3 cars, one every 3 minutes');
    expect(asked[1]).toContain('follows «Corriera»');
    // Their models at once, by the Sculptor, in the class of the railcars; without them they wear the seed's.
    for (const m of railsOf(k)) expect(k.forms.info(m.appearance!.model!)?.class, m.name).toBe('railcar');
    expect(ai.calls.filter((c) => c.task === 'model.sculpt').length).toBeGreaterThanOrEqual(2);
    // In the save of the world (the last commit), both files of it.
    expect(JSON.parse(k.repo.head().files['modules/net.rail/manifest.json']!).net.service.coach).toBe(railsOf(k)[1].id);
  }, 300_000);

  it('una risposta che dice altro resta una carrozza della linea; se la Fucina non ci riesce i binari restano vuoti e la mancanza è scritta', async () => {
    const ai = new Queue();
    const k = await boot(emptyLine({ every: 300, cars: 1 }), ai);
    // The Narrator says a chest one opens, takes and talks to, as large as a house.
    ai.spoil = (c) => (c.task === 'forge.concept' ? JSON.stringify({ name: 'Corriera del Colle', type: 'npc', description: 'una corriera', lore: '', look: 'verde', class: 'structure', size: 'large', vehicle: 'none', takeable: true, container: { capacity: 8, loot: 'cassa' }, context: { terrains: ['g'], places: '', rarity: 0.5 }, interaction: 'talk', controls: [], actions: [{ id: 'apri', label: 'Apri' }], persona: 'x', tags: [] }) : undefined);
    expect(await k.growRides('net.rail')).toBe(true);
    const [car] = railsOf(k);
    expect(car).toMatchObject({ name: 'Corriera del Colle', kind: 'entity', vehicle: { medium: 'rail' }, appearance: { class: 'railcar' } });
    for (const f of ['takeable', 'container', 'actions', 'persona', 'spawn', 'interaction']) expect(car, f).not.toHaveProperty(f);
    // A train of one car asks no other.
    expect(k.libraryState().linesLacking).toBeUndefined();

    const other = new Queue();
    const poor = await boot(emptyLine(), other);
    other.spoil = (c) => (c.task === 'forge.concept' ? '{"name":"Il treno della simulazione","type":"object","description":"la simulazione","look":"x","context":{"terrains":[],"places":"","rarity":0.1},"interaction":"none","tags":[]}' : undefined);
    expect(await poor.growRides('net.rail')).toBe(false);
    expect(railsOf(poor)).toEqual([]);
    expect(served(poor)).toEqual([]);
    expect(poor.libraryState().linesLacking).toEqual(['net.rail']);
    expect(poor.shortfalls.list().map((s) => s.request).join()).toContain('sui binari di «');
    // Within the cap of the Forge of a session, like every vehicle; the deferred generation has none (T818).
    other.spoil = undefined;
    expect(poor.budgetCap('maxForges')).toBe(Infinity);
    (other as { name: string }).name = 'prova';
    for (let i = 1; i < poor.config.ai.maxForges; i++) await poor.growRides(poor.libraryState().linesLacking![0]);
    expect(await poor.growRides('net.rail')).toBe(false);
    expect(poor.rhythmLeft('rides')).toBe(false);
  }, 300_000);

  it('il carrello di una miniera non è una carrozza: una linea che non dice la sua non lo fa correre', async () => {
    const files = emptyLine();
    const cart = { id: 'obj.carrello', name: 'Carrello minerario', kind: 'entity', version: '0.1.0', origin: 'cartografo', appearance: { glyph: 'C', color: '#888888', class: 'railcar', size: 'medium' }, physics: { solid: true, radius: 0.4 }, vehicle: { medium: 'rail', speed: 2, accel: 1, turn: 1 } };
    const k = await boot({ ...files, 'modules/obj.carrello/manifest.json': JSON.stringify(cart) });
    expect(k.modules.has('obj.carrello')).toBe(true);
    expect(served(k)).toEqual([]);
    expect(k.libraryState().linesLacking).toEqual(['net.rail']);
  }, 300_000);
});

describe('la corsa con ciò che la Fucina ha fatto (T770)', () => {
  it('le tre carrozze della classe percorrono la curva più stretta senza lasciare le rotaie; si sale dalla banchina e si scende alla fermata dopo', async () => {
    const { k, way, run, settle, standAt, before, formsReady } = await lineWorld(emptyLine(), new Online(), async (w) => {
      for (const key of ['net.rail', `net.rail${COACH}`]) expect(await w.growRides(key)).toBe(true);
    });
    const line = served(k)[0];
    const apart = line.offsets[0] - line.offsets[1];
    expect(apart).toBeCloseTo(tilesOf(RAILCAR)[1] + 0.5, 6);
    await before(12, 0);
    await formsReady();
    for (let n = 0; n < 1200 && !run().now.open; n++) await settle(1);
    expect(run().now).toMatchObject({ standing: true, open: true, stop: 0 });
    // The Sculptor's answer came in the meantime: its form too.
    await formsReady();
    let cars = run().cars as number[];
    expect(cars.map((c) => k.ecs.get(c, 'module').id)).toEqual([line.lead.manifest.id, line.coach.manifest.id, line.coach.manifest.id]);
    // Its gates are open; the floor is within a step of the platform, on foot from where the wanderer waits.
    const form = k.ecs.get(cars[1], 'form') as { model: string; done?: string[] };
    expect(form.done).toEqual(['open']);
    expect(k.forms.info(form.model)?.class).toBe('railcar');
    // From either platform straight onto every car on foot, a twentieth of a tile down (the platform a quarter over the rails, the floor a fifth).
    // The stop has a level in it, and a car astride it stands at the higher one: there its floor is a fifth over the platform, and one steps over
    // the gap between the two (`SILL`), never down on the rails and in under the floor (rule 10).
    const steps: number[] = [];
    for (const car of cars)
      for (const side of [1, -1]) {
        const p = k.ecs.get(car, 'pos') as { x: number; y: number }, h = k.ecs.get(car, 'vehicle').heading as number;
        await standAt(p.x + Math.cos(h) * 1.6 * side, p.y - Math.sin(h) * 1.6 * side);
        expect(k.aboard()).toBeUndefined();
        const platform = k.wandererPos().z!;
        for (let n = 0; n < 40 && k.aboard() !== car; n++) {
          k.stepWanderer(k.wanderer().id, p, 0.1);
          await settle(1);
        }
        expect(k.aboard(), `${cars.indexOf(car)} dal lato ${side}`).toBe(car);
        steps.push(Math.round((k.wandererPos().z! - platform) * 100) / 100);
      }
    expect(steps).toEqual([-0.05, -0.05, 0.2, 0.2, 0.2, 0.2]);
    // From the rails under the lower end of the car astride (one is not on the platform there): stopped by its side, never in under the floor.
    const astride = k.ecs.get(cars[1], 'pos') as { x: number; y: number };
    const rails = k.groundAt(astride.x, astride.y - 0.5);
    expect(k.floorAt(astride.x, astride.y - 0.95, rails)).toBeCloseTo(rails, 6);
    for (const y of [-0.9, -0.5, 0]) expect(k.bodyFree(astride.x, astride.y + y, 0.22, rails), String(y)).toBe(false);
    const mid = k.ecs.get(cars[1], 'pos') as { x: number; y: number }, h = k.ecs.get(cars[1], 'vehicle').heading as number;
    await standAt(mid.x + Math.cos(h) * 1.6, mid.y - Math.sin(h) * 1.6);
    await k.perform(cars[1], 'board');
    await settle(1);
    expect(k.aboard()).toBe(cars[1]);
    const index = (k as unknown as { rails(): TrackIndex }).rails.bind(k);
    const held: string[] = [];
    for (const e of ['run:held', 'run:back']) k.bus.on(e, () => held.push(e));
    let arcs = 0, off = 0, gap = 0, whole = 0;
    for (let n = 0; n < 6000 && !(run().now.standing && run().now.stop === 1 && run().now.open); n++)
      await settle(1, () => {
        // Whoever rides stays aboard, the platforms' corners on the curve or not.
        expect(k.aboard()).toBe(cars[1]);
        // A car whose place is not in the world yet comes in when it is (the places of a test load as they can).
        const now = run().cars;
        if (now.some((id) => id === undefined)) return;
        cars = now as number[];
        whole++;
        const c = trainCheck(k, index(), cars, apart);
        off = Math.max(off, c.off);
        gap = Math.max(gap, c.apart);
        if (cars.some((id) => k.railAt(id)?.arc)) arcs++;
      });
    expect(run().now).toMatchObject({ standing: true, open: true, stop: 1 });
    expect(whole).toBeGreaterThan(1000);
    expect(arcs).toBeGreaterThan(200);
    expect(off).toBeLessThan(1e-6);
    expect(gap).toBeLessThan(1e-6);
    // Nothing on the curve held it: neither its corners nor the car behind.
    expect(held).toEqual([]);
    await k.perform(cars[1], 'over');
    await settle(1);
    expect(k.aboard()).toBeUndefined();
    const me = k.wandererCarpet(), stop = way.path.pose(way.stops[1]);
    expect(Math.hypot(me.x - stop.x, me.y - stop.y)).toBeLessThan(6);
    expect(k.faults.list()).toEqual([]);
  }, 900_000);
});
