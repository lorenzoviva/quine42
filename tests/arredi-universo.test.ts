// The outdoor things of every universe are its own (T834, ADR-0450; the author's 26/12: «ogni universo deve avere i propri»): the list the Artist
// writes at the Genesis with the style guide, checked, sent back once with the reasons, the seed's to start from the second time; a universe born
// before asks for its own once, with the deferred generation, and the world pays; the Sculptor is asked each in the box of its measure; in a
// complex they are things of the world, with a name and words under the cursor, a menu, a light at night. Offline: no model is called.

import { describe, expect, it } from 'vitest';
import { MockAiModels } from '../src/kernel/ai/mock';
import type { TextCall } from '../src/kernel/ai/models';
import { checkProgram, describe as describeRequest, type SculptRequest } from '../src/kernel/agents/sculptor';
import { propsOfAnswer, propsProblems, PROPS_TASK } from '../src/kernel/agents/props';
import { bundledFiles } from '../src/kernel/bundle';
import { allCards, COMUNE } from '../src/kernel/cards';
import { complexModelId } from '../src/kernel/complex';
import type { FittedComp } from '../src/kernel/fitted';
import type { FormComp } from '../src/kernel/forms';
import { Kernel } from '../src/kernel/kernel';
import { LIBRARY_TASKS, libraryDeficits, orderDeficits } from '../src/kernel/library';
import { librarySooner } from '../src/kernel/deferred';
import { memoryStore } from '../src/kernel/repo';
import { SETTINGS_FILE, WORLD_THEMES } from '../src/kernel/themes';
import type { FileMap } from '../src/kernel/types';
import { Validator } from '../src/kernel/validator';
import { ownProps, plainProp, propModelId, PROPS_FILE, PROPS_LIMITS, propsByThemeErrors, propsOf, SEED_PROPS, startingProps, tooSmall, worldPropsErrors, writeWorldProps, type PropPlace, type WorldProp } from '../src/kernel/worldprops';
import { classOf } from '../src/mj/classes';
import { liftOf, SteadyLights } from '../src/render/steadylights';
import { playerChanges, playerFiles, publicFiles } from '../src/session/files';
import { DT } from './espressivita/banco';

const THEME = WORLD_THEMES.find((t) => t.id === 'moderno')!.text;
const ALL: PropPlace[] = ['yard', 'garden', 'lane', 'street'];

/** A thing of a list by its key, good but for what is changed. */
const thing = (key: string, o: Partial<WorldProp> = {}): WorldProp => ({ key, name: `il ${key}`, description: `Un ${key} di qui.`, look: `a ${key}`, class: 'furniture', places: ALL, tiles: [1, 1, 1], ...o });
/** The same as an answer writes it: its measures one by one. */
const said = (t: WorldProp) => {
  const { tiles: [width, depth, height], ...rest } = t;
  return { ...rest, width, depth, height, weight: t.weight ?? 1, tall: false, light: t.light ?? false };
};
/** A list that holds for a city with roofs, yards, gardens and streets: twelve things with a name of their own (`mark`). */
const listOf = (mark: string): WorldProp[] =>
  Array.from({ length: 12 }, (_, i) => thing(`${mark}-${i}`, { name: `${mark} ${i}`, places: i < 3 ? ['roof', 'yard'] : ALL, ...(i === 4 ? { tiles: [3, 1, 1] as [number, number, number] } : {}), ...(i === 5 ? { light: true as const } : {}) }));

/** Local models whose Artist writes the lists given, one an answer (the last again), and that remember what they were asked. */
class Lists extends MockAiModels {
  readonly asked: TextCall[] = [];
  constructor(private readonly lists: unknown[], private readonly task = 'genesis.style', name?: string) {
    super();
    this.corruptRate = 0;
    if (name) Object.defineProperty(this, 'name', { value: name });
  }
  of(task: string): TextCall[] {
    return this.asked.filter((c) => c.task === task);
  }
  async text(call: TextCall): Promise<string> {
    this.asked.push(call);
    const n = this.of(this.task).length;
    const answer = await super.text(call);
    if (call.task !== this.task) return answer;
    return JSON.stringify({ ...(JSON.parse(answer) as object), props: this.lists[Math.min(n, this.lists.length) - 1] });
  }
}

