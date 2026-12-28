// The great works the Council writes (T846, ADR-0462): a land led by a role its setting bears and whose complexes have no work of that role asks one; the
// Architect answers with the plan, the looks and the rooms of the whole, the kernel assembles the quarter, proves it on a hundred seeds and lays it once in
// the land. Offline, with the local models' work; the wrong answers one by one with their reasons; who pays, the hour, the shortfall.

import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { bundledFiles } from '../src/kernel/bundle';
import { MemoryChunks } from '../src/kernel/chunks';
import { buildComplex, complexErrors, COMPLEX_LIMITS, complexModules, greatRoles, moduleFiles, runMassing, setFor, setOf, workPremisesErrors, type ComplexModule } from '../src/kernel/complex';
import { DISTRIBUTIONS_MODULE } from '../src/kernel/distributions';
import type { Kernel } from '../src/kernel/kernel';
import { libraryDeficits } from '../src/kernel/library';
import { librarySooner } from '../src/kernel/deferred';
import { drain } from '../src/kernel/steps';
import type { FileMap } from '../src/kernel/types';
import { prepareUniverse } from '../src/kernel/universes';
import { assembleWork, proveWorkSteps, sampleWork, weavesWorks, withWork, workAnswerOf, type WorkAnswer, type WrittenWork } from '../src/kernel/workgenesis';
import { WORK_GUIDE_PATH } from '../src/kernel/agents/works';
import { castleWalk } from './castello-criteri';
import { at, bootWorld, CouncilAt, need, shortfallsOf, worldOf, type Land } from './impianti-concilio';

const MODS = complexModules(bundledFiles);
const modOf = (setting: string): ComplexModule => MODS.find((m) => m.setting === setting)!;
const manOf = (mod: ComplexModule) => JSON.parse(bundledFiles[`${mod.dir}manifest.json`]) as Record<string, unknown>;
const premise = (mod: ComplexModule, role: string) => mod.workPremises!.find((p) => p.role === role)!;
const SETTINGS = ['aurora', 'neapolis', 'steampunk'];

const assembled = (mod: ComplexModule, a: WorkAnswer, ground: 'lot' | 'block' = 'lot', role = 'worship'): WrittenWork => {
  const w = assembleWork(a, { premise: premise(mod, role), ground }, mod);
  if ('error' in w) throw new Error(w.error);
  return w;
};
const prove = (mod: ComplexModule, w: WrittenWork, o: Parameters<typeof proveWorkSteps>[4] = {}) => drain(proveWorkSteps(mod, moduleFiles(bundledFiles, mod.dir), manOf(mod), w, o));

