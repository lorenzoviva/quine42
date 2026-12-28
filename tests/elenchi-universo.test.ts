// What the people of a universe ride, its furniture and what its rooms take are its own (T823, ADR-0460; the author's 26/12: «ogni universo deve avere i
// propri»): the Artist writes them with the style guide at the Genesis, over the lists of its theme; what its world does not have goes and no load, no
// client brings it back; a list that does not hold goes back once, then the theme's stays and the ledger says it; a universe born before asks for its own
// once, with the deferred generation, and what it made already stays. Offline: no model is called.

import { describe, expect, it } from 'vitest';
import { MockAiModels } from '../src/kernel/ai/mock';
import type { TextCall } from '../src/kernel/ai/models';
import { listsAsk, OWN_LISTS, roomNeeds, takeLists, type ListsStart } from '../src/kernel/agents/ownlists';
import { PROPS_TASK } from '../src/kernel/agents/props';
import { bundledFiles } from '../src/kernel/bundle';
import { COMUNE } from '../src/kernel/cards';
import { complexSeedInterior } from '../src/kernel/complexinterior';
import { complexModuleOf } from '../src/kernel/complex';
import { SEED_FURNITURE } from '../src/kernel/furniture';
import { Kernel } from '../src/kernel/kernel';
import { libraryDeficits } from '../src/kernel/library';
import { ORNAMENTS_FILE, startingOrnaments, writeWorldOrnaments } from '../src/kernel/ornaments';
import { memoryStore } from '../src/kernel/repo';
import { SEED_RIDES, type SettingRide } from '../src/kernel/rides';
import { furnishingOf, listsOf, ownLists, ridesOf, SETTINGS_LIMITS, writeLists } from '../src/kernel/settingsdata';
import { SETTINGS_FILE, WORLD_THEMES } from '../src/kernel/themes';
import type { FileMap } from '../src/kernel/types';
import { prepareUniverse } from '../src/kernel/universes';
import { Validator } from '../src/kernel/validator';
import { PROPS_FILE, startingProps, writeWorldProps } from '../src/kernel/worldprops';
import { playerChanges, playerFiles, publicFiles } from '../src/session/files';

const theme = (id: string) => WORLD_THEMES.find((t) => t.id === id)!.text;

/** The start of a world of a theme of the seed. */
const startOf = (id: string, o: Partial<ListsStart> = {}): ListsStart => ({
  ...listsOf(bundledFiles, theme(id)),
  asked: { rides: true, furniture: true },
  media: ['water', 'land'],
  roads: false,
  needs: roomNeeds(complexModuleOf(bundledFiles, id)?.units),
  ...o,
});
const askedKinds = Object.entries(SEED_FURNITURE.furniture).flatMap(([key, k]) => (k.request ? [key] : []));
const keep = (...keys: string[]) => keys.map((key) => ({ key }));
const coach = { key: 'line-bus', medium: 'land', request: 'corriera azzurra delle cooperative, che passa ogni mezz’ora', words: ['corriera', 'corriere'], words_en: ['bus', 'buses'], line: true };

/** An answer good for a city: no car, no wardrobe, a vehicle and a piece of furniture of its own (`mark`). */
const answer = (mark: string) => ({
  rides: [...keep('scooter', 'boat'), { key: `${mark}-van`, medium: 'land', request: `${mark}furgone dei mercati, con cui si va per le strade`, words: [`${mark}furgone`], words_en: [`${mark}van`] }, coach],
  furniture: [...keep(...askedKinds.filter((k) => k !== 'wardrobe')), { key: `${mark}-rack`, uses: ['bedroom'], essential: ['bedroom'], request: `${mark}stendino di ferro per i panni, da tenere in camera`, words: [`${mark}stendino`], words_en: [`${mark}rack`] }],
});