describe('l’elenco: che cosa vi sta (T834)', () => {
  it('quelli del seme, un tema per volta: reggono, e in una città moderna non c’è un pozzo; quelli dell’autore per neapolis non sono di un tema', () => {
    expect(Object.keys(SEED_PROPS)).toEqual([...WORLD_THEMES.map((t) => t.id), 'own']);
    expect(propsByThemeErrors(SEED_PROPS)).toEqual([]);
    for (const [id, list] of Object.entries(SEED_PROPS)) expect(worldPropsErrors(list, ['yard', 'garden', 'street']), id).toEqual([]);
    const city = SEED_PROPS.moderno.map((t) => t.key);
    expect(city).toEqual(expect.arrayContaining(['bench', 'bin', 'planter', 'bike-rack', 'dumpster', 'antenna']));
    for (const old of ['well', 'washhouse', 'trough', 'cart']) expect(city, old).not.toContain(old);
    expect(Object.values(SEED_PROPS).flat().some((t) => /semaforo|idrante|pompieri|parchimetro|cartellone/i.test(t.name))).toBe(false);
    expect(SEED_PROPS.moderno.find((t) => t.key === 'bench')!.tiles[0]).toBe(3);
    // A theme written by hand starts from things of no age.
    expect(startingProps('un tema di nessuno')).toBe(SEED_PROPS.own);
  });

  it.each<[string, Partial<WorldProp> | Record<string, unknown>, RegExp]>([
    ['una chiave che non è un nome semplice', { key: 'La Panca' }, /key: un nome semplice/],
    ['un nome troppo lungo', { name: 'x'.repeat(41) }, /name: da 1 a 40/],
    ['una classe in cui si entra', { class: 'structure' }, /class: una tra/],
    ['un posto che non c’è', { places: ['roof', 'kitchen'] }, /places: uno o più tra/],
    ['una misura che non è a mezzi', { tiles: [1.3, 1, 1] }, /tiles: \[larghezza, profondità, altezza\]/],
    ['più larga di due vani', { tiles: [4, 1, 1] }, /al più 3 × 1.5 × 3/],
    ['profonda e bassa: non ci si passa sotto', { tiles: [2, 1.5, 1] }, /più profondo di 1 casella/],
    ['troppo alta per un tetto', { places: ['roof'], tiles: [1, 1, 2] }, /su un tetto al più 1.5/],
    ['un peso fuori', { weight: 9 }, /weight: intero da 1 a 5/],
    ['un codice nel testo', { description: '<b>panca</b>' }, /description: da 1 a 200/],
  ])('rifiuta %s', (_, bad, why) => {
    expect(worldPropsErrors([{ ...thing('panca'), ...bad }]).join('; ')).toMatch(why);
  });

  it('rifiuta un elenco troppo lungo, una cosa due volte, un posto del mondo senza abbastanza cose; il validatore lo dice del file', () => {
    expect(worldPropsErrors(Array.from({ length: PROPS_LIMITS.most + 1 }, (_, i) => thing(`cosa-${i}`))).join()).toMatch(/al più 20 cose/);
    expect(worldPropsErrors([thing('panca'), thing('panca')]).join()).toMatch(/props\.panca: due volte/);
    const few = Array.from({ length: 8 }, (_, i) => thing(`cosa-${i}`, { places: ['yard'] }));
    expect(worldPropsErrors(few, ['yard'])).toEqual([]);
    expect(worldPropsErrors(few, ['yard', 'street'])).toEqual(['props: per il posto "street" almeno 2 cose (sono 0)']);
    expect(worldPropsErrors([thing('panca')], ['yard']).join()).toMatch(/almeno 8 cose/);
    const v = new Validator({} as never);
    expect(v.validateFile(PROPS_FILE, writeWorldProps(few))).toEqual([]);
    expect(v.validateFile(PROPS_FILE, '{"props":[{"key":"x"}]}').join()).toMatch(/world\/props\.json/);
  });

  it('la risposta: misure a mezzi col lato lungo davanti, ciò che è falso non si scrive; ciò che rompe la quarta parete torna col motivo', () => {
    const list = propsOfAnswer({ props: [{ ...said(thing('panca')), key: ' Panca Lunga ', width: 1, depth: 2.9, height: 0.8, weight: 12 }] });
    expect(list).toEqual([{ ...thing('panca-lunga', { name: 'il panca', description: 'Un panca di qui.', look: 'a panca' }), tiles: [3, 1, 1], weight: 5 }]);
    const wall = listOf('cosa');
    wall[2] = { ...wall[2], description: 'Un voxel della simulazione, generato dal kernel.' };
    expect(propsProblems(wall, ['yard'], []).join()).toMatch(/props\.cosa-2: «.+» rompe la quarta parete/);
  });
});