describe('le premesse dell’autore', () => {
  it('ogni set le ha, sa tessere mura, torri e porte, e dice male solo chi le scrive male', () => {
    for (const setting of SETTINGS) {
      const mod = modOf(setting);
      expect(mod.workPremises!.map((p) => p.role), setting).toEqual(['defense', 'worship', 'harbour']);
      expect(weavesWorks(mod, bundledFiles), setting).toBe(true);
      expect(complexErrors(manOf(mod)), setting).toEqual([]);
    }
    // A sanctuary and a harbour are of a land alone, a stronghold also of what a promise names (ADR-0454); a harbour stands beside its shore.
    expect(modOf('neapolis').workPremises!.map((p) => [p.role, !!p.beside, !!p.land])).toEqual([['defense', false, false], ['worship', false, true], ['harbour', true, true]]);
    expect(greatRoles(modOf('aurora')).map((r) => r.role)).toEqual(['defense', 'worship', 'harbour']);
    expect(workPremisesErrors({})).toHaveLength(1);
    expect(workPremisesErrors([{ role: 'castle', about: 'x' }]).join()).toMatch(/role, uno tra/);
    expect(workPremisesErrors([{ role: 'worship', about: 'x' }, { role: 'worship', about: 'x' }]).join()).toMatch(/due volte/);
    expect(workPremisesErrors([{ role: 'worship', about: '' }]).join()).toMatch(/about/);
    expect(workPremisesErrors([{ role: 'worship', about: 'x', names: [] }]).join()).toMatch(/\{ role, about, beside\?, land\? \}/);
    const man = manOf(modOf('aurora')) as { quarters: Array<Record<string, unknown>> };
    man.quarters[0].beside = true;
    expect(complexErrors(man).join()).toMatch(/beside, solo true e solo per una grande opera/);
  });

  it('i tasselli delle mura non pesano sulle case: un complesso senza le loro lettere si tesse col set senza di loro, un castello con tutti', () => {
    for (const setting of SETTINGS) {
      const mod = modOf(setting), files = moduleFiles(bundledFiles, mod.dir), set = setOf(mod, files);
      const run = (name: string) => { const m = mod.massings.find((x) => x.name === name)!; return runMassing(mod, m, files[mod.dir + m.program], 1).massing; };
      const lean = setFor(set, run('block'));
      expect(lean.bricks.map((b) => b.name), setting).toEqual(set.bricks.map((b) => b.name).filter((n) => !/^chiocciola|^portone$/.test(n)));
      expect(lean.patterns.length, setting).toBeLessThan(set.patterns.length);
      expect(setFor(set, run('lot')), setting).toBe(lean);
      if (setting === 'aurora') expect(setFor(set, run('castle-lot'))).toBe(set);
    }
  });

  it('un mondo già nato, col set riscritto dal suo Concilio, le riceve coi tasselli e coi programmi che gli mancano; le sue restano', () => {
    const path = 'modules/bricks.neapolis/manifest.json';
    const man = JSON.parse(bundledFiles[path]);
    const old = { ...man, bricks: { ...man.bricks, bricks: man.bricks.bricks.filter((b: { name: string }) => !/chiocciola|portone$/.test(b.name)) }, plans: man.plans.filter((p: { name: string }) => p.name !== 'stanze' && p.name !== 'recinto'), quarters: [...man.quarters, { ...man.quarters[0], name: 'rione-suo' }] };
    delete old.workPremises;
    const gone = /bricks\.neapolis\/(?:bricks\/(?:chiocciola-|portone\.)|plans\/piano-(?:mura|stanze)\.)/;
    const files: FileMap = { ...Object.fromEntries(Object.entries(bundledFiles).filter(([p]) => !gone.test(p))), [path]: JSON.stringify(old, null, 2) + '\n' };
    const mod = complexModules(prepareUniverse(files, bundledFiles).files).find((m) => m.setting === 'neapolis')!;
    expect(mod.workPremises).toEqual(modOf('neapolis').workPremises);
    expect(mod.quarters.map((q) => q.name)).toContain('rione-suo');
    expect(weavesWorks(mod, prepareUniverse(files, bundledFiles).files)).toBe(true);
    // What the author of that world said stays.
    const own = { ...JSON.parse(JSON.stringify(old)), workPremises: [] };
    const kept = JSON.parse(prepareUniverse({ ...files, [path]: JSON.stringify(own, null, 2) + '\n' }, bundledFiles).files[path]);
    expect(kept.workPremises).toEqual([]);
  });
});