/** Local models whose Artist says these fields too, one an answer (the last again), and that remember what they were asked. */
class Heard extends MockAiModels {
  readonly asked: TextCall[] = [];
  constructor(private readonly said: Record<string, Array<Record<string, unknown>>> = {}, name?: string) {
    super();
    this.corruptRate = 0;
    if (name) Object.defineProperty(this, 'name', { value: name });
  }
  of(task: string): TextCall[] {
    return this.asked.filter((c) => c.task === task);
  }
  async text(call: TextCall): Promise<string> {
    this.asked.push(call);
    const text = await super.text(call);
    const mine = this.said[call.task ?? ''];
    return mine ? JSON.stringify({ ...(JSON.parse(text) as object), ...mine[Math.min(this.of(call.task!).length, mine.length) - 1] }) : text;
  }
}

const kindsOf = (files: FileMap) => furnishingOf(files).kinds.map((k) => k.key);

describe('una risposta sopra gli elenchi del tema (T823)', () => {
  it('tenere tutto rende gli elenchi del tema, voce per voce: la risposta è di sole chiavi', () => {
    for (const id of ['medievale', 'steampunk', 'moderno', 'pirates']) {
      const s = startOf(id);
      const t = takeLists({ rides: keep(...s.rides.map((r) => r.key)), furniture: keep(...askedKinds) }, s, []);
      expect(t.why, id).toEqual({});
      expect([t.rides, t.furniture, t.rooms], id).toEqual([s.rides, s.furniture, s.rooms]);
      // And what is asked stays short, the start's lists in it.
      expect(listsAsk({ ...s, roads: true }).length, id).toBeLessThan(3600);
    }
  });

  it('ciò che si toglie va via anche dalle stanze, ciò che è nuovo entra in quelle in cui sta; le parole nella lingua del mondo e in inglese', () => {
    const s = startOf('moderno');
    const t = takeLists(answer('quarz'), s, []);
    expect(t.why).toEqual({});
    expect(t.furniture!.wardrobe).toBeUndefined();
    expect(t.rooms!.bedroom.things).toEqual(['bed', 'quarz-rack']);
    expect(t.rooms!['closet-zone'].things).toEqual(['shelf']);
    expect(t.furniture!['quarz-rack']).toEqual({ uses: ['bedroom'], essential: ['bedroom'], home: true, request: 'quarzstendino di ferro per i panni, da tenere in camera', words: { it: { words: ['quarzstendino'] }, en: { words: ['quarzrack'] } } });
    // The rest is the start's, its functions and its places on the body too.
    expect(t.furniture!.chair).toEqual(s.furniture.chair);
    // Without words a new thing has its noun, and its key in English; one that stays gains words, and never loses those it had.
    const own = takeLists({ rides: [{ key: 'water-taxi', medium: 'water', request: 'Lancia dei tassisti, col tettuccio' }, { key: 'scooter', request: 'pocopino color crema', words: ['Pocopino', 'pocopini'] }] }, { ...s, asked: { rides: true, furniture: false } }, []);
    expect(own.rides![0].words).toEqual({ it: { words: ['lancia'] }, en: { words: ['water taxi'] } });
    expect(own.rides![1].words!.it!.words).toEqual([...s.rides[0].words!.it!.words!, 'pocopino', 'pocopini']);
    // A room said otherwise: its things and its number, by their keys or by a word.
    const rooms = takeLists({ ...answer('quarz'), rooms: [{ id: 'kitchen', things: ['stove', 'tavolo', 'wardrobe', 'acquaio'], count: 4 }] }, s, []).rooms!;
    expect(rooms.kitchen).toEqual({ use: 'kitchen', things: ['stove', 'table', { it: { words: ['acquaio'] } }], count: 4 });
  });

  it.each<[string, Record<string, unknown>, RegExp]>([
    ['nessun elenco', {}, /rides: una lista di voci.*furniture: una lista di voci/s],
    ['una voce due volte', { rides: keep('boat', 'boat') }, /rides\.boat: due volte/],
    ['un mezzo nuovo senza richiesta', { rides: keep('hover') }, /rides\.hover: è nuovo/],
    ['un mezzo del vuoto dove il vuoto non c’è', { rides: [{ key: 'pod', medium: 'void', request: 'navetta' }] }, /rides\.pod\.medium: in questo mondo ci si muove su water, land/],
    ['un nome che le sue parole non dicono', { rides: [{ key: 'gig', medium: 'land', request: 'calesse nero', words: ['biroccio'] }] }, /rides\.gig: "request" comincia col nome della cosa/],
    ['troppi mezzi', { rides: Array.from({ length: 7 }, (_, i) => ({ key: `r-${i}`, medium: 'land', request: `mezzo${i} di qui` })) }, /al più 6 mezzi/],
    ['una stanza senza ciò che deve avere', { furniture: keep('bed', 'stove') }, /la stanza «bathroom» deve avere qualcosa/],
    ['una funzione che non c’è', { furniture: [...keep(...askedKinds), { key: 'rug', uses: ['attic'], request: 'cassone' }] }, /furniture\.rug\.uses/],
    ['ciò che rompe la quarta parete', { furniture: [...keep(...askedKinds), { key: 'box', uses: ['living'], request: 'mobile generato dal kernel della simulazione' }] }, /furniture\.box\.request: «.+» rompe la quarta parete/],
    ['un numero di pezzi fuori', { furniture: keep(...askedKinds), rooms: [{ id: 'kitchen', count: 99 }] }, /rooms\.kitchen\.count/],
  ])('rifiuta %s, col motivo', (_, said, why) => {
    const t = takeLists(said, startOf('moderno'), []);
    expect(Object.values(t.why).flat().join('; ')).toMatch(why);
  });

  it('ogni elenco vale per sé: i mezzi sbagliati non portano via i mobili; le stanze sbagliate lasciano quelle del tema coi mobili nuovi', () => {
    const t = takeLists({ ...answer('quarz'), rides: [], rooms: [{ id: 'kitchen', count: 99 }] }, startOf('moderno'), []);
    expect([!!t.rides, !!t.furniture]).toEqual([false, true]);
    expect(t.rooms!.kitchen).toEqual(SEED_FURNITURE.rooms.kitchen);
    expect(t.rooms!.bedroom.things).toContain('quarz-rack');
    expect(Object.keys(t.why).sort()).toEqual(['rides', 'rooms']);
  });

  it('ciò che una funzione chiede per forza: un altro mobile può prenderne il posto; di una funzione che i suoi edifici non hanno resta quello del seme, che nessuno chiede', () => {
    const s = startOf('moderno');
    const tub = { key: 'steam-stall', uses: ['bathroom'], essential: ['bathroom'], request: 'cabina del vapore di legno', words: ['cabina'] };
    const t = takeLists({ furniture: [...keep('table', 'chair', 'sofa', 'bed', 'fitting', 'vending'), tub] }, { ...s, asked: { rides: false, furniture: true } }, []);
    expect(t.why).toEqual({});
    expect(t.furniture!.bath).toBeUndefined();
    expect(t.rooms!.bathroom.things).toEqual(['steam-stall']);
    expect(t.furniture!['steam-stall'].used).toBe(true);
    expect(s.needs).not.toContain('worship');
    expect(t.furniture!.altar).toEqual(SEED_FURNITURE.furniture.altar);
    // What is only recognised, and never asked for, stays too.
    expect(t.furniture!.bench).toEqual(SEED_FURNITURE.furniture.bench);
  });

  it('il mezzo di linea dove ci sono strade maestre: quello del tema se la risposta non ne ha, o torna col motivo', () => {
    const line: SettingRide = { key: 'bus', medium: 'land', line: true, request: 'autobus di linea', words: { it: { words: ['autobus'] } } };
    const s = startOf('moderno', { roads: true, asked: { rides: true, furniture: false } });
    const plain = s.rides.filter((r) => !r.line);
    const few = { rides: keep('scooter', 'car') };
    expect(takeLists(few, { ...s, rides: [...plain, line] }, []).rides!.at(-1)).toEqual(line);
    // Never past what a setting asks for.
    const many = takeLists({ rides: [...keep('scooter', 'motorbike', 'bicycle', 'car', 'boat'), { key: 'van', medium: 'land', request: 'furgone' }] }, { ...s, rides: [...plain, line] }, []).rides!;
    expect(many).toHaveLength(OWN_LISTS.rides);
    expect(many.filter((r) => r.line)).toEqual([line]);
    const bare = { ...s, rides: plain };
    expect(takeLists(few, bare, []).why.rides!.join()).toMatch(/strade maestre.*"line": true/);
    expect(takeLists(few, bare, [], 'it', true).rides).toHaveLength(2);
    expect(takeLists({ rides: [...few.rides, coach] }, bare, []).rides!.at(-1)).toMatchObject({ key: 'line-bus', line: true });
    expect(takeLists({ rides: [...few.rides, coach, { ...coach, key: 'other' }] }, bare, []).why.rides!.join()).toMatch(/line: true, per un mezzo di terra solo/);
    // Without main roads nobody asks for one.
    expect(takeLists(few, { ...bare, roads: false }, []).why).toEqual({});
    expect(listsAsk({ ...bare, roads: false })).not.toMatch(/by the hour/);
  });

  it('ciò che un mondo ha già fatto resta, e le sue stanze tengono ciò che prendono', () => {
    const s = startOf('moderno', { made: { rides: [{ name: 'Utilitaria verde', medium: 'land' }], furniture: [{ id: 'obj-armadio', name: 'Armadio di noce' }] } });
    expect(listsAsk(s)).toMatch(/car \([^)]*made already: it stays\)/);
    expect(listsAsk(s)).toMatch(/wardrobe \([^)]*made already: it stays\)/);
    const t = takeLists({ ...answer('quarz'), rooms: [{ id: 'bedroom', things: ['quarz-rack'], count: 1 }] }, s, []);
    expect(t.why).toEqual({});
    expect(t.rides!.map((r) => r.key)).toEqual(['scooter', 'boat', 'quarz-van', 'line-bus', 'car']);
    expect(t.furniture!.wardrobe).toEqual(SEED_FURNITURE.furniture.wardrobe);
    expect(t.rooms!.bedroom).toEqual({ use: 'bedroom', count: 2, things: ['bed', 'wardrobe', 'quarz-rack'] });
  });
});

