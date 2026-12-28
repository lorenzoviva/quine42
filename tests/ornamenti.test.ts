// The houses wear the signs of their world (T836, ADR-0459; the author's 26/12: «ogni universo deve avere i propri»): the list of a universe's ornaments,
// written by the Artist in the same answers as its outdoor things, checked, the seed's of its age where it does not hold; two or three of them in the
// request of a building one enters, drawn by who it is, and none its kind does not bear; the parts of the seed that make some; the seeds of a small
// house, so that a street is not made of copies. Offline: no model is called.

import fs from 'node:fs';
import { describe, expect, it } from 'vitest';
import { Council } from '../src/kernel/agents/council';
import { ornamentsAsk, ornamentsLine, ornamentsOfAnswer, ornamentsProblems, signMeasure, signsLacking } from '../src/kernel/agents/ornaments';
import { PROPS_TASK } from '../src/kernel/agents/props';
import { DEFAULT_SCULPTORS, ornamentPartsOf, partResources, sculpt, STRUCTURE_SEEDS, type SculptRequest } from '../src/kernel/agents/sculptor';
import { MockAiModels } from '../src/kernel/ai/mock';
import { MOCK_SMALL_HOUSE_PROGRAM } from '../src/kernel/ai/mockStructure';
import type { TextCall } from '../src/kernel/ai/models';
import { bundledFiles } from '../src/kernel/bundle';
import { taskMayWrite } from '../src/kernel/coefficients';
import { Kernel } from '../src/kernel/kernel';
import { libraryDeficits } from '../src/kernel/library';
import { ORNAMENT_BEARERS, ORNAMENT_LIMITS, ORNAMENTS_FILE, ORNAMENTS_WORN, ornamentsByThemeErrors, ornamentsFor, ornamentsOf, ownOrnaments, plainOrnament, SEED_ORNAMENTS, startingOrnaments, worldOrnamentsErrors, writeWorldOrnaments, type WorldOrnament } from '../src/kernel/ornaments';
import { memoryStore } from '../src/kernel/repo';
import { SETTINGS_FIELDS } from '../src/kernel/settingsdata';
import { WORLD_THEMES } from '../src/kernel/themes';
import type { FileMap } from '../src/kernel/types';
import { modelErrors, Validator } from '../src/kernel/validator';
import { PROPS_FILE, startingProps, writeWorldProps } from '../src/kernel/worldprops';
import { analyse } from '../src/mj/check';
import { compileMjx, mjxIncludes } from '../src/mj/model';
import { runMjx } from '../src/mj/run';
import { playerFiles, publicFiles } from '../src/session/files';

const theme = (id: string) => WORLD_THEMES.find((t) => t.id === id)!.text;
const sign = (key: string, o: Partial<WorldOrnament> = {}): WorldOrnament => ({ key, name: `il ${key}`, look: `a large ${key}, as high as the door`, places: ['roof'], on: ['dwelling', 'public'], ...o });
/** Six signs of a world of its own, one place each in turn. */
const listOf = (mark: string): WorldOrnament[] => (['roof', 'front', 'wall', 'corner', 'foot', 'roof'] as const).map((p, i) => sign(`${mark}-${i}`, { places: [p], name: `${mark} ${i}` }));
/** A world of a theme, with a list of its own if one is given. */
const world = (id: string, own?: WorldOrnament[]): FileMap => ({ ...bundledFiles, 'prompts/theme.md': theme(id), ...(own ? { [ORNAMENTS_FILE]: writeWorldOrnaments(own) } : {}) });
const request = (id: string, nome: string, o: Partial<SculptRequest> = {}): SculptRequest => ({ id, nome, aspetto: `${nome}: a building one enters`, classe: 'structure', taglia: 'medium', ...o });

