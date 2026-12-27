// T795 (ADR-0454): the Council writes the precincts and the delves of its world. What a setting bears is its author's (`precinctPremises`,
// `delvePremises` of the seed), what a world asks for is said by its lands and its promises, by their names:
//   - the premises hold, and a setting asks only for what it bears; a name asks once, a voice written answers it;
//   - an answer becomes a module of the kernel and is proved: a program, a code, a massing, a lot that do not hold go back with their reason,
//     and where no answer holds the seed's voice of that kind comes in its place;
//   - a modern world whose region is called after a racecourse has one there, with its horses on the track and no table in their stalls;
//     a region called after a quarry has its halls under it, walked from the mouth to the bottom (rule 10);
//   - who pays is the world, within the new structures of the hour.
// What the bible promises by its name is in promesse-grandi.test.ts.
import { describe, expect, it } from 'vitest';
import { bundledFiles } from '../src/kernel/bundle';
import type { TextCall } from '../src/kernel/ai/models';
import { MockAiModels } from '../src/kernel/ai/mock';
import { CENSUS } from '../src/kernel/coefficients';
import { MemoryChunks } from '../src/kernel/chunks';
import { composeDelve, readDelves } from '../src/kernel/delve';
import { assembleDelve, delveAnswer, delveModuleFiles, delveVoiceOf, judgeDelve, type DelveGrounds, type WrittenDelve } from '../src/kernel/delvegenesis';
import { freeKinds, groundAsks, groundPremisesErrors, groundPremisesOf, kindSaid, type GroundSayer } from '../src/kernel/groundasks';
import { Kernel } from '../src/kernel/kernel';
import { LIBRARY_TASKS, libraryDeficits } from '../src/kernel/library';
import { readPlanPrecinct, readBound, readPrecincts } from '../src/kernel/precinct';
import { assemblePrecinct, judgePrecinct, precinctAnswer, precinctModuleFiles, type PrecinctGround } from '../src/kernel/precinctgenesis';
import { memoryStore } from '../src/kernel/repo';
import { WORLD_THEMES } from '../src/kernel/themes';
import { Validator } from '../src/kernel/validator';
import { NoComplexes } from './reti-sottosuolo-criteri';
import { at, bootWorld, CouncilAt, need, placesOf, shortfallsOf, worldOf } from './impianti-concilio';

const S = 18;
const SETTINGS = ['aurora', 'neapolis', 'steampunk'] as const;
const seeds = readPrecincts(bundledFiles);
const GROUND: PrecinctGround = {
  tiles: new Map([['g', 'prato'], ['p', 'sentiero'], ['s', 'sabbia']]),
  massings: new Map([['galleria', { side: 2, concept: 'una galleria' }]]),
  models: new Map([['impianto-tribuna', 'la tribuna'], ['impianto-scuderia', 'le scuderie']]),
  environments: new Set(['village', 'fields']),
};
const SPOTS: DelveGrounds = { spots: new Map(['delve.tomb', 'delve.torch', 'delve.vein', 'delve.cart'].map((s) => [s, s])) };
const race = precinctAnswer(seeds.find((v) => v.id === 'ippodromo')!, GROUND)!;
const none = new Set<string>();
const validator = () => new Validator({ check: () => undefined } as never);