describe('la Genesi scrive l’elenco del suo universo (T834)', () => {
  const born = async (ai: MockAiModels) => {
    const k = await Kernel.boot({ files: bundledFiles, store: memoryStore(), ai });
    expect(await k.runGenesis(THEME)).toBe(true);
    return k;
  };

  it('due Genesi con lo stesso tema e risposte diverse hanno ognuna il suo, e niente dell’una nell’altra; una seconda Genesi non tiene quello di prima', async () => {
    const [a, b] = [new Lists([listOf('ringhiera').map(said)]), new Lists([listOf('fontanile').map(said)])];
    const [one, two] = [await born(a), await born(b)];
    expect(ownProps(one.files)).toEqual(listOf('ringhiera').map(plainProp));
    expect(ownProps(two.files)).toEqual(listOf('fontanile').map(plainProp));
    // What the world asks the Sculptor for, what its complexes may wear: its own list alone.
    const setting = one.complexModule()!.setting;
    expect(propsOf(one.files, setting).every((t) => t.key.startsWith('ringhiera'))).toBe(true);
    expect(propsOf(two.files, setting).some((t) => t.key.startsWith('ringhiera') || SEED_PROPS.moderno.some((s) => s.key === t.key))).toBe(false);
    // With the guide, in one call; the example of its age in the request, and the places its towns have.
    expect(a.of('genesis.style')).toHaveLength(1);
    expect(a.of('genesis.style')[0].prompt).toMatch(/Write in "props" the outdoor things of the towns of this world.*\bbench \(3×1×1;/s);
    for (const place of ['roof', 'yard', 'garden', 'street']) expect(a.of('genesis.style')[0].prompt).toMatch(new RegExp(`for each of: [^.]*\\b${place}\\b`));
    expect(a.of(PROPS_TASK)).toEqual([]);
    // Born again with models that write none: the list of the world of before is gone with it.
    (one as unknown as { ai: unknown }).ai = new MockAiModels();
    (one.council as unknown as { ai: unknown }).ai = one.ai;
    expect(await one.runGenesis(THEME)).toBe(true);
    expect(one.files[PROPS_FILE]).toBeUndefined();
  }, 180_000);

  it('un elenco che non regge torna una volta col motivo, e la guida resta quella; la seconda volta quello da cui parte la sua epoca, e una mancanza', async () => {
    const bad = listOf('cosa').map((t, i) => said(i === 1 ? { ...t, tiles: [7, 1, 1] } : t));
    const mended = new Lists([bad, listOf('cosa').map(said)]);
    const k = await born(mended);
    const asked = mended.of('genesis.style');
    expect(asked).toHaveLength(2);
    expect(asked[1].prompt).toMatch(/the list in "props" did not hold: props\.cosa-1\.tiles/);
    expect(ownProps(k.files)).toEqual(listOf('cosa').map(plainProp));
    expect(k.shortfalls.list().some((s) => s.task === 'genesis.style')).toBe(false);

    const never = new Lists([bad]);
    const w = await born(never);
    expect(never.of('genesis.style')).toHaveLength(2);
    expect(w.files[PROPS_FILE]).toBeUndefined();
    expect(propsOf(w.files, 'neapolis')).toBe(SEED_PROPS.moderno);
    const missing = w.shortfalls.list().filter((s) => s.task === 'genesis.style');
    expect(missing).toHaveLength(1);
    expect(missing[0]).toMatchObject({ agent: 'artist', outcome: 'invalid' });
    expect(missing[0].reason).toMatch(/cosa-1/);
  }, 180_000);

  it('coi modelli locali nessun elenco e nessuna mancanza: quello da cui parte la sua epoca', async () => {
    const k = await born(new MockAiModels());
    expect(k.files[PROPS_FILE]).toBeUndefined();
    expect(k.shortfalls.list().some((s) => /arredi/.test(s.request))).toBe(false);
  }, 120_000);
});

describe('un universo già nato chiede il suo una volta, col generatore (T834)', () => {
  const files = (extra: FileMap = {}): FileMap => ({ ...bundledFiles, 'universe.json': JSON.stringify({ ...JSON.parse(bundledFiles['universe.json']), complexes: true, setting: 'aurora' }, null, 2) + '\n', ...extra });
  const boot = async (ai: MockAiModels, f = files()) => Kernel.boot({ files: f, store: memoryStore(), ai });
  const lacks = (k: Kernel) => libraryDeficits(k.libraryState(), Infinity).filter((d) => d.genre === 'props');

  it('solo la generazione differita chiede l’elenco intero; scritto una volta non si chiede più; paga il mondo', async () => {
    // While one plays, what stands in the towns one knows does not change.
    expect(lacks(await boot(new Lists([listOf('pietra').map(said)], PROPS_TASK)))).toEqual([]);
    const ai = new Lists([listOf('pietra').map(said)], PROPS_TASK, 'differita');
    const k = await boot(ai);
    const [d] = lacks(k);
    expect(d).toMatchObject({ key: 'props:world', genre: 'props' });
    expect(LIBRARY_TASKS.props).toBe(PROPS_TASK);
    // Before the models of the towns, which are sculpted from it.
    expect(librarySooner(d)).toBe(0);
    expect(orderDeficits([d])).toEqual([d]);
    expect(await k.enrich(d)).toBe(true);
    expect(ownProps(k.files)).toEqual(listOf('pietra').map(plainProp));
    expect(ai.of(PROPS_TASK)).toHaveLength(1);
    expect(ai.of(PROPS_TASK)[0].chi ?? COMUNE).toBe(COMUNE);
    expect(k.repo.log().some((c) => /arredi all’aperto di questo universo/.test(c.message))).toBe(true);
    expect(allCards(k.files).filter((c) => c.id.includes('props')).every((c) => c.payer === COMUNE)).toBe(true);
    expect(lacks(k)).toEqual([]);
    // Asked again by hand it writes nothing: the world has its own.
    expect(await k.enrich(d)).toBe(false);
    expect(ai.of(PROPS_TASK)).toHaveLength(1);
  }, 60_000);

  it('ciò che era già scolpito è detto a chi scrive, che ne tiene la chiave; un elenco sbagliato due volte è una mancanza e il mondo resta com’era', async () => {
    const index = JSON.parse(bundledFiles['models/index.json']);
    index['prop-aurora-well'] = { class: 'building', name: 'pozzo', score: 7 };
    const sculpted = files({ 'models/prop-aurora-well.xml': bundledFiles['models/furniture.xml'], 'models/index.json': JSON.stringify(index) });
    const ai = new Lists([[thing('sola')].map(said)], PROPS_TASK, 'differita');
    const k = await boot(ai, sculpted);
    expect(await k.enrich(lacks(k)[0])).toBe(false);
    const asked = ai.of(PROPS_TASK);
    expect(asked).toHaveLength(2);
    expect(asked[0].prompt).toMatch(/were sculpted already in this world: well «pozzo»/);
    expect(asked[1].prompt).toMatch(/Your answer before did not hold: props: almeno 8 cose/);
    expect(k.files[PROPS_FILE]).toBeUndefined();
    expect(k.shortfalls.list().find((s) => s.task === PROPS_TASK)).toMatchObject({ agent: 'artist', outcome: 'invalid', who: [COMUNE] });
  }, 60_000);

  it('a mondo acceso chiede solo ciò che manca a un posto dei suoi abitati, e l’elenco che ha resta', async () => {
    const own = listOf('pietra').map((t) => ({ ...t, places: t.places.filter((p) => p !== 'lane') }));
    const more = [thing('lanterna', { places: ['lane'], light: true }), thing('soglia', { places: ['lane', 'street'] })];
    const ai = new Lists([more.map(said)], PROPS_TASK);
    const k = await boot(ai, files({ [PROPS_FILE]: writeWorldProps(own) }));
    expect(lacks(k).map((d) => d.key)).toEqual(['props:lane']);
    expect(await k.enrich(lacks(k)[0])).toBe(true);
    expect(ownProps(k.files)).toEqual([...own, ...more].map(plainProp));
    expect(ai.of(PROPS_TASK)[0].prompt).toMatch(/has its outdoor things already: pietra 0/);
    expect(lacks(k)).toEqual([]);
  }, 60_000);
});

describe('ciò che esce a un client (T834, regola 8f)', () => {
  it('la voce senza ciò che si dice allo Scultore; lo stesso elenco del mondo; niente dei cataloghi del seme', () => {
    const files = { ...bundledFiles, [PROPS_FILE]: writeWorldProps(listOf('pietra')) };
    const shown = playerFiles(files);
    expect(shown[PROPS_FILE]).not.toMatch(/look/);
    const [a, b] = [propsOf(files, 'aurora'), propsOf(shown, 'aurora')];
    expect(b.map(({ look: _l, ...t }) => t)).toEqual(a.map(({ look: _l, ...t }) => t));
    expect(JSON.parse(shown[SETTINGS_FILE]).props).toBeUndefined();
    expect(publicFiles(files)[PROPS_FILE]).toBe(shown[PROPS_FILE]);
    // Written while one plays it goes to who is there, and gone it goes too.
    expect(playerChanges(files, [PROPS_FILE])[PROPS_FILE]).toBe(shown[PROPS_FILE]);
    expect(playerChanges(bundledFiles, [PROPS_FILE])).toEqual({ [PROPS_FILE]: null });
    // A list that does not hold says nothing, here and there.
    const broken = { ...bundledFiles, [PROPS_FILE]: JSON.stringify({ props: [{ ...thing('panca'), tiles: [9, 9, 9] }] }) };
    expect(propsOf(broken, 'aurora')).toBe(SEED_PROPS.medievale);
    expect(propsOf(playerFiles(broken), 'aurora')).toBe(SEED_PROPS.medievale);
  });
});

describe('lo Scultore la scolpisce nella sua misura (T834)', () => {
  const bench: SculptRequest = { id: 'prop-aurora-bench', nome: 'panca', aspetto: 'a long bench', classe: 'furniture', tiles: [3, 1, 1] };
  const cls = { ...classOf('furniture')!, tiles: [3, 1, 1] as [number, number, number] };
  const xml = (w: number, glow = '') => `<sequence values="BwF" size="60 20 20"><color symbol="w" value="7a5a3a"/><color symbol="F" value="ffcc55"${glow}/><box at="30 10 0" size="${w} 8 17" color="w"/><box at="30 10 17" size="4 4 2" color="F"/></sequence>`;

  it('la richiesta dice la scatola e la luce; un modello che ne riempie troppo poca torna col motivo, e così ciò che non fa luce', () => {
    const ask = describeRequest({ ...bench, light: true }, cls);
    expect(ask).toMatch(/box 60 × 20 × 20 voxels/);
    expect(ask).toMatch(/Its box is its own, 3 × 1 × 1 tiles: 60 voxels wide along x/);
    expect(ask).toMatch(/glow="True"/);
    expect(checkProgram(xml(56), cls, undefined, {}, { measured: true }).error).toBeUndefined();
    expect(checkProgram(xml(20), cls, undefined, {}, { measured: true }).error).toMatch(/misura: largo 19 voxel su 60 .almeno 45/);
    expect(checkProgram(xml(20), cls).error).toBeUndefined();
    expect(checkProgram(xml(56), cls, undefined, {}, { measured: true, light: true }).error).toMatch(/luce: fa luce di notte/);
    expect(checkProgram(xml(56, ' glow="True"'), cls, undefined, {}, { measured: true, light: true }).error).toBeUndefined();
  });

  it('un modello di prima troppo corto per la sua cosa non basta: è di un’altra', () => {
    expect(tooSmall({ tiles: [3, 1, 1] }, [1, 1, 1])).toBe(true);
    expect(tooSmall({ tiles: [3, 1, 1] }, [2.5, 1, 1])).toBe(false);
    expect(tooSmall({ tiles: [1, 1, 3] }, [1, 1, 1])).toBe(true);
    expect(tooSmall({ tiles: [1.5, 1.5, 2.5] }, [2, 2, 3])).toBe(false);
    expect(tooSmall({ tiles: [0.5, 0.5, 1.5] }, [2.5, 2.5, 2.5])).toBe(true);
    expect(tooSmall({ tiles: [1, 1, 1] }, undefined)).toBe(false);
  });
});

describe('in un complesso sono cose del mondo (T834)', () => {
  const BENCH = '<sequence values="Bw" size="60 20 20"><color symbol="w" value="7a5a3a"/><box at="30 10 0" size="56 8 8" color="w"/><box at="30 7 8" size="56 2 8" color="w"/></sequence>';
  const LAMP = '<sequence values="BpGY" size="10 10 50"><color symbol="p" value="333a44"/><color symbol="G" value="d8eef2" alpha="0.35"/><color symbol="Y" value="ffcc55" glow="True"/><box at="5 5 0" size="4 4 40" color="p"/><box at="5 5 40" size="8 8 8" color="G"/><box at="5 5 42" size="4 4 4" color="Y"/><box at="5 5 48" size="8 8 2" color="p"/></sequence>';
  const LIST = [
    thing('bench', { name: 'panca lunga', description: 'Tre ci stanno comodi, quattro si vogliono bene.', tiles: [3, 1, 1] }),
    thing('lamp', { name: 'lume a olio', description: 'Lo accende chi rientra per ultimo.', class: 'monument', tiles: [0.5, 0.5, 2.5], light: true }),
  ];
  const files = (): FileMap => {
    const index = JSON.parse(bundledFiles['models/index.json']);
    index['prop-aurora-bench'] = { class: 'furniture', name: 'un nome di prima', score: 7 };
    index['prop-aurora-lamp'] = { class: 'monument', name: 'un altro nome', score: 7 };
    return {
      ...bundledFiles,
      'universe.json': JSON.stringify({ ...JSON.parse(bundledFiles['universe.json']), complexes: true, setting: 'aurora' }, null, 2) + '\n',
      [PROPS_FILE]: writeWorldProps(LIST),
      'models/prop-aurora-bench.xml': BENCH,
      'models/prop-aurora-lamp.xml': LAMP,
      'models/index.json': JSON.stringify(index),
    };
  };
  const MODEL = complexModelId('aurora', 'lot');
  const world = async (f = files()) => {
    const k = await Kernel.boot({ files: f, store: memoryStore(), ai: new MockAiModels() });
    const at = { x: 5.5, y: 5.5 };
    const sid = k.spawnModuleEntity(k.modules.get('object.well')!, at.x, at.y, undefined, 'test#complesso');
    Object.assign(k.ecs.get(sid, 'form') as FormComp, { model: MODEL, seed: 1, yaw: 0 });
    k.ecs.set(sid, 'structure', { concept: 'il borgo di prova', class: 'structure', model: MODEL });
    const form = (await k.forms.settled(MODEL, 1))!;
    k.tick(DT);
    const things = k.ecs.query('fitted').filter((id) => (k.ecs.get(id, 'fitted') as FittedComp).about !== undefined);
    return { k, sid, form, things };
  };
  const named = (k: Kernel, ids: number[], name: string) => ids.filter((id) => (k.ecs.get(id, 'fitted') as FittedComp).name === name);

  it('ogni arredo ha il suo nome e le sue parole sotto il puntatore, si esamina, ci si fa altro, e tolto lascia il complesso', async () => {
    const { k, sid, form, things } = await world();
    const placed = (form.result!.furniture ?? []).filter((p) => p.prop);
    expect(placed.length).toBeGreaterThan(3);
    expect(things).toHaveLength(placed.length);
    const benches = named(k, things, 'panca lunga'), lamps = named(k, things, 'lume a olio');
    expect(benches.length).toBeGreaterThan(0);
    expect(lamps.length).toBeGreaterThan(0);
    // Three tiles long, wherever it stands.
    for (const id of benches) {
      const f: FittedComp = k.ecs.get(id, 'fitted');
      expect(Math.max(f.hx, f.hy) * 2).toBeGreaterThan(2.7);
    }
    const { ox, oy } = (k as unknown as { offset(): { ox: number; oy: number } }).offset();
    for (const id of things) {
      const p = k.ecs.get(id, 'pos'), f: FittedComp = k.ecs.get(id, 'fitted');
      if (Math.abs(p.z - (k as unknown as { feetNow(): number }).feetNow()) > 0.5) continue;
      expect(k.hoverAt(p.x - ox, p.y - oy)).toMatchObject({ kind: 'entity', name: f.name, description: LIST.find((t) => t.name === f.name)!.description });
    }
    // Without the Council what one reads of it is its description, never «un mobile».
    const bench = benches[0];
    expect(k.actionsFor(bench).map((a) => a.id)).toEqual(expect.arrayContaining(['esamina', 'altro']));
    k.councilAbsent = () => true;
    let read = '';
    k.bus.on('ui:dialog', (e: { text: string }) => void (read = e.text));
    await k.perform(bench, 'esamina');
    expect(read).toContain('Tre ci stanno comodi');
    // Gone, its voxels leave the complex, and only its own.
    const before = placed.find((p) => p.prop === 'bench')!;
    (k as unknown as { breakEntity(id: number): void }).breakEntity(bench);
    k.tick(DT);
    const fc: FormComp = k.ecs.get(sid, 'form');
    expect(fc.out).toHaveLength(1);
    expect(before.cells!.length).toBeGreaterThan(300);
  }, 120_000);

  it('i mobili delle case sono gli stessi, qualunque cosa stia nei cortili', async () => {
    const f = files();
    const rules = { rules: [{ use: 'kitchen', furniture: ['tavolo', 'furniture'], count: 3 }, { use: 'bedroom', furniture: ['letto'], count: 2 }] };
    f['models/index.json'] = JSON.stringify({ ...JSON.parse(f['models/index.json']), [MODEL]: { class: 'structure', size: 'huge', interior: rules } });
    const { 'models/prop-aurora-bench.xml': _b, 'models/prop-aurora-lamp.xml': _l, ...bare } = f;
    const inside = async (own: FileMap) => {
      const k = await Kernel.boot({ files: own, store: memoryStore(), ai: new MockAiModels() });
      return (await k.forms.settled(MODEL, 1))!.result!.furniture ?? [];
    };
    const [without, withThings] = [await inside(bare), await inside(f)];
    expect(without.some((p) => p.prop)).toBe(false);
    expect(withThings.some((p) => p.prop)).toBe(true);
    expect(without.length).toBeGreaterThan(3);
    expect(withThings.filter((p) => !p.prop).map((p) => [p.id, p.box])).toEqual(without.map((p) => [p.id, p.box]));
  }, 240_000);

  it('di notte fanno luce, anche con la fiamma dietro un vetro, alte com’è alta la fiamma; di giorno no', async () => {
    const { k, form, things } = await world();
    const lamps = named(k, things, 'lume a olio');
    // The flame and the glass are the lamp's in the complex too.
    const looks = Object.values(form.result!.palette);
    expect(looks.some((e) => e.glow && e.color === '#ffcc55')).toBe(true);
    expect(looks.some((e) => e.alpha === 0.35)).toBe(true);
    const lit = () => lamps.map((id) => k.ecs.get(id, 'light')?.lit);
    let day = 1;
    k.daylight = () => day;
    const later = () => {
      for (let i = 0; i < 70; i++) k.tick(DT);
    };
    later();
    expect(new Set(lit())).toEqual(new Set([false]));
    day = 0.1;
    later();
    expect(new Set(lit())).toEqual(new Set([true]));
    const l = k.ecs.get(lamps[0], 'light');
    expect(l).toMatchObject({ color: '#ffcc55', night: true, radius: Kernel.LAMP_REACH });
    expect(l.high).toBeGreaterThan(1.8);
    expect(l.high).toBeLessThan(2.6);
    day = 1;
    later();
    expect(new Set(lit())).toEqual(new Set([false]));
    // Nothing else of the complex got one.
    expect(k.ecs.query('light', 'fitted').sort()).toEqual([...lamps].sort());
  }, 120_000);

  it('una luce appesa si disegna alla sua altezza, dentro le luci che il renderer ha', () => {
    const lights = new SteadyLights(2);
    const lamp = (id: number, x: number, z?: number) => ({ id, x, y: 0, ...(z !== undefined ? { z, high: z } : {}), reach: 5, color: [1, 1, 0] as const });
    for (let i = 0; i < 30; i++) lights.update([lamp(1, 0, 2.4), lamp(2, 5), lamp(3, 9, 1)], 0.05);
    expect(lights.slots.map((s) => s?.z)).toEqual([2.4, undefined]);
    expect(lights.slots.every((s) => s!.level === 1)).toBe(true);
    // Stronger for hanging high, so that the ground under a post is lit; never past three times.
    expect([liftOf(undefined), liftOf(0.9), liftOf(20)]).toEqual([1, 1, 3]);
    expect(liftOf(2.1)).toBeGreaterThan(2);
  });

  it('la panca corta che il mondo aveva resta finché non c’è quella lunga, che si chiede allo Scultore con lo stesso nome', async () => {
    const f = files();
    f['models/prop-aurora-bench.xml'] = bundledFiles['models/furniture.xml'];
    const { k, sid, things } = await world(f);
    const short = named(k, things, 'panca lunga');
    expect(short.length).toBeGreaterThan(0);
    for (const id of short) expect(Math.max((k.ecs.get(id, 'fitted') as FittedComp).hx, (k.ecs.get(id, 'fitted') as FittedComp).hy) * 2).toBeLessThan(1.2);
    expect(k.ecs.get(sid, 'structure').model).toBe(MODEL);
    const asked = k.sculpting.missing(true).filter((r) => r.id.startsWith('prop-aurora-'));
    expect(asked.map((r) => r.id)).toEqual([propModelId('aurora', 'bench')]);
    expect(asked[0]).toMatchObject({ nome: 'panca lunga', tiles: [3, 1, 1], aspetto: 'a bench' });
    // Nothing of the library stands for it but what is as long.
    expect(k.sculpting.reuseOptions(asked[0]).map((o) => o.id)).toEqual([]);
  }, 120_000);
});