/** Local models that remember what they were asked; `answers`, what a task answers instead (the last again). */
class Heard extends MockAiModels {
  readonly calls: TextCall[] = [];
  constructor(private readonly answers: Record<string, Array<Record<string, unknown> | string>> = {}, name?: string) {
    super();
    this.corruptRate = 0;
    if (name) Object.defineProperty(this, 'name', { value: name });
  }
  of(task: string): TextCall[] {
    return this.calls.filter((c) => c.task === task);
  }
  async text(call: TextCall): Promise<string> {
    this.calls.push(call);
    const mine = this.answers[call.task ?? ''];
    const answer = await super.text(call);
    if (!mine) return answer;
    const a = mine[Math.min(this.of(call.task!).length, mine.length) - 1];
    return typeof a === 'string' ? a : JSON.stringify({ ...(JSON.parse(answer) as object), ...a });
  }
}
const ONE = { semplici: 1, revisione: false, giudizio: true };
/** What the Sculptor and the Artist are asked for a building of a world. */
async function asked(files: FileMap, req: SculptRequest, ai = new Heard()) {
  const r = await sculpt(new Council(ai, () => ({ files, palette: {}, catalog: [] })), req, DEFAULT_SCULPTORS, ONE);
  return { r, sculptor: ai.of('model.sculpt')[0].prompt, artist: ai.of('model.judge')[0]?.prompt ?? '' };
}
/** The signs a request names, by their keys. */
const named = (prompt: string) => {
  const from = prompt.indexOf('The signs of this world it wears');
  return from < 0 ? [] : [...prompt.slice(from).split('\nThe game looks at it')[0].matchAll(/^- ([a-z0-9-]+), /gm)].map((m) => m[1]);
};

describe('l’elenco degli ornamenti: che cosa vi sta (T836)', () => {
  it('quelli del seme, un tema per volta, reggono; le loro parti ci sono; ogni tema ha i suoi', () => {
    expect(Object.keys(SEED_ORNAMENTS)).toEqual([...WORLD_THEMES.map((t) => t.id), 'own']);
    expect(ornamentsByThemeErrors(SEED_ORNAMENTS)).toEqual([]);
    expect(SETTINGS_FIELDS.ornaments(SEED_ORNAMENTS)).toEqual([]);
    const parts = ornamentPartsOf(bundledFiles);
    expect(parts).toEqual(['part-chimney', 'part-clock', 'part-pipe']);
    for (const o of Object.values(SEED_ORNAMENTS).flat()) if (o.part) expect(parts, o.key).toContain(o.part);
    const keys = (id: string) => SEED_ORNAMENTS[id].map((o) => o.key);
    expect(keys('steampunk')).toEqual(expect.arrayContaining(['stack', 'pipe', 'clock', 'gear']));
    for (const k of ['gear', 'pipe', 'clock', 'boiler']) expect(keys('moderno')).not.toContain(k);
    expect(startingOrnaments('un tema di nessuno')).toBe(SEED_ORNAMENTS.own);
  });

  it.each<[string, Record<string, unknown>, RegExp]>([
    ['una chiave che non è un nome semplice', { key: 'La Ciminiera' }, /key: un nome semplice/],
    ['un aspetto troppo lungo', { look: 'x'.repeat(301) }, /look: da 1 a 300/],
    ['un posto che non c’è', { places: ['cellar'] }, /places: uno o più tra roof, front/],
    ['un edificio che non c’è', { on: ['ship'] }, /on: uno o più tra dwelling, public/],
    ['un peso fuori', { weight: 9 }, /weight: intero da 1 a 5/],
    ['una parte che non è una parte', { part: '../segreto' }, /part: il nome di una parte/],
  ])('rifiuta %s', (_, bad, why) => {
    expect(worldOrnamentsErrors([{ ...sign('ciminiera'), ...bad }, ...listOf('altro')]).join('; ')).toMatch(why);
  });

  it('da quattro a otto, uno per volta, e due almeno per ogni edificio piccolo; il validatore lo dice del file', () => {
    expect(worldOrnamentsErrors(listOf('a').slice(0, 3)).join()).toMatch(/da 4 a 8/);
    expect(worldOrnamentsErrors([...listOf('a'), ...listOf('b')]).join()).toMatch(/da 4 a 8/);
    expect(worldOrnamentsErrors([...listOf('a'), sign('a-0')]).join()).toMatch(/a-0: due volte/);
    expect(worldOrnamentsErrors(listOf('a').map((o, i) => (i ? { ...o, large: true } : o))).join()).toMatch(/"dwelling" almeno 2/);
    expect(worldOrnamentsErrors(listOf('a').map((o) => ({ ...o, on: ['dwelling'] }))).join()).toMatch(/"public" almeno 2/);
    const v = new Validator({} as never);
    expect(v.validateFile(ORNAMENTS_FILE, writeWorldOrnaments(listOf('a')))).toEqual([]);
    expect(v.validateFile(ORNAMENTS_FILE, '{"ornaments":[]}').join()).toMatch(/world\/ornaments\.json/);
  });

  it('la risposta: ciò che è falso non si scrive, una parte che la libreria non ha non è una parte, la quarta parete torna col motivo', () => {
    const [o] = ornamentsOfAnswer({ ornaments: [{ ...sign(' Roof Tank '), weight: 9, large: false, part: 'part-drago' }] }, ['part-pipe']) as WorldOrnament[];
    expect(o).toEqual({ ...sign('roof-tank'), name: 'il  Roof Tank ', look: expect.any(String), weight: 5 });
    expect((ornamentsOfAnswer([{ ...sign('tubo'), part: 'part-pipe' }], ['part-pipe']) as WorldOrnament[])[0].part).toBe('part-pipe');
    const wall = listOf('a').map((x, i) => (i ? x : { ...x, name: 'il voxel del kernel' }));
    expect(ornamentsProblems(wall, []).join()).toMatch(/ornaments\.a-0: «.+» rompe la quarta parete/);
    expect(ornamentsProblems('niente', []).join()).toMatch(/una lista di ornamenti/);
  });
});