describe('le premesse dell’autore: che cosa regge ogni ambientazione', () => {
  it('reggono al validatore; ogni genere «come» uno del seme ha la sua voce', () => {
    for (const [module, family, voices] of [['world.precincts', 'precincts', seeds], ['world.delves', 'delves', readDelves(bundledFiles)]] as const) {
      const path = `modules/${module}/manifest.json`;
      expect(validator().parseManifest(path, bundledFiles[path]).errors).toEqual([]);
      for (const setting of SETTINGS) {
        const p = groundPremisesOf(bundledFiles, family, setting);
        expect(p.kinds.length, `${family} ${setting}`).toBeGreaterThan(1);
        for (const k of p.kinds) if (k.like) expect(voices.some((x) => x.id === k.like), `${setting} ${k.key}`).toBe(true);
      }
      // A setting the author says nothing of, a world without one: none.
      expect(groundPremisesOf(bundledFiles, family, 'sidera').kinds).toEqual([]);
      expect(groundPremisesOf(bundledFiles, family, undefined).kinds).toEqual([]);
    }
  });

  it('scritte male tornano coi motivi, e chi le legge non ne prende niente', () => {
    const bad = { neapolis: { own: 9, kinds: [{ key: 'own', names: ['x'], about: 'x' }, { key: 'a', names: [], about: '' }, { key: 'b', names: ['b'], about: 'b', service: { module: 'race.runner', count: 99, speed: 0 } }] } };
    const why = groundPremisesErrors(bad, 'precincts').join('\n');
    for (const word of ['own', 'kinds\\[0\\]: key', 'names', 'about', 'service.count', 'service.speed']) expect(why, word).toMatch(new RegExp(word));
    expect(groundPremisesErrors({ neapolis: { own: 1, kinds: [{ key: 'b', names: ['b'], about: 'b', service: { module: 'x', count: 1, speed: 1 } }] } }, 'delves').join()).toMatch(/vale per un impianto/);
    expect(groundPremisesOf({ 'modules/world.precincts/manifest.json': JSON.stringify({ precinctPremises: bad }) }, 'precincts', 'neapolis').kinds).toEqual([]);
  });

  it('chiede chi lo dice per nome, una volta per genere, mai ciò che una voce del mondo già dice; poi uno suo', () => {
    const p = groundPremisesOf(bundledFiles, 'precincts', 'neapolis');
    const by = (name: string): GroundSayer => ({ name, at: [3, 3], side: 3, region: name });
    const mall = seeds.find((v) => v.id === 'centro-commerciale')!;
    expect(kindSaid(p, 'Ippodromo delle Mimose')?.key).toBe('racecourse');
    expect(kindSaid(p, 'Quartiere Gelsi')).toBeUndefined();
    const asks = groundAsks(p, [by('Centro Commerciale Il Girasole'), by('Ippodromo delle Mimose'), by('Ippodromo Vecchio'), by('Quartiere Gelsi')], [mall], 0);
    expect(asks.map((a) => [a.target, a.by?.name, a.words])).toEqual([['racecourse', 'Ippodromo delle Mimose', ['ippodromo']]]);
    // Its own only where nothing else came: a world has as many as the premises say.
    expect(groundAsks(p, [], [mall], 0).map((a) => a.target)).toEqual(['own']);
    expect(groundAsks(p, [], [mall], 1)).toEqual([]);
    expect(groundAsks(p, [by('Ippodromo delle Mimose')], [mall, { names: ['ippodromo'] }], 1)).toEqual([]);
    expect(freeKinds(p, [mall]).map((k) => k.key)).not.toContain('mall');
  });

  it('il censimento: quattro compiti del Cartografo, con le loro corsie, la manopola dei luoghi e il tetto dei contenuti', () => {
    for (const [task, lane] of [['genesis.precincts', 'modules/precinct.*/**'], ['genesis.delves', 'modules/delve.*/**']]) expect(CENSUS.find((c) => c.compito === task)).toMatchObject({ agente: 'cartographer', modo: 'non regolabile', writes: [lane] });
    for (const [task, lane] of [['library.precinct', 'modules/precinct.*/**'], ['library.delve', 'modules/delve.*/**']]) expect(CENSUS.find((c) => c.compito === task)).toMatchObject({ agente: 'cartographer', coefficiente: 'chunks', tetto: 'newContentsPerHour', writes: [lane] });
    expect([LIBRARY_TASKS.precincts, LIBRARY_TASKS.delves]).toEqual(['library.precinct', 'library.delve']);
  });
});