describe('dalla risposta al quartiere', () => {
  it('il castello dell’autore, letto come una risposta, torna un’opera che regge in ogni set, coi campi che un compito ora scrive', { timeout: 240_000 }, () => {
    const aurora = modOf('aurora');
    const castle = aurora.quarters.find((q) => q.role)!;
    for (const ground of ['lot', 'block'] as const) {
      const a = workAnswerOf(aurora, bundledFiles, castle, ground)!;
      // Only the plan and its columns: the end of the program is the kernel's.
      expect(a.program).not.toMatch(/#1|layer of the buildings/);
      expect(a.columns).toContainEqual({ letter: 'g', up: 'poR', building: 'torre' });
      expect(a.columns).toContainEqual({ letter: 'v', up: 'Y' });
      for (const setting of SETTINGS) {
        const w = assembled(modOf(setting), a, ground);
        expect(w.quarter).toMatchObject({ role: 'worship', land: true });
        expect(w.massing).toMatchObject({ landmark: true, weight: 0, ground, layers: 5, props: { bare: 0.5, most: 2 } });
        expect(Object.values(w.massing.wings!)).toHaveLength(1);
        const wall = w.typologies.find((t) => t.walk && !w.massing.wings![t.id])!;
        expect(wall).toMatchObject({ entry: 'court', parapet: 'merlons', window: 'slit' });
        expect(w.typologies.some((t) => t.relief === 6)).toBe(true);
        // The cells only where the set has them.
        expect(w.typologies.some((t) => t.cellar === 'cell')).toBe(setting === 'aurora');
        const p = prove(modOf(setting), w, { weave: false });
        expect(p.errors, `${setting} ${ground}`).toEqual([]);
        expect(p.measures).toHaveLength(100);
      }
    }
  });

  it.each(SETTINGS)('l’opera dei modelli locali regge in %s: cento semi sulla pianta, l’onda, e sui voxel a piedi dalla porta a ogni piano', { timeout: 240_000 }, (setting) => {
    const mod = modOf(setting);
    for (const ground of ['lot', 'block'] as const) {
      const w = assembled(mod, sampleWork({ premise: premise(mod, 'worship'), ground }), ground);
      const p = prove(mod, w);
      expect(p.errors, ground).toEqual([]);
      expect(p.shapes).toBeGreaterThanOrEqual(20);
      expect(p.storeys.rule).toBe(0);
      // It says what it keeps, in place of what the houses of its set keep.
      expect(p.premises!.buildings).toEqual({ min: w.typologies.length - 1, max: w.typologies.length - 1 });
      w.massing.premises = p.premises;
      const man = withWork(manOf(mod), w);
      expect(complexErrors(man)).toEqual([]);
      const files: FileMap = { ...bundledFiles, [`${mod.dir}manifest.json`]: JSON.stringify(man), ...Object.fromEntries(Object.entries(w.files).map(([f, xml]) => [mod.dir + f, xml])) };
      const grown = complexModules(files).find((m) => m.setting === setting)!;
      // What the kernel's proof says of the plan, here on the voxels, by another's walk (the castle's test).
      const all = Number(process.env.OPERE_SEMI ?? 0) || (ground === 'lot' ? 3 : 1);
      for (let seed = 1; seed <= all; seed++) {
        // The sewer of its town passes under the edge of the lot, and its manhole is a bay of that edge nobody stands on: the ground without it.
        const r = buildComplex(grown, moduleFiles(files, grown.dir), w.massing.name, seed, { quarter: w.quarter.name, under: false });
        expect(r.info.proof, `${ground} ${seed}`).toMatchObject({ groundOut: [], storeysOut: [] });
        expect(castleWalk(r), `${ground} ${seed}`).toEqual([]);
      }
    }
  });

  it('la prima risposta vera (il santuario di Spigadoro, 28/12) regge ancora, con ogni sua stanza', { timeout: 120_000 }, () => {
    const mod = modOf('aurora');
    const w = assembled(mod, (JSON.parse(readFileSync('lab/banco/grandi-opere/aurora-worship.json', 'utf8')) as { work: WorkAnswer }).work);
    expect(w.units.map((u) => Object.values(u.needs!).length && Object.keys(u.needs!)[0])).toEqual(['worship', 'dining-hall', 'dormitory', 'storeroom']);
    expect(w.massing.wings).toEqual({ 'sanctuary-campanile': 'sanctuary-cortina', 'sanctuary-torre': 'sanctuary-cortina' });
    expect(prove(mod, w)).toMatchObject({ errors: [], storeys: { rule: 0 } });
  });

  it('un’opera aperta, senza corte, regge: una chiesa col campanile che è parte di lei, la casa accanto con le sale di sopra sulla scala; una stanza che non ci sta torna col motivo', { timeout: 120_000 }, () => {
    const mod = modOf('aurora');
    const look = { window: 'arched', sill: 8, height: 14, width: 8, texture: 'stone', cornice: 'eaves', palette: { wall: 'd8cdb4', wall2: '9c907a', trim: '8c7a5c', frame: '4a3424', shutter: '5a3a22', roof: 'a2553a', roof2: '8e4830', terrace: 'cbbfae', core: 'c8bda4', slab: '6a5a48', accent: '4a3424', sign: '7a2e22' } };
    const church = (upper: string[]): WorkAnswer => ({
      key: 'church', concept: 'la pieve grande', outside: 'garden',
      program: `<sequence values="ASUOYtchdD" symmetry="(xy)"><one steps="1">${['tccYY/YccYY/YccYY/YYhhh/YYhdD', 'YYtcc/YYYcc/hhhYY/hdDYY/YYYYY'].map((r) => `<rule in="UUUUU/UUUUU/UUUUU/UUUUU/UUUUU" out="${r}"/>`).join('')}</one></sequence>`,
      columns: [{ letter: 't', up: 'iIIIW', building: 'tower' }, { letter: 'c', up: 'HF', building: 'nave' }, { letter: 'h', up: 'HBF', building: 'house' }, { letter: 'd', up: 'qjF', building: 'house' }, { letter: 'D', up: 'QJF', building: 'house' }],
      buildings: [{ key: 'nave', name: 'una chiesa', ...look, ground: ['nave'] }, { key: 'tower', name: 'un campanile', part_of: 'nave', ...look }, { key: 'house', name: 'la canonica', ...look, ground: ['table', 'store'], upper }],
      rooms: [{ key: 'nave', name: 'la navata', use: 'worship' }, { key: 'table', name: 'il refettorio', use: 'dining-hall' }, { key: 'store', name: 'la dispensa', use: 'storeroom' }, { key: 'beds', name: 'il dormitorio', use: 'dormitory' }, { key: 'arms', name: 'l’armeria', use: 'armoury' }, { key: 'books', name: 'la libreria', use: 'living' }],
    });
    const w = assembled(mod, church(['beds']));
    expect(w.typologies.every((t) => t.entry === undefined && !t.walk)).toBe(true);
    expect(prove(mod, w, { weave: false }).errors).toEqual([]);
    expect(prove(mod, assembled(mod, church(['beds', 'arms', 'books'])), { weave: false }).errors.join()).toMatch(/c’è in \d+ semi su 100: un piano non ha posto per tutte le sue stanze|non tengono le loro stanze/);
  });

  it('un’opera sbagliata torna col motivo, ognuna col suo', { timeout: 240_000 }, () => {
    const mod = modOf('neapolis');
    const good = sampleWork({ premise: premise(mod, 'worship'), ground: 'lot' }) as Record<string, any>;
    const why = (patch: (a: Record<string, any>) => void): string => {
      const a = structuredClone(good);
      patch(a);
      const w = assembleWork(a, { premise: premise(mod, 'worship'), ground: 'lot' }, mod);
      return 'error' in w ? w.error : prove(mod, w, { weave: false }).errors.join(' | ');
    };
    const column = (a: Record<string, any>, letter: string) => a.columns.find((c: { letter: string }) => c.letter === letter);
    const building = (a: Record<string, any>, key: string) => a.buildings.find((b: { key: string }) => b.key === key);
    expect(why(() => undefined)).toBe('');
    // What the kernel cannot read.
    expect(why((a) => (a.key = ''))).toMatch(/^key/);
    expect(why((a) => (a.rooms[0].use = 'casino'))).toMatch(/rooms\.hall: use, una tra worship/);
    expect(why((a) => (building(a, 'house').ground = ['cripta']))).toMatch(/buildings\.house\.ground: cripta non è fra le rooms/);
    expect(why((a) => (building(a, 'tower').part_of = 'muro'))).toMatch(/part_of, la key di un altro edificio/);
    expect(why((a) => (column(a, 'e').up = 'HBB'))).toMatch(/columns "e": "HBB" non sta in piedi\. Una colonna, dal basso/);
    expect(why((a) => (column(a, 'e').up = 'HBBBBBBBBR'))).toMatch(/di 10 strati, qui al più 9/);
    expect(why((a) => (column(a, 'e').building = ''))).toMatch(/senza building è terra libera/);
    expect(why((a) => a.columns.pop())).toMatch(/columns: manca "v", che il programma scrive/);
    expect(why((a) => (a.program = a.program.replace('ASUOYw', 'ASUOYHw')))).toMatch(/"H" sono lettere della massa/);
    expect(why((a) => (a.program = '<one in="U" out="w"/>'))).toMatch(/comincia con <sequence/);
    // What does not hold on the ground.
    expect(why((a) => (column(a, 'y').up = 'iIW'))).toMatch(/il camminatoio in .* non si raggiunge/);
    expect(why((a) => (a.program = a.program.replace(/ygy/g, 'www')))).toMatch(/il cortile in .* è chiuso da ogni lato/);
    expect(why((a) => (a.program = a.program.replace(/twygy|ygywt|gvY|yYY/g, (m: string) => (m === 'twygy' ? 'YYYYY' : m === 'ygywt' ? 'YYYYY' : m))))).toMatch(/nessun cortile è chiuso attorno/);
    expect(why((a) => (column(a, 'd').up = 'qkjF'))).toMatch(/seme 1/);
    expect(why((a) => (a.program = a.program.replace(/<sequence values="([^"]*)" symmetry="\(xy\)">[\s\S]*?<\/one>/, (_m: string, v: string) => `<sequence values="${v}" symmetry="()"><one steps="1"><rule in="${Array(5).fill('UUUUU').join('/')}" out="twwee/wYYde/wYYDe/wvYYw/ygywt"/></one>`)))).toMatch(/100 semi danno 1 piante diverse, almeno 8/);
    expect(why((a) => (a.program = a.program.replace(/<rule in="U[^>]*tweee[^>]*>/, '<rule in="UUUUU/UUUUU/UUUUU/UUUUU/UUUUU/UUUUU/UUUUU" out="*******/*******/*******/*******/*******/*******/*******"/>')))).toBe('');
    // A palette whose cornice is a shade of the wall is the module's own check, said with the building's name.
    expect(why((a) => (building(a, 'house').palette = { ...building(a, 'house').palette, trim: building(a, 'house').palette.wall }))).toMatch(/tipologia house: palette\.trim/);
  });
});

// ---------------------------------------------------------------- a world with its lands

const DIST = `modules/${DISTRIBUTIONS_MODULE}/manifest.json`;
/** A setting's world whose lands are led by a role each. */
const landsOf = (setting: string, lands: Array<Land & { lead?: string }>, ai: Record<string, unknown> = {}): FileMap => {
  const base = worldOf(setting, [], {}, ai);
  const regions = lands.map(({ lead, ...r }) => ({ description: 'una terra', environment: 'village', ...r, ...(lead ? { distribution: `guida-${lead}` } : {}) }));
  const leads = [...new Set(lands.flatMap((l) => (l.lead ? [l.lead] : [])))];
  const distributions = leads.map((lead) => ({ id: `guida-${lead}`, name: lead, structures: { [lead]: 40, none: 20, craft: 10 }, things: { other: 1 } }));
  return { ...base, 'world/atlas.json': JSON.stringify({ regions }, null, 1) + '\n', [DIST]: JSON.stringify({ id: DISTRIBUTIONS_MODULE, name: 'Distribuzioni', kind: 'data', distributions }, null, 2) + '\n' };
};
const SANCTUARY: Land & { lead?: string } = { id: 'santuario', name: 'Santuario di San Vito', center: [20, 24], radius: 1, lead: 'worship' };
const asksOf = (k: Kernel) => libraryDeficits(k.libraryState(), Infinity).filter((d) => d.genre === 'works').map((d) => d.key);
const placesOf = (r: Land) => Array.from({ length: (2 * r.radius + 1) ** 2 }, (_v, i): [number, number] => [r.center[0] - r.radius + (i % (2 * r.radius + 1)), r.center[1] - r.radius + Math.floor(i / (2 * r.radius + 1))]);
const worksOn = (k: Kernel, r: Land) => placesOf(r).flatMap(([x, y]) => (at(k, x, y)?.plan?.structures ?? []).flatMap((s) => (s.quarter?.startsWith('great-') ? [{ at: `${x},${y}`, ...s }] : [])));

describe('una terra guidata da un ruolo la chiede (neapolis)', () => {
  it('il direttore la chiede una volta; l’Architetto la scrive, il mondo paga, sta una volta sola nella sua terra e ci si arriva da ogni lato', { timeout: 300_000 }, async () => {
    const ai = new CouncilAt();
    const k = await bootWorld(landsOf('neapolis', [SANCTUARY]), ai);
    expect(asksOf(k)).toEqual(['works:worship']);
    expect(librarySooner({ genre: 'works', distance: 30 })).toBe(0);
    expect(k.enriching.askable(need('works', 'worship'))).toBe(true);
    const payers: Array<string | undefined> = [];
    const plain = k.council.ask.bind(k.council);
    k.council.ask = ((agent: never, task: string, prompt: string, schema: never, opts: { chi?: string }) => {
      if (task === 'library.work') payers.push(opts.chi);
      return plain(agent, task, prompt, schema, opts as never);
    }) as typeof k.council.ask;
    expect(await k.enriching.make(need('works', 'worship')), shortfallsOf(k)).toBe(true);
    const [call, ...more] = ai.asked('library.work');
    expect(more).toEqual([]);
    expect(payers).toEqual(['comune']);
    // What it is told: the land, what such a work is there, the castle as the example, the guide of the seed.
    expect(call.prompt).toContain('«Santuario di San Vito»');
    expect(call.prompt).toContain(premise(modOf('neapolis'), 'worship').about);
    expect(call.prompt).toContain('"key":"defense"');
    expect(call.system).toContain(bundledFiles[WORK_GUIDE_PATH].trim().split('\n')[0]);
    expect(call.system).toMatch(/15 × 15 bays/);
    // It is there, and nothing asks for it any more.
    const q = k.complexModule()!.quarters.at(-1)!;
    expect(q).toMatchObject({ role: 'worship', land: true });
    expect(asksOf(k)).toEqual([]);
    expect(k.faults.list()).toEqual([]);
    // Once in its land, from wherever one comes, on a block of its places.
    for (const [x, y] of placesOf(SANCTUARY)) await k.planAhead(x, y);
    const [seat, ...others] = worksOn(k, SANCTUARY);
    expect(others).toEqual([]);
    expect(seat).toMatchObject({ complex: q.name, quarter: q.name });
    const block = at(k, ...(seat.at.split(',').map(Number) as [number, number])).plan!.block!;
    expect(block).toBeDefined();
    // Rule 10: the ground of the land is one, round the work, and it touches every side of its lot.
    const S = 18, open = new Set<string>();
    for (const [cx, cy] of placesOf(SANCTUARY)) {
      const ch = at(k, cx, cy), lot = ch.blockLot;
      for (let i = 0; i < S * S; i++) {
        const x = i % S, y = Math.floor(i / S);
        const built = (lot && x >= lot.x0 && x <= lot.x1 && y >= lot.y0 && y <= lot.y1) || ch.lots.some((l) => x >= l.x0 && x <= l.x1 && y >= l.y0 && y <= l.y1);
        if (!built && !k.palette[ch.tiles![i]]?.solid) open.add(`${cx * S + x},${cy * S + y}`);
      }
    }
    const beside = placesOf(SANCTUARY).flatMap(([cx, cy]) => {
      const lot = at(k, cx, cy).blockLot;
      if (!lot) return [];
      const out: string[] = [];
      for (let y = lot.y0; y <= lot.y1; y++) for (let x = lot.x0; x <= lot.x1; x++) for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const n = `${cx * S + x + dx},${cy * S + y + dy}`; if (open.has(n)) out.push(n); }
      return out;
    });
    expect(beside.length).toBeGreaterThan(20);
    const seen = new Set([beside[0]]), queue = [beside[0]];
    for (const p of queue) { const [x, y] = p.split(',').map(Number); for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const n = `${x + dx},${y + dy}`; if (open.has(n) && !seen.has(n)) seen.add(n), queue.push(n); } }
    expect(beside.filter((p) => !seen.has(p))).toEqual([]);
    // Another session finds it written, and lays it there again.
    const again = await bootWorld({ ...k.files });
    expect(asksOf(again)).toEqual([]);
    for (const [x, y] of [...placesOf(SANCTUARY)].reverse()) await again.planAhead(x, y);
    expect(worksOn(again, SANCTUARY).map((s) => [s.at, s.complex, s.seed])).toEqual([[seat.at, seat.complex, seat.seed]]);
  });

  it('chi non la chiede: una terra di case o di botteghe, una guidata da un ruolo che le premesse non dicono, un set che ce l’ha già, un mondo senza complessi o di un’altra ambientazione', { timeout: 240_000 }, async () => {
    const lands: Array<Land & { lead?: string }> = [
      { id: 'a', name: 'Borgo', center: [20, 24], radius: 1, lead: 'dwelling' },
      { id: 'b', name: 'Mercati', center: [28, 24], radius: 1, lead: 'shop' },
      { id: 'c', name: 'Municipio', center: [20, 32], radius: 1, lead: 'civic' },
      { id: 'd', name: 'Santuario senza pesi', center: [28, 32], radius: 1 },
    ];
    expect(asksOf(await bootWorld(landsOf('neapolis', lands)))).toEqual([]);
    const fort = { ...SANCTUARY, id: 'rocca', name: 'Rocca', lead: 'defense' };
    // Aurora has its castle; neapolis asks its own fortress.
    expect(asksOf(await bootWorld(landsOf('aurora', [fort])))).toEqual([]);
    expect(asksOf(await bootWorld(landsOf('neapolis', [fort])))).toEqual(['works:defense']);
    const cfg = (files: FileMap) => ({ ...files, 'universe.json': JSON.stringify({ ...JSON.parse(files['universe.json']), complexes: false }) });
    expect(asksOf(await bootWorld(cfg(landsOf('neapolis', [SANCTUARY]))))).toEqual([]);
    expect(asksOf(await bootWorld(landsOf('sidera', [SANCTUARY])))).toEqual([]);
    // Two lands of one role ask one work, for the one that holds a block.
    const two = await bootWorld(landsOf('neapolis', [{ ...SANCTUARY, id: 'cappella', name: 'Cappella dei Pini', center: [12, 24], radius: 0 }, SANCTUARY]));
    expect(two.greatAsked().map((a) => [a.region.id, a.ground])).toEqual([['santuario', 'block']]);
    // A land seen from side to side stays as it is.
    const chunks = new MemoryChunks();
    const files = landsOf('neapolis', [SANCTUARY]);
    const before = await bootWorld(files, new CouncilAt(), chunks);
    for (const [x, y] of placesOf(SANCTUARY)) await before.planAhead(x, y);
    expect(asksOf(before)).toEqual([]);
  });

  it('un programma sbagliato torna col motivo e la seconda risposta regge; due sbagliate, una mancanza, il set com’era, e non si chiede due volte', { timeout: 240_000 }, async () => {
    const bad = { work: { ...sampleWork({ premise: premise(modOf('neapolis'), 'worship'), ground: 'block' }), columns: [{ letter: 'w', up: 'HB', building: 'wall' }] } };
    const ai = new CouncilAt({ 'library.work': [bad] });
    const k = await bootWorld(landsOf('neapolis', [SANCTUARY]), ai);
    expect(await k.enrich(need('works', 'worship')), shortfallsOf(k)).toBe(true);
    expect(ai.asked('library.work')).toHaveLength(2);
    expect(ai.asked('library.work')[1].prompt).toMatch(/does not hold: columns "w": "HB" non sta in piedi/);
    const no = await bootWorld(landsOf('neapolis', [SANCTUARY]), new CouncilAt({ 'library.work': [bad, bad] }));
    const was = no.files['modules/bricks.neapolis/manifest.json'];
    expect(await no.enriching.make(need('works', 'worship'))).toBe(false);
    expect(shortfallsOf(no)).toMatch(/library\.work: columns "w"/);
    expect(no.files['modules/bricks.neapolis/manifest.json']).toBe(was);
    expect(no.enriching.askable(need('works', 'worship'))).toBe(false);
    // A name that tells of the game does not come in (rule 0).
    const told = { work: { ...sampleWork({ premise: premise(modOf('neapolis'), 'worship'), ground: 'block' }), concept: 'il santuario della simulazione' } };
    const wall = new CouncilAt({ 'library.work': [told] });
    const w = await bootWorld(landsOf('neapolis', [SANCTUARY]), wall);
    expect(await w.enrich(need('works', 'worship')), shortfallsOf(w)).toBe(true);
    expect(wall.asked('library.work')[1].prompt).toMatch(/quarta parete/);
  });

  it('conta fra le strutture nuove dell’ora: oltre quelle nessuno la scrive', { timeout: 240_000 }, async () => {
    const lands = [SANCTUARY, { ...SANCTUARY, id: 'rocca', name: 'Rocca di Porta Lerno', center: [30, 24] as [number, number], lead: 'defense' }];
    const k = await bootWorld(landsOf('neapolis', lands, { newStructuresPerHour: 1 }));
    expect(asksOf(k)).toEqual(['works:defense', 'works:worship']);
    expect(await k.enrich(need('works', 'worship')), shortfallsOf(k)).toBe(true);
    expect(k.enriching.askable(need('works', 'defense'))).toBe(false);
    expect(await k.enrich(need('works', 'defense'))).toBe(false);
    const none = await bootWorld(landsOf('neapolis', lands, { newStructuresPerHour: 0 }));
    expect(none.enriching.askable(need('works', 'worship'))).toBe(false);
  });

  it('un porto sta accanto alla sua riva: attorno resta ciò che l’ambiente disegna; una chiesa promessa altrove resta una chiesa', { timeout: 240_000 }, async () => {
    const files = landsOf('neapolis', [{ ...SANCTUARY, id: 'darsena', name: 'Darsena', environment: 'castle', lead: 'harbour' }, { ...SANCTUARY, center: [32, 24] }]);
    // An environment that is no settlement: of a castle or of a sanctuary its drawing would be the work, of a shore it is the shore.
    const layouts = JSON.parse(files['modules/world.layouts/manifest.json']);
    delete layouts.layouts.castle.role;
    files['modules/world.layouts/manifest.json'] = JSON.stringify(layouts);
    const k = await bootWorld(files);
    expect(await k.enrich(need('works', 'harbour')), shortfallsOf(k)).toBe(true);
    expect(k.complexModule()!.quarters.at(-1)).toMatchObject({ role: 'harbour', beside: true, land: true });
    const land = { ...SANCTUARY, id: 'darsena' };
    for (const [x, y] of placesOf(land)) await k.planAhead(x, y);
    expect(worksOn(k, land)).toHaveLength(1);
    expect(placesOf(land).some(([x, y]) => at(k, x, y).tiles!.includes('z'))).toBe(true);
    // The sanctuary is written: a church promised far from it is a building, not a second sanctuary.
    expect(await k.enrich(need('works', 'worship')), shortfallsOf(k)).toBe(true);
    const inside = k as unknown as { promisedWorks(): Array<{ role?: string }>; greatWorks(): Array<{ role?: string }> };
    expect(inside.greatWorks().map((q) => q.role)).toEqual(['harbour', 'worship']);
    expect(inside.promisedWorks()).toEqual([]);
  });

  it('coi limiti del modulo colmi non chiede; quelli di adesso tengono il castello e due opere scritte', () => {
    const mod = modOf('aurora');
    let man = manOf(mod);
    for (const role of ['worship', 'harbour']) {
      const now = { ...mod, massings: man.massings, typologies: man.typologies, quarters: man.quarters, units: man.units, plans: man.plans } as ComplexModule;
      const w = assembleWork(sampleWork({ premise: premise(mod, role), ground: 'block' }), { premise: premise(mod, role), ground: 'block' }, now);
      if ('error' in w) throw new Error(w.error);
      man = withWork(man, w);
    }
    expect(complexErrors(man)).toEqual([]);
    expect((man.typologies as unknown[]).length).toBeLessThanOrEqual(COMPLEX_LIMITS.typologies);
  });
});