describe('la richiesta di una casa ne nomina due o tre (T836)', () => {
  it('quelli del suo mondo e nessuno degli altri: l’elenco dell’universo, o quello del suo tema', async () => {
    const steam = named((await asked(world('steampunk'), request('struttura-casa-operaia', 'una casa operaia'))).sculptor);
    expect(steam).toHaveLength(ORNAMENTS_WORN.small);
    for (const k of steam) expect(SEED_ORNAMENTS.steampunk.map((o) => o.key)).toContain(k);
    const own = (await asked(world('steampunk', listOf('gru')), request('struttura-casa-operaia', 'una casa operaia'))).sculptor;
    expect(named(own).every((k) => k.startsWith('gru-'))).toBe(true);
    for (const o of SEED_ORNAMENTS.steampunk) expect(own).not.toContain(o.look);
    // A list that does not hold says nothing: the seed's of its age.
    expect(ornamentsOf({ ...world('steampunk'), [ORNAMENTS_FILE]: '{"ornaments":[]}' })).toBe(SEED_ORNAMENTS.steampunk);
    expect(ornamentsOf(world('steampunk', listOf('gru')))).toEqual(listOf('gru').map(plainOrnament));
  }, 60_000);

  it('due case dello stesso concetto portano segni diversi, la stessa sempre gli stessi; tre dalla Grande in su', () => {
    const list = SEED_ORNAMENTS.steampunk;
    const keys = (id: string, large = false) => ornamentsFor(list, { id, dwelling: true, large }).map((o) => o.key).sort().join();
    expect(keys('struttura-casa-operaia')).toBe(keys('struttura-casa-operaia'));
    const street = Array.from({ length: 24 }, (_, i) => keys(`struttura-casa-operaia-${i}`));
    expect(new Set(street).size).toBeGreaterThanOrEqual(4);
    expect(ornamentsFor(list, { id: 'x', dwelling: true, large: false })).toHaveLength(2);
    expect(ornamentsFor(list, { id: 'x', dwelling: false, large: true })).toHaveLength(3);
    // The weight is how often: the chimney of its houses more than the cowl.
    const many = Array.from({ length: 400 }, (_, i) => ornamentsFor(list, { id: `casa-${i}`, dwelling: true, large: false }).map((o) => o.key)).flat();
    const count = (k: string) => many.filter((x) => x === k).length;
    expect(count('chimney')).toBeGreaterThan(count('cowl'));
  });

  it('mai ciò che quell’edificio non regge: la ciminiera di fabbrica non sta su una casa, la torre dell’acqua non sta su una casa piccola', () => {
    for (const [id, list] of Object.entries(SEED_ORNAMENTS))
      for (const dwelling of [true, false])
        for (const large of [true, false])
          for (let i = 0; i < 40; i++) {
            const worn = ornamentsFor(list, { id: `s-${i}`, dwelling, large });
            expect(worn.length, id).toBeGreaterThanOrEqual(2);
            expect(worn.every((o) => o.on.includes(dwelling ? 'dwelling' : 'public') && (large || !o.large)), id).toBe(true);
          }
    // On different parts of the building, where the list has them.
    for (let i = 0; i < 40; i++) {
      const [a, b] = ornamentsFor(listOf('a'), { id: `s-${i}`, dwelling: true, large: false });
      expect(a.places[0]).not.toBe(b.places[0]);
    }
  });

  it('solo un edificio in cui si entra: un pozzo, un mobile, una persona no; chi chiede con un elenco vuoto non ne ha', async () => {
    for (const classe of ['building', 'furniture', 'monument']) {
      const { sculptor } = await asked(world('steampunk'), { id: `x-${classe}`, nome: 'pompa di ghisa', aspetto: 'a pump', classe });
      expect(named(sculptor), classe).toEqual([]);
    }
    const { sculptor, artist } = await asked(world('steampunk'), request('casa', 'una casa operaia', { ornaments: [] }));
    expect(sculptor).not.toContain('The signs of this world');
    expect(artist).not.toMatch(/tells at a glance/);
    expect(ornamentsLine([], 16, 64)).toBeUndefined();
  }, 60_000);

  it('l’Artista che giudica legge gli stessi segni e dice se si riconosce il mondo', async () => {
    const { sculptor, artist } = await asked(world('steampunk'), request('struttura-bottega', 'una bottega'));
    expect(named(artist)).toEqual(named(sculptor));
    expect(artist).toMatch(/whether one tells at a glance of which world it is/);
    // How large, in voxels of its box: asked in words alone, the first trial made a chimney two voxels wide.
    expect(sculptor).toMatch(/at least 10 voxels across and 16 tall, a slender one .* at least 3 thick/);
    expect([signMeasure(16, 64), signMeasure(16, 100), signMeasure(16, 400)]).toEqual([{ across: 10, tall: 16, slender: 3 }, { across: 14, tall: 20, slender: 3 }, { across: 18, tall: 25, slender: 3 }]);
  }, 60_000);

  it('le parti che fanno un ornamento solo dove la richiesta lo nomina, dopo quelle in cui si vive, e mai più di otto', async () => {
    for (const s of ['architect', 'mason'] as const) expect(partResources(bundledFiles, s).join()).not.toMatch(/part-(chimney|pipe|clock)/);
    const ids = (lines: string[]) => lines.map((l) => /file="([^"]+)"/.exec(l)![1]);
    expect(ids(partResources(bundledFiles, 'mason', false, ['part-pipe']))).toEqual(['part-leaf', 'part-window', 'part-pipe']);
    const fort = ids(partResources(bundledFiles, 'architect', true, ['part-pipe', 'part-chimney', 'part-clock']));
    expect(fort).toHaveLength(8);
    expect(fort.slice(0, 6)).toEqual(['part-battlements', 'part-cellar', 'part-door', 'part-slits', 'part-stair', 'part-window']);
    const only = (o: Partial<WorldOrnament>) => [sign('tubo', o), sign('altro', { places: ['wall'] })];
    const withPipe = (await asked(world('steampunk'), request('casa', 'una casa', { ornaments: only({ part: 'part-pipe' }) }))).sculptor;
    expect(withPipe).toMatch(/- tubo, over the roof: .*\(made by <import file="part-pipe"\/>: include it at the full scale/);
    expect(withPipe).toMatch(/^- <import file="part-pipe"\/>: A pipe with its flanges/m);
    expect((await asked(world('steampunk'), request('casa', 'una casa', { ornaments: only({}) }))).sculptor).not.toContain('part-pipe');
  }, 60_000);

  it('la richiesta cresce di poco: gli ornamenti stanno in 2 600 caratteri, tre dei più lunghi del seme compresi', () => {
    for (const [id, list] of Object.entries(SEED_ORNAMENTS)) {
      const longest = [...list].sort((a, b) => b.look.length - a.look.length).slice(0, 3);
      expect(ornamentsLine(longest, 16, 100)!.length, id).toBeLessThanOrEqual(2600);
    }
    // And what the Artist is asked at the Genesis: about nine hundred tokens.
    for (const [id, list] of Object.entries(SEED_ORNAMENTS)) expect(ornamentsAsk(list, ornamentPartsOf(bundledFiles)).length, id).toBeLessThanOrEqual(3000);
  });
});