describe('una risposta diventa un modulo del kernel, provato', () => {
  const kind = groundPremisesOf(bundledFiles, 'precincts', 'neapolis').kinds.find((k) => k.key === 'racecourse')!;
  const make = (over: Record<string, unknown> = {}, ground = GROUND) => assemblePrecinct({ ...race, ...over }, { setting: 'neapolis', kind, words: ['ippodromo'], taken: none }, ground);
  const why = (over: Record<string, unknown>, ground = GROUND): string => {
    const r = make(over, ground);
    return 'error' in r ? r.error : judgePrecinct(r.spec, r.xml, ground, { kind, S }).join('; ');
  };

  it('un impianto come quello del seme regge, col servizio del suo genere e la parola di chi lo chiede; il validatore lo prende', () => {
    const r = make({ key: 'Mimosa Racecourse', names: ['Corse', 'ippodromo'] });
    if ('error' in r) throw new Error(r.error);
    expect(r.spec).toMatchObject({ id: 'mimosa-racecourse', setting: 'neapolis', program: 'precincts/mimosa-racecourse.xml', service: { module: 'race.runner', count: 4 }, premises: { ring: true, lots: 2 } });
    expect(r.spec.names?.slice(0, 2)).toEqual(['ippodromo', 'corse']);
    expect(judgePrecinct(r.spec, r.xml, GROUND, { kind, S })).toEqual([]);
    const files = precinctModuleFiles(r.spec, r.xml, 'cartografo');
    const manifest = 'modules/precinct.mimosa-racecourse/manifest.json';
    expect(Object.keys(files)).toEqual([manifest, 'modules/precinct.mimosa-racecourse/precincts/mimosa-racecourse.xml']);
    expect(validator().parseManifest(manifest, files[manifest]).errors).toEqual([]);
    expect(readPrecincts(files)).toHaveLength(1);
    // An id somebody has: another.
    const again = assemblePrecinct(race, { setting: 'neapolis', kind, taken: new Set(['ippodromo']) }, GROUND);
    expect('spec' in again && again.spec.id).toBe('ippodromo-2');
  });

  it('ciò che non regge torna col suo motivo', () => {
    const places = race.places as Array<Record<string, unknown>>;
    expect(why({ program: '' })).toMatch(/program/);
    expect(why({ program: '<sequence values="APBCEXTIGSR"><one in="P" out="T"' })).toMatch(/non si compila/);
    // The infield is on the track too: its places touch three others.
    expect(why({ program: '<sequence values="APBCEXTIGSR" symmetry="()">\n  <all in="P" out="T"/>\n  <all in="TBT" out="*R*" symmetry="(xy)"/>\n</sequence>' })).toMatch(/due bracci|anello/);
    expect(why({ ring: false })).toMatch(/anello chiuso/);
    expect(why({ width: 7 })).toMatch(/footprint/);
    expect(why({ places: places.map((p) => (p.letter === 'I' ? { ...p, tile: 'w' } : p)) })).toMatch(/"w" non è un terreno su cui si cammina.*g prato/);
    expect(why({ places: places.map((p) => (p.letter === 'I' ? { letter: 'I', part: 'complex', massing: 'torre' } : p)) })).toMatch(/la massa «torre» non c'è \(galleria\)/);
    expect(why({ places: places.map((p) => (p.letter === 'G' ? { ...p, role: 'nature' } : p)) })).toMatch(/role/);
    expect(why({ places: places.map((p) => ({ letter: p.letter, part: 'yard' })) })).toMatch(/niente vi sta in piedi/);
    // A track so wide that no building stands beside it; one wider than a place.
    const track = (width: number) => ({ seat: { ...(race.seat as object), section: [{ strip: 'verge', width: 1 }, { strip: 'path', width, tile: 's' }, { strip: 'verge', width: 1 }] } });
    expect(why(track(8))).toMatch(/non lascia un lotto/);
    expect(why(track(12))).toMatch(/larga 14 caselle/);
    // The land of who asks holds less.
    expect(why({}, { ...GROUND, sizes: [[2, 2], [2, 1]] })).toMatch(/3 × 3 non sta nella sua terra, che tiene 2 × 2, 2 × 1/);
  });

  it('un ipogeo come quelli del seme regge in ogni ambientazione, e si compone su un piano e fra i colli', () => {
    for (const v of readDelves(bundledFiles)) {
      const got = assembleDelve({ ...delveAnswer(v, SPOTS), key: 'Old Halls' }, { setting: 'neapolis', words: ['cava'], taken: none }) as WrittenDelve;
      expect(got.spec).toMatchObject({ id: 'old-halls', setting: 'neapolis', way: 'way', least: 2 });
      expect(got.spec.names?.[0]).toBe('cava');
      expect(judgeDelve(got, SPOTS, S), v.id).toEqual({ errors: [] });
      const files = delveModuleFiles(got, 'cartografo');
      expect(validator().parseManifest('modules/delve.old-halls/manifest.json', files['modules/delve.old-halls/manifest.json']).errors).toEqual([]);
      const r = composeDelve(delveVoiceOf(got)!, { seed: 5, S, at: [4, 4], level: () => 30, kind: () => 'land' });
      expect('why' in r ? r.why : r.plans.every((p) => p === 'floor-old-halls')).toBe(true);
    }
  });

  it('un ipogeo che non regge torna col suo motivo; se è solo il programma dei piani, si dice', () => {
    const a = delveAnswer(readDelves(bundledFiles)[0], SPOTS);
    const judge = (over: Record<string, unknown>, ground = SPOTS): { errors: string[]; program?: true } => {
      const d = assembleDelve({ ...a, ...over }, { setting: 'aurora', taken: none });
      return 'error' in d ? { errors: [d.error] } : judgeDelve(d, ground, S);
    };
    expect(judge({ halls: [] }).errors.join()).toMatch(/halls/);
    expect(judge({ floors: 9 }).errors.join()).toMatch(/floors/);
    expect(judge({ mouth: 'tower' }).errors.join()).toMatch(/mouth/);
    expect(judge({}, { spots: new Map() }).errors.join()).toMatch(/niente nella libreria sta sul posto «delve\./);
    expect(judge({}, { ...SPOTS, sizes: [[1, 1]] }).errors.join()).toMatch(/2 × 1 non sta sotto la sua terra/);
    const empty = judge({ program: String(a.program).replace(/<one[^>]*>\s*/g, '') });
    expect(empty).toMatchObject({ program: true });
    expect(empty.errors.join()).toMatch(/regge 0 piani su/);
  });
});

const HIPPODROME = { id: 'ippodromo-8', name: 'Ippodromo delle Mimose', center: [8, -3] as [number, number], radius: 1 };

describe('una terra che porta il nome di un ippodromo ne ha uno, scritto dal Concilio (neapolis)', () => {
  it('il direttore lo chiede una volta; il Cartografo lo scrive, il mondo paga, i nove luoghi si compongono lì, i cavalli corrono, nei box nessun tavolo', async () => {
    const ai = new CouncilAt();
    const k = await bootWorld(worldOf('neapolis', [HIPPODROME]), ai);
    const asked = () => libraryDeficits(k.libraryState(), Infinity).filter((d) => d.genre === 'precincts').map((d) => d.key);
    expect(asked()).toEqual(['precincts:racecourse']);
    expect(k.enriching.askable(need('precincts', 'racecourse'))).toBe(true);
    const payers: Array<string | undefined> = [];
    const plain = k.council.ask.bind(k.council);
    k.council.ask = ((agent: never, task: string, prompt: string, schema: never, opts: { chi?: string }) => {
      if (task === 'library.precinct') payers.push(opts.chi);
      return plain(agent, task, prompt, schema, opts as never);
    }) as typeof k.council.ask;
    expect(await k.enriching.make(need('precincts', 'racecourse')), shortfallsOf(k)).toBe(true);
    // Asked with the sizes its land holds, and paid by the world (rule 8i).
    const [call, ...more] = ai.asked('library.precinct');
    expect(more).toEqual([]);
    expect(call.prompt).toContain('«Ippodromo delle Mimose»');
    expect(call.prompt).toMatch(/Its land holds 3 × 3/);
    expect(payers).toEqual(['comune']);
    // Nothing asks for it any more, and the world has one of its own.
    expect(asked()).toEqual([]);
    expect(k.modules.get('precinct.ippodromo-2')!.manifest).toMatchObject({ kind: 'data', origin: 'cartografo' });
    const b = readBound(k.files).find((x) => x.id === 'ippodromo-2')!;
    expect(b).toMatchObject({ x: 7, y: -4, w: 3, h: 3, region: 'ippodromo-8' });
    for (const [cx, cy] of placesOf(b)) await k.planAhead(cx, cy);
    const plans = placesOf(b).map(([cx, cy]) => at(k, cx, cy).plan!);
    expect(plans.every((p) => p.place.name === 'Ippodromo delle Mimose' && readPlanPrecinct(p.precinct, S)?.id === 'ippodromo-2')).toBe(true);
    // The registry Lua reads, and the horses it is read for.
    const row = k.precinctsSeen().find((r) => r.id === 'ippodromo-2')!;
    expect(row).toMatchObject({ ring: 'precinct.ippodromo-2.1', lane: 4, runs: 'race.runner', count: 4, speed: 5, laps: 2, width: 3, height: 3 });
    expect(row.x).toBe(Math.floor(8.5 * S));
    const c = k.carpet()!, p = k.wandererPos();
    c.active = false;
    Object.assign(c, { ox: 8.5 * S - p.x, oy: -2.5 * S - p.y });
    for (let i = 0; i < 400; i++) k.tick(0.05);
    const horses = k.ecs.query('track_runner', 'pos');
    expect(horses).toHaveLength(4);
    for (const e of horses) {
      expect(k.ecs.get(e, 'activity')).toEqual({ kind: 'run', still: false });
      const q = k.ecs.get(e, 'pos'), cx = Math.floor(q.x / S), cy = Math.floor(q.y / S);
      expect(at(k, cx, cy).tiles[(Math.floor(q.y) - cy * S) * S + (Math.floor(q.x) - cx * S)]).toBe('s');
    }
    expect(k.faults.list()).toEqual([]);
    // The stalls are its program's: no role furnishes them, whatever the world puts in a barn.
    const barns = { roles: { farm: { rules: [{ furniture: [k.forms.furniture()[0]], count: 2 }], author: 'prova' } } };
    k.forms.load({ ...k.files, 'world/interiors.json': JSON.stringify(barns) });
    expect(k.forms.hasRoleInterior('farm')).toBe(true);
    expect(k.forms.interiorSpec('impianto-scuderia')).toEqual({ rules: [] });
  }, 240_000);

  it('dalla pista si arriva a piedi al prato, alla tribuna e alle scuderie (regola 10)', async () => {
    const k = await bootWorld(worldOf('neapolis', [HIPPODROME]));
    expect(await k.enrich(need('precincts', 'racecourse'))).toBe(true);
    const b = readBound(k.files).find((x) => x.id === 'ippodromo-2')!;
    for (const [cx, cy] of placesOf(b)) await k.planAhead(cx, cy);
    k.carpet()!.active = false;
    const open = (x: number, y: number) => {
      const cx = Math.floor(x / S), cy = Math.floor(y / S);
      if (cx < b.x || cy < b.y || cx >= b.x + b.w || cy >= b.y + b.h) return false;
      return !k.palette[at(k, cx, cy).tiles[(y - cy * S) * S + (x - cx * S)]]?.solid;
    };
    // On the track, in the middle of the straight at the south.
    const from: [number, number] = [b.x * S + 27, b.y * S + 45];
    expect(open(...from)).toBe(true);
    const seen = new Set([from.join()]), queue = [from];
    for (const [x, y] of queue) for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const n: [number, number] = [x + dx, y + dy];
      if (seen.has(n.join()) || !open(...n)) continue;
      seen.add(n.join());
      queue.push(n);
    }
    let lots = 0;
    for (const [i, [cx, cy]] of placesOf(b).entries()) {
      const mark = readPlanPrecinct(at(k, cx, cy).plan!.precinct, S)!;
      let front: [number, number] = [8, 8];
      if (mark.lot) {
        const [x0, y0, x1, y1] = mark.lot;
        // Before its front: `turn` 0 looks to +y, 2 to -y.
        expect([0, 2]).toContain(mark.turn);
        front = [(x0 + x1) >> 1, mark.turn === 0 ? y1 + 1 : y0 - 1];
        lots++;
      }
      expect(seen.has([cx * S + front[0], cy * S + front[1]].join()), `luogo ${i} (${mark.part})`).toBe(true);
    }
    expect(lots).toBe(2);
  }, 240_000);

  it('un programma sbagliato torna col motivo, e la seconda risposta regge', async () => {
    const bad = { precinct: { ...race, places: (race.places as Array<Record<string, unknown>>).map((p) => (p.letter === 'I' ? { ...p, tile: 'w' } : p)) } };
    const ai = new CouncilAt({ 'library.precinct': [bad] });
    const k = await bootWorld(worldOf('neapolis', [HIPPODROME]), ai);
    expect(await k.enrich(need('precincts', 'racecourse'))).toBe(true);
    const calls = ai.asked('library.precinct');
    expect(calls).toHaveLength(2);
    expect(calls[1].prompt).toMatch(/does not hold: .*"w" non è un terreno/);
    expect(k.modules.get('precinct.ippodromo-2')!.manifest.origin).toBe('cartografo');
  }, 120_000);

  it('due risposte sbagliate: al suo posto quello del seme; di un genere senza esempio, una mancanza, e non si chiede due volte', async () => {
    const bad = { precinct: { ...race, program: '<sequence values="APBCEXTIGSR"><all in="P" out="I"/></sequence>' } };
    const k = await bootWorld(worldOf('neapolis', [HIPPODROME]), new CouncilAt({ 'library.precinct': [bad, bad] }));
    expect(await k.enrich(need('precincts', 'racecourse')), shortfallsOf(k)).toBe(true);
    expect(k.modules.get('precinct.ippodromo-2')!.manifest.origin).toBe('seme');
    const no = await bootWorld(worldOf('neapolis', [{ ...HIPPODROME, name: 'Stadio Comunale' }]), new CouncilAt({ 'library.precinct': [bad, bad, bad] }));
    expect(await no.enriching.make(need('precincts', 'sports-ground'))).toBe(false);
    expect(shortfallsOf(no)).toMatch(/library\.precinct/);
    expect(no.enriching.askable(need('precincts', 'sports-ground'))).toBe(false);
  }, 120_000);

  it('una terra già vista per intero non chiede; oltre le strutture nuove dell’ora nessuno scrive; un’ambientazione che non li regge non ne ha', async () => {
    const chunks = new MemoryChunks();
    const before = await bootWorld(worldOf('neapolis', [HIPPODROME]), new CouncilAt(), chunks);
    for (const [cx, cy] of placesOf({ x: 7, y: -4, w: 3, h: 3 })) await before.planAhead(cx, cy);
    expect(before.groundsAsked('precincts').map((a) => a.target)).toEqual(['own']);
    const full = await bootWorld(worldOf('neapolis', [HIPPODROME], {}, { newStructuresPerHour: 1 }));
    expect(await full.enrich(need('precincts', 'racecourse'))).toBe(true);
    expect(full.enriching.askable(need('delves', 'own'))).toBe(false);
    expect(await full.enrich(need('delves', 'own'))).toBe(false);
    for (const setting of ['sidera', undefined]) {
      const other = await bootWorld(worldOf(setting, [HIPPODROME]));
      expect(other.groundsAsked('precincts')).toEqual([]);
      expect(other.groundsAsked('delves')).toEqual([]);
    }
  }, 240_000);
});