describe('la Genesi scrive gli elenchi del suo universo (T823)', () => {
  const born = async (ai: MockAiModels, text = theme('moderno'), files: FileMap = bundledFiles) => {
    const k = await Kernel.boot({ files, seed: bundledFiles, store: memoryStore(), ai });
    expect(await k.runGenesis(text)).toBe(true);
    return k;
  };

  it('due con lo stesso tema hanno ognuna i suoi, e niente dell’una nell’altra; la libreria chiede quelli; una terza Genesi non tiene quelli di prima', async () => {
    const [a, b] = [new Heard({ 'genesis.style': [answer('quarz')] }), new Heard({ 'genesis.style': [answer('zaffe')] })];
    const [one, two] = [await born(a), await born(b)];
    expect(a.of('genesis.style')).toHaveLength(1);
    expect(a.of('genesis.style')[0].prompt).toMatch(/Write in "rides".*scooter \(«motorino.*Write in "furniture".*table \(«tavolo»/s);
    for (const [k, mine, other] of [[one, 'quarz', 'zaffe'], [two, 'zaffe', 'quarz']] as const) {
      expect(ownLists(k.files).size).toBe(3);
      expect(new Validator({} as never).validateFile(SETTINGS_FILE, k.files[SETTINGS_FILE])).toEqual([]);
      expect(k.settingRides().map((r) => r.key)).toEqual(['scooter', 'boat', `${mine}-van`, 'line-bus']);
      expect(k.files[SETTINGS_FILE]).not.toContain(other);
      const state = k.libraryState();
      expect(kindsOf(k.files)).toContain(`${mine}-rack`);
      expect(kindsOf(k.files)).not.toContain('wardrobe');
      expect([...state.furnitureLacking!, 'x']).not.toContain('wardrobe');
      expect(state.ridesWanted).toBe(4);
      expect(k.faults.list().filter((f) => f.key.includes('world.settings'))).toEqual([]);
    }
    // The Forge is asked its own: the first three of its age.
    const asked = a.of('forge.concept').map((c) => c.prompt).join('\n');
    expect(asked).toMatch(/quarzfurgone dei mercati/);
    expect(asked).not.toMatch(/utilitaria parcheggiata|zaffefurgone/);
    // The furniture of its rooms, as soon as the library has it.
    const lib = [{ id: 'obj-a', name: 'Quarzstendino di ferro' }, { id: 'obj-b', name: 'Armadio' }];
    expect(complexSeedInterior(lib, one.forms.furnishing)!.rules.find((r) => r.use === 'bedroom')!.furniture).toEqual(['obj-a']);
    // Born again with models that write none.
    (one as unknown as { ai: unknown }).ai = new MockAiModels();
    (one.council as unknown as { ai: unknown }).ai = one.ai;
    expect(await one.runGenesis(theme('steampunk'))).toBe(true);
    expect(one.files[SETTINGS_FILE]).not.toMatch(/quarz|whole/);
    expect(one.settingRides().map((r) => r.key)).toEqual(SEED_RIDES.steampunk.map((r) => r.key));
    expect(kindsOf(one.files)).toEqual(kindsOf(bundledFiles));
  }, 240_000);

  it('un tema scritto a mano ha i suoi, senza chiedere altri due mezzi al Narratore', async () => {
    const rides = [{ key: 'seal-sledge', medium: 'water', request: 'slitta tirata dalle foche, con cui si va fra le case', words: ['slitta', 'slitte'] }, { key: 'walker', medium: 'land', request: 'camminatore di canne', words: ['camminatore'] }];
    const ai = new Heard({ 'genesis.style': [{ ...answer('alga'), rides }] });
    const k = await born(ai, '# Tema: Case di corallo in fondo al mare\nGente che vive sotto l’acqua.');
    expect(ai.of('genesis.style')).toHaveLength(1);
    expect(k.settingRides().map((r) => r.key)).toEqual(['seal-sledge', 'walker']);
    expect(Object.keys(JSON.parse(k.files[SETTINGS_FILE]).rides)).toEqual(['own']);
    expect(ai.of('genesis.cast')[0].prompt).not.toMatch(/2 vehicles/);
    expect(ai.of('forge.concept').some((c) => c.prompt.includes('slitta tirata dalle foche'))).toBe(true);
    expect(kindsOf(k.files)).toContain('alga-rack');
  }, 120_000);

  it('ciò che si è tolto non torna alla riapertura, né in un client: gli stessi mobili nelle stesse stanze', async () => {
    const k = await born(new Heard({ 'genesis.style': [answer('quarz')] }));
    const again = prepareUniverse(k.files, bundledFiles);
    expect(again.files[SETTINGS_FILE]).toBe(k.files[SETTINGS_FILE]);
    const seed = { ...bundledFiles, [SETTINGS_FILE]: JSON.stringify({ ...JSON.parse(bundledFiles[SETTINGS_FILE]), furniture: { ...SEED_FURNITURE.furniture, lectern: { uses: ['worship'], request: 'leggio di legno', words: { it: { words: ['leggio'] } } } } }, null, 2) };
    // Not even what a later seed adds; to a universe that has not its own it comes.
    expect(kindsOf(prepareUniverse(k.files, seed).files)).toEqual(kindsOf(k.files));
    const { whole, ...rest } = JSON.parse(k.files[SETTINGS_FILE]);
    expect(whole).toEqual(['rides', 'furniture', 'rooms']);
    expect(kindsOf(prepareUniverse({ ...k.files, [SETTINGS_FILE]: JSON.stringify(rest) }, seed).files)).toEqual(expect.arrayContaining(['wardrobe', 'lectern']));
    const read = (files: FileMap) => ({ rooms: furnishingOf(files).rooms, kinds: furnishingOf(files).kinds.map((x) => [x.key, x.words, x.essential, x.used, x.once, x.seat]) });
    for (const shown of [playerFiles(k.files), publicFiles(k.files), { ...k.files, ...playerChanges(k.files, [SETTINGS_FILE]) } as FileMap]) {
      expect(read(shown)).toEqual(read(k.files));
      expect(kindsOf(shown)).not.toContain('wardrobe');
    }
    // Neither what it rides nor what is asked of the Forge.
    expect(playerFiles(k.files)[SETTINGS_FILE]).not.toMatch(/furgone|"rides"|da tenere in camera/);
  }, 120_000);

  it('un elenco sbagliato torna una volta coi motivi e gli altri valgono; due volte, resta quello del tema e il registro delle mancanze lo dice', async () => {
    const bad = { ...answer('quarz'), furniture: keep('bed') };
    const mended = new Heard({ 'genesis.style': [bad, { ...answer('quarz'), rides: [] }] });
    const k = await born(mended);
    expect(mended.of('genesis.style')).toHaveLength(2);
    expect(mended.of('genesis.style')[1].prompt).toMatch(/the lists in "rides", "furniture" and "rooms" did not hold: furniture: la stanza/);
    expect(ownLists(k.files).size).toBe(3);
    expect(k.settingRides().map((r) => r.key)).toContain('quarz-van');
    expect(k.shortfalls.list().filter((s) => /mobili/.test(s.request))).toEqual([]);

    const never = await born(new Heard({ 'genesis.style': [bad] }));
    expect([...ownLists(never.files)]).toEqual(['rides']);
    expect(kindsOf(never.files)).toEqual(kindsOf(bundledFiles));
    const missing = never.shortfalls.list().filter((s) => /mobili/.test(s.request));
    expect(missing).toMatchObject([{ agent: 'artist', task: 'genesis.style', outcome: 'invalid' }]);
    expect(missing[0].reason).toMatch(/la stanza «/);
  }, 240_000);

  it('coi modelli locali restano quelli del tema, senza mancanze', async () => {
    const k = await born(new MockAiModels());
    expect(k.files[SETTINGS_FILE]).toBe(bundledFiles[SETTINGS_FILE]);
    expect(k.shortfalls.list().some((s) => /mobili/.test(s.request))).toBe(false);
  }, 120_000);
});

describe('un universo già nato li chiede una volta, col generatore (T823)', () => {
  const old = (extra: FileMap = {}): FileMap => ({
    ...bundledFiles,
    'prompts/theme.md': theme('moderno'),
    'universe.json': JSON.stringify({ ...JSON.parse(bundledFiles['universe.json']), complexes: true, setting: 'neapolis' }, null, 2) + '\n',
    [PROPS_FILE]: writeWorldProps(startingProps('moderno')),
    [ORNAMENTS_FILE]: writeWorldOrnaments(startingOrnaments('moderno')),
    ...extra,
  });
  const boot = (ai: MockAiModels, files: FileMap) => Kernel.boot({ files, store: memoryStore(), ai });
  const lacks = (k: Kernel) => libraryDeficits(k.libraryState(), Infinity).filter((d) => d.genre === 'props');

  it('da soli dove il resto c’è già; una volta scritti non si chiedono più; ciò che ha già scolpito resta; paga il mondo', async () => {
    expect(lacks(await boot(new Heard(), old()))).toEqual([]);
    const index = JSON.parse(bundledFiles['models/index.json']);
    index['obj-armadio'] = { class: 'furniture', name: 'Armadio di noce', score: 7 };
    const ai = new Heard({ [PROPS_TASK]: [answer('quarz')] }, 'differita');
    const k = await boot(ai, old({ 'models/obj-armadio.xml': bundledFiles['models/furniture.xml'], 'models/index.json': JSON.stringify(index) }));
    const [d, ...more] = lacks(k);
    expect([d.key, more]).toEqual(['props:lists', []]);
    const props = k.files[PROPS_FILE];
    expect(await k.enrich(d)).toBe(true);
    const [call, ...others] = ai.of(PROPS_TASK);
    expect(others).toEqual([]);
    expect(call.prompt).not.toMatch(/Write in "(props|ornaments)"/);
    expect(call.prompt).toMatch(/wardrobe \([^)]*made already: it stays\)/);
    expect(call.prompt).toMatch(/This world has main roads/);
    expect(call.chi ?? COMUNE).toBe(COMUNE);
    expect(k.files[PROPS_FILE]).toBe(props);
    expect(ownLists(k.files).size).toBe(3);
    expect(kindsOf(k.files)).toEqual(expect.arrayContaining(['wardrobe', 'quarz-rack']));
    expect(k.settingRides().map((r) => r.key)).toEqual(expect.arrayContaining(['quarz-van', 'line-bus']));
    expect(k.repo.log().some((c) => /i mezzi, i mobili e le stanze di questo universo/.test(c.message))).toBe(true);
    // Asked once: neither the generation nor a hand asks again.
    expect(lacks(k)).toEqual([]);
    expect(await k.enrich(d)).toBe(false);
    expect(ai.of(PROPS_TASK)).toHaveLength(1);
  }, 60_000);

  it('con gli arredi, dove mancano anche quelli, in una chiamata sola; due volte sbagliati sono una mancanza e il mondo resta com’era', async () => {
    const ai = new Heard({ [PROPS_TASK]: [{ rides: [], furniture: [] }] }, 'differita');
    const files = old();
    delete files[PROPS_FILE];
    delete files[ORNAMENTS_FILE];
    const k = await boot(ai, files);
    expect(lacks(k).map((d) => d.key)).toEqual(['props:world']);
    expect(await k.enrich(lacks(k)[0])).toBe(true);
    expect(ai.of(PROPS_TASK)).toHaveLength(2);
    expect(k.files[PROPS_FILE]).toBeDefined();
    expect(k.files[SETTINGS_FILE]).toBe(bundledFiles[SETTINGS_FILE]);
    expect(k.shortfalls.list().filter((s) => /mobili/.test(s.request))).toMatchObject([{ agent: 'artist', task: PROPS_TASK, outcome: 'invalid', who: [COMUNE] }]);
    expect(lacks(k).map((d) => d.key)).toEqual(['props:lists']);
  }, 60_000);

  it('i mezzi interi di un universo valgono anche se il suo tema ne ha altri nel seme; un elenco che non regge vale come non scritto', () => {
    const files = { ...bundledFiles, [SETTINGS_FILE]: writeLists(bundledFiles, theme('moderno'), { rides: [SEED_RIDES.western[0]] }) };
    expect(ridesOf(files).moderno).toEqual([SEED_RIDES.western[0]]);
    expect([...ownLists(files)]).toEqual(['rides']);
    const broken = { ...bundledFiles, [SETTINGS_FILE]: JSON.stringify({ ...JSON.parse(files[SETTINGS_FILE]), rides: { moderno: [{ ...SEED_RIDES.western[0], request: 'x'.repeat(SETTINGS_LIMITS.request + 1) }] } }) };
    expect(ownLists(broken).size).toBe(0);
    expect(new Validator({} as never).validateFile(SETTINGS_FILE, JSON.stringify({ ...JSON.parse(files[SETTINGS_FILE]), whole: ['themes'] })).join()).toMatch(/whole: valori tra rides, furniture, rooms/);
  });
});