describe('chi li scrive (T836)', () => {
  const born = async (ai: MockAiModels) => {
    const k = await Kernel.boot({ files: bundledFiles, store: memoryStore(), ai });
    expect(await k.runGenesis(theme('steampunk'))).toBe(true);
    return k;
  };

  it('la Genesi, con la guida di stile: due con lo stesso tema hanno ognuna i suoi; una che non regge torna una volta, poi quelli del suo tema e una mancanza', async () => {
    const one = new Heard({ 'genesis.style': [{ ornaments: listOf('gru') }] });
    const k = await born(one);
    expect(ownOrnaments(k.files)).toEqual(listOf('gru').map(plainOrnament));
    expect(one.of('genesis.style')).toHaveLength(1);
    expect(one.of('genesis.style')[0].prompt).toMatch(/Write in "ornaments" the signs the houses of this world wear, 4 to 8.*\bstack \(roof; public\)/s);
    expect(taskMayWrite('genesis.style', ORNAMENTS_FILE)).toBe(true);

    const mended = new Heard({ 'genesis.style': [{ ornaments: listOf('gru').slice(0, 2) }, { ornaments: listOf('faro') }] });
    const w = await born(mended);
    expect(mended.of('genesis.style')).toHaveLength(2);
    expect(mended.of('genesis.style')[1].prompt).toMatch(/the list in "ornaments" did not hold: ornaments: da 4 a 8/);
    expect(ownOrnaments(w.files)).toEqual(listOf('faro').map(plainOrnament));
    expect(w.shortfalls.list().filter((s) => /ornamenti/.test(s.request))).toEqual([]);

    const never = await born(new Heard({ 'genesis.style': [{ ornaments: [] }] }));
    expect(never.files[ORNAMENTS_FILE]).toBeUndefined();
    expect(ornamentsOf(never.files)).toBe(SEED_ORNAMENTS.steampunk);
    expect(never.shortfalls.list().filter((s) => /ornamenti/.test(s.request))).toMatchObject([{ agent: 'artist', task: 'genesis.style', outcome: 'invalid' }]);
  }, 240_000);

  const old = (extra: FileMap = {}): FileMap => ({ ...world('steampunk'), 'universe.json': JSON.stringify({ ...JSON.parse(bundledFiles['universe.json']), complexes: true, setting: 'steampunk' }, null, 2) + '\n', ...extra });
  const boot = (ai: MockAiModels, files: FileMap) => Kernel.boot({ files, store: memoryStore(), ai });
  const lacks = (k: Kernel) => libraryDeficits(k.libraryState(), Infinity).filter((d) => d.genre === 'props');

  it('un universo già nato li chiede col suo elenco, in una chiamata sola, e solo col generatore', async () => {
    expect(lacks(await boot(new Heard(), old()))).toEqual([]);
    const ai = new Heard({ [PROPS_TASK]: [{ ornaments: listOf('gru') }] }, 'differita');
    const k = await boot(ai, old());
    expect(lacks(k).map((d) => d.key)).toEqual(['props:world']);
    expect(await k.enrich(lacks(k)[0])).toBe(true);
    expect(ai.of(PROPS_TASK)).toHaveLength(1);
    expect(k.files[PROPS_FILE]).toBeDefined();
    expect(ownOrnaments(k.files)).toEqual(listOf('gru').map(plainOrnament));
    expect(lacks(k)).toEqual([]);
  }, 60_000);

  it('uno che ha già i suoi arredi chiede solo gli ornamenti, una volta, e l’elenco che ha resta', async () => {
    const props = writeWorldProps(startingProps('steampunk'));
    const ai = new Heard({ [PROPS_TASK]: [{ ornaments: [] }, { ornaments: listOf('gru') }] }, 'differita');
    const k = await boot(ai, old({ [PROPS_FILE]: props }));
    expect(lacks(k).map((d) => d.key)).toEqual(['props:ornaments']);
    expect(await k.enrich(lacks(k)[0])).toBe(true);
    expect(ai.of(PROPS_TASK)).toHaveLength(2);
    expect(ai.of(PROPS_TASK)[0].prompt).not.toMatch(/Write in "props"/);
    expect(ai.of(PROPS_TASK)[1].prompt).toMatch(/Your answer before did not hold: ornaments: da 4 a 8/);
    expect(k.files[PROPS_FILE]).toBe(props);
    expect(ownOrnaments(k.files)).toEqual(listOf('gru').map(plainOrnament));
    expect(lacks(k)).toEqual([]);
  }, 60_000);

  it('un client non riceve il file: lo leggono solo lo Scultore e l’Artista (regola 8f)', () => {
    const files = world('steampunk', listOf('gru'));
    for (const shown of [playerFiles(files), publicFiles(files)]) {
      expect(shown[ORNAMENTS_FILE]).toBeUndefined();
      expect(JSON.stringify(shown)).not.toContain('gru-0');
      expect(JSON.stringify(shown)).not.toContain('riveted dark iron');
    }
  });
});