describe('una terra che porta il nome di una cava ha le sue sale sotto (neapolis)', () => {
  it('il Cartografo scrive l’ipogeo, si lega sotto la sua terra; dalla bocca si arriva a ogni sala (regola 10), con le cose dei suoi posti', async () => {
    const ai = new CouncilAt();
    const k = await bootWorld(worldOf('neapolis', [{ id: 'cava-colline-13', name: 'Cava del Monte Ferro', center: [-9, -9], radius: 1, environment: 'mountains' }]), ai);
    expect(k.groundsAsked('delves').map((a) => a.target)).toEqual(['quarry']);
    expect(await k.enriching.make(need('delves', 'quarry')), shortfallsOf(k)).toBe(true);
    expect(ai.asked('library.delve')).toHaveLength(1);
    expect(k.groundsAsked('delves')).toEqual([]);
    const [b] = k.delvesBound();
    expect(b).toMatchObject({ id: 'miniera-2', region: 'cava-colline-13' });
    const marks = Object.entries(b.marks);
    expect(marks.flatMap(([, m]) => m.k ?? []).map((t) => t[2])).toContain('object.ore-vein');
    // Every tile dug, reached from the top step of the mouth within a step at a time.
    const tiles = new Map<string, number[]>();
    let from: [number, number, number] | undefined;
    for (const [key, m] of marks) {
      const [cx, cy] = key.split(',').map(Number);
      m.t.forEach((t, layer) =>
        [...t].forEach((c, i) => {
          if (c === '.') return;
          const lv = m.s?.[layer]?.[i] ?? m.f[layer - 1], x = cx * S + (i % S), y = cy * S + Math.floor(i / S);
          tiles.set(`${x},${y}`, [...(tiles.get(`${x},${y}`) ?? []), lv]);
          if (layer === 0 && (!from || lv > from[2])) from = [x, y, lv];
        }),
      );
    }
    const seen = new Set([from!.join()]), queue = [from!];
    for (const [x, y, lv] of queue)
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]])
        for (const next of tiles.get(`${x + dx},${y + dy}`) ?? []) {
          const n: [number, number, number] = [x + dx, y + dy, next];
          if (Math.abs(next - lv) > 2 || seen.has(n.join())) continue;
          seen.add(n.join());
          queue.push(n);
        }
    expect(seen.size).toBe([...tiles.values()].reduce((n, l) => n + l.length, 0));
    expect(await k.planAhead(b.x, b.y)).not.toBe('no');
    expect(at(k, b.x, b.y).plan!.delve?.id).toBe('miniera-2');
  }, 240_000);

  it('se due volte è solo il programma dei piani a non reggere, le sue sale restano e i piani li stende il kernel', async () => {
    const a = delveAnswer(readDelves(bundledFiles).find((v) => v.id === 'cripte')!, SPOTS);
    const bad = { delve: { ...a, key: 'galleries', program: String(a.program).replace(/<one[^>]*>\s*/g, '') } };
    const k = await bootWorld(worldOf('neapolis', [{ id: 'c', name: 'Catacombe di San Gennaro', center: [-9, -9], radius: 1 }]), new CouncilAt({ 'library.delve': [bad, bad] }));
    expect(await k.enrich(need('delves', 'catacombs')), shortfallsOf(k)).toBe(true);
    const m = k.modules.get('delve.galleries')!.manifest;
    expect(m.origin).toBe('cartografo');
    expect(m.plans).toBeUndefined();
    expect(k.delvesBound().map((b) => b.id)).toEqual(['galleries']);
  }, 120_000);
});