describe('una strada non è fatta di copie (T836)', () => {
  it('una casa piccola tiene nel mondo tanti semi quanti ne reggono i controlli; una uguale a ogni seme, uno', async () => {
    // The local models' small house with a stack over its roof here or there, by the seed.
    const close = MOCK_SMALL_HOUSE_PROGRAM.lastIndexOf('</sequence>');
    const varied = `${MOCK_SMALL_HOUSE_PROGRAM.slice(0, close)}<color symbol="#40" value="333333" name="ciminiera"/>${MOCK_SMALL_HOUSE_PROGRAM.slice(close)}`;
    const root = /<sequence values="([^"]*)"/.exec(varied)![1];
    const air = root[0];
    const wall = [...new Set(MOCK_SMALL_HOUSE_PROGRAM.match(/<color symbol="([A-Za-z])"/g)!.map((m) => m.slice(-2, -1)))].join('');
    const program = varied.replace(`values="${root}"`, `values="${root}#40"`).replace('</sequence>', `<one in="${air} [${wall}]" out="#40 *" steps="1" symmetry="()"/><all in="${air} #40" out="#40 *" steps="4" symmetry="()"/><all in="#40${air}" out="*#40" steps="3"/></sequence>`);
    const files = world('steampunk');
    const { r } = await asked(files, request('casa-comune-medium', 'una casa', { dwelling: true }), new Heard({ 'model.sculpt': [program] }));
    expect(r?.seeds).toBe(STRUCTURE_SEEDS);
    const same = await asked(files, request('casa-comune-medium', 'una casa', { dwelling: true }));
    expect(same.r?.seeds).toBeUndefined();
  }, 120_000);
});

// ---------------------------------------------------------------- the parts

const read = (id: string) => fs.readFileSync(`universe/models/${id}.xml`, 'utf8');
const run = (xml: string) => {
  const m = compileMjx(xml, { files: mjxIncludes(xml, (f) => (fs.existsSync(`universe/models/${f}`) ? fs.readFileSync(`universe/models/${f}`, 'utf8') : undefined)) });
  return { m, r: runMjx(m, 1, { deadline: 20_000 }) };
};
const letters = (g: { cells: ArrayLike<number>; alphabet: string[] }) => [...new Set(Array.from(g.cells))].map((c) => g.alphabet[c]);
const cellsOf = (g: { X: number; Y: number; cells: ArrayLike<number>; alphabet: string[] }, letter: string) => {
  const code = g.alphabet.indexOf(letter);
  return Array.from(g.cells).flatMap((c, i) => (c === code ? [[i % g.X, Math.floor(i / g.X) % g.Y, Math.floor(i / (g.X * g.Y))] as const] : []));
};

describe('le parti degli ornamenti (T836)', () => {
  it('ognuna da sola costruisce la sua scena, sta in un corpo a terra, passa il validatore e non lascia segni', () => {
    for (const id of ['part-chimney', 'part-pipe', 'part-clock']) {
      const xml = read(id);
      expect(xml, id).toMatch(/^<!--\n[\s\S]+?\n\n[\s\S]+?Written by lab\/banco\/taglie\/parti\.mjs \(T836; ADR-0182, ADR-0459\)\.\n-->/);
      expect(modelErrors(`models/${id}.xml`, xml), id).toEqual([]);
      const { m, r } = run(xml);
      expect(r.finished, id).toBe(true);
      expect(analyse(r, m.program.palette, { grounded: true }).errors, id).toEqual([]);
      const hidden = Object.entries(m.program.palette).filter(([, e]) => e.hidden).map(([k]) => k);
      for (const l of letters(r.grid)) expect(hidden, `${id}: ${l}`).not.toContain(l);
    }
  }, 60_000);

  it('il comignolo scende fino al tetto, di qualunque pendenza, e il cappello sporge di uno', () => {
    // A roof of two steps, the square over both.
    const { m, r } = run('<sequence values="BR#70#71#72#73" size="20 20 24" symmetry="(xy)"><color symbol="R" value="444444"/><box at="9.5 9.5 0" size="16 16 4" color="R"/><box at="5.5 9.5 4" size="8 16 4" color="R"/><box at="9.5 9.5 16" size="4 4 1" color="#70"/><import file="part-chimney"/></sequence>');
    expect(analyse(r, m.program.palette, { grounded: true }).errors).toEqual([]);
    const sym = (n: number) => String.fromCodePoint(r.grid.alphabet.find((a) => m.program.palette[a]?.name === ({ 71: 'canna del comignolo', 72: 'cappello del comignolo' } as Record<number, string>)[n])!.codePointAt(0)!);
    const shaft = cellsOf(r.grid, sym(71)), cap = cellsOf(r.grid, sym(72));
    // On the low half of the roof it reaches the fourth layer, on the high one the eighth.
    expect(Math.min(...shaft.map((c) => c[2]))).toBe(4);
    expect(new Set(shaft.map((c) => c[2])).size).toBe(12);
    const wide = (cs: ReadonlyArray<readonly [number, number, number]>, a: 0 | 1) => Math.max(...cs.map((c) => c[a])) - Math.min(...cs.map((c) => c[a])) + 1;
    expect([wide(shaft, 0), wide(cap, 0), wide(cap, 1)]).toEqual([4, 6, 6]);
  });

  it('l’orologio guarda fuori dal muro, da ogni lato; il tubo ha una flangia ogni otto celle', () => {
    for (const [at, size] of [['12 16 14', '3 1 1'], ['12 8 14', '3 1 1'], ['21 12 14', '1 3 1'], ['3 12 14', '1 3 1']]) {
      const { m, r } = run(`<sequence values="BW#64#65#66#67" size="24 24 28" symmetry="(xy)"><color symbol="W" value="884444"/><box at="12 12 0" size="17 7 26" color="W"/><box at="${at}" size="${size}" color="#64"/><import file="part-clock"/></sequence>`);
      const face = r.grid.alphabet.find((a) => m.program.palette[a]?.name === 'quadrante')!;
      expect(r.finished).toBe(true);
      // A dial of eleven is some fifty cells of face, whatever way it looks; before a side of six there is no wall for it, but it is drawn all the same.
      expect(cellsOf(r.grid, face).length, at).toBeGreaterThan(40);
    }
    const { m, r } = run(read('part-pipe'));
    const flange = r.grid.alphabet.find((a) => m.program.palette[a]?.name === 'flangia')!;
    const upright = cellsOf(r.grid, flange).filter((c) => c[1] > 11 && c[2] < 25).map((c) => c[2]);
    expect([...new Set(upright)].sort((a, b) => a - b)).toEqual([0, 8, 16, 24]);
  });
});