describe('la Genesi scrive i grandi impianti e gli ipogei del suo mondo', () => {
  it.each(WORLD_THEMES.filter((t) => ['medievale', 'moderno', 'steampunk'].includes(t.id)).map((t) => [t.id, t.text] as const))('offline, «%s»: uno suo di ognuno, posati al primo luogo, e niente resta da chiedere', async (_id, text) => {
    const ai = new MockAiModels();
    ai.corruptRate = 0;
    const calls: string[] = [];
    const say = ai.text.bind(ai);
    ai.text = (c: TextCall) => (calls.push(c.task ?? ''), say(c));
    const k = await Kernel.boot({ files: bundledFiles, store: memoryStore(), ai, chunks: new MemoryChunks(), forms: new NoComplexes() });
    expect(await k.runGenesis(text)).toBe(true);
    const own = (prefix: string) => [...k.modules.keys()].filter((id) => id.startsWith(prefix));
    expect(own('precinct.').length, shortfallsOf(k)).toBeGreaterThan(0);
    expect(own('delve.').length, shortfallsOf(k)).toBeGreaterThan(0);
    expect(calls.filter((t) => t === 'genesis.precincts').length).toBeLessThanOrEqual(2);
    expect(k.groundsAsked('precincts')).toEqual([]);
    expect(k.groundsAsked('delves')).toEqual([]);
    await k.planAhead(0, 0);
    const bound = new Set([...readBound(k.files), ...k.delvesBound()].map((b) => b.id));
    for (const id of [...own('precinct.'), ...own('delve.')]) expect([...bound], id).toContain(id.split('.')[1]);
    expect(k.faults.list()).toEqual([]);
  }, 300_000);
});