it('i valori chiusi e i tetti sono quelli che il Contratto dice (T836)', () => {
  expect(ORNAMENT_BEARERS).toEqual(['dwelling', 'public']);
  expect(ORNAMENT_LIMITS).toMatchObject({ least: 4, most: 8 });
});

describe('i segni che mancano si dicono allo Scultore (T836)', () => {
  const close = MOCK_SMALL_HOUSE_PROGRAM.lastIndexOf('</sequence>');
  const values = /<sequence values="([^"]*)"/.exec(MOCK_SMALL_HOUSE_PROGRAM)![1];
  /** The local models' small house with something more at its end: letters of its own, colours, nodes. */
  const house = (letters: string, colours: string, nodes: string) =>
    `${MOCK_SMALL_HOUSE_PROGRAM.slice(0, close)}${colours}${nodes}${MOCK_SMALL_HOUSE_PROGRAM.slice(close)}`.replace(`values="${values}"`, `values="${values}${letters}"`);
  const air = values[0];
  const block = (size: string) => house('#40', '<color symbol="#40" value="333333" name="ciminiera di ferro"/>', `<box at="8 60 0" size="${size}" color="#40"/>`);
  const nowhere = house('#40#41', '<color symbol="#40" value="333333" name="ciminiera di ferro"/><color symbol="#41" hidden="True"/>', `<all in="#41${air}" out="*#40"/>`);
  const ornaments = [sign('ciminiera')];
  const again = async (programs: string[]) => {
    const ai = new Heard({ 'model.sculpt': programs }, 'judged');
    const { r } = await asked(world('steampunk'), request('casa', 'una casa', { ornaments }), ai);
    return { r, prompts: ai.of('model.sculpt').map((c) => c.prompt) };
  };

  it('uno che il programma ha e nessun seme mostra, uno troppo piccolo, nessuno: torna col motivo e i nodi mai applicati', async () => {
    const hidden = await again([nowhere, block('12 6 20')]);
    expect(hidden.prompts).toHaveLength(2);
    expect(hidden.prompts[1]).toMatch(/It does not pass: segni: «ciminiera» è nel programma e non compare a nessun seme provato.*nodi che non hanno mai trovato niente: /);
    expect(hidden.r!.xml).toContain('ciminiera di ferro');
    expect(hidden.r!.xml).not.toContain('#41');
    expect((await again([block('3 3 4'), block('12 6 20')])).prompts[1]).toMatch(/segni: «ciminiera» è di 3 × 4 voxel \(almeno 10 di larghezza e 16 di altezza\)/);
    expect((await again([MOCK_SMALL_HOUSE_PROGRAM, block('12 6 20')])).prompts[1]).toMatch(/segni: nessuno di quelli chiesti \(ciminiera\)/);
    expect((await again([block('12 6 20')])).prompts).toHaveLength(1);
  }, 120_000);

  it('una casa senza segni è una casa: dopo i tentativi entra la prima che regge; coi modelli locali non si chiede niente due volte', async () => {
    const { r, prompts } = await again([MOCK_SMALL_HOUSE_PROGRAM]);
    expect(prompts).toHaveLength(3);
    expect(r).toBeDefined();
    const broken = await again([MOCK_SMALL_HOUSE_PROGRAM, '<sequence values="B"/>']);
    expect(broken.r).toBeDefined();
    const ai = new Heard();
    await asked(world('steampunk'), request('casa', 'una casa', { ornaments }), ai);
    expect(ai.of('model.sculpt')).toHaveLength(1);
  }, 120_000);

  it('quello che fa una parte si trova dalle sue lettere, comunque si chiamino', () => {
    const xml = read('part-chimney');
    const { m, r } = run(xml);
    const o = sign('stack', { part: 'part-chimney' });
    const runs = [{ grid: r.grid, palette: m.program.palette }];
    expect(signsLacking([o], runs, 16, '<import file="part-chimney"/>', { 'part-chimney': xml })).toEqual([]);
    expect(signsLacking([o], runs, 40, '<import file="part-chimney"/>', { 'part-chimney': xml }).join()).toMatch(/«stack» è di 7 × 1[0-9] voxel/);
    expect(signsLacking([o], runs, 16, 'niente', {}).join()).toMatch(/nessuno di quelli chiesti/);
  });
});
