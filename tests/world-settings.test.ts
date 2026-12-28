// T778 (ADR-0443, study § 6.1): the catalogues of the settings as data of the seed (`world.settings`): the themes of the Genesis, the vehicles of
// each setting, the furniture of the rooms. The lists of words are the expressions the kernel had until then (`cataloghi-di-prima.ts`), word by word
// and on every name of the libraries of the nine universes; the Genesis, the generator and `upgradeFromSeed` need no universe; a universe has its
// own vehicles and furniture, the rooms of a client the server's; a catalogue that does not hold is refused, and the seed's stands. Offline.

import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { MockAiModels } from '../src/kernel/ai/mock';
import type { TextCall } from '../src/kernel/ai/models';
import { bundledFiles } from '../src/kernel/bundle';
import { complexSeedInterior } from '../src/kernel/complexinterior';
import { INTERIOR_LIMITS } from '../src/kernel/furnish';
import { FURNITURE_KINDS, essentials, furnitureKind, furnitureLacking, isKind, SEED_FURNISHING, SEED_FURNITURE, wantedFurniture } from '../src/kernel/furniture';
import { HYDRO_DRY } from '../src/kernel/hydro';
import { Kernel } from '../src/kernel/kernel';
import { memoryStore } from '../src/kernel/repo';
import { asksRide, isRide, OWN_RIDES, rideHead, SEED_RIDES, SETTING_RIDES, settingRides } from '../src/kernel/rides';
import { hashStr, hex } from '../src/kernel/rng';
import type { Sandbox } from '../src/kernel/sandbox';
import { FURNISHING_FIELDS, furnishingOf, furnitureErrors, ridesErrors, ridesOf, roomsErrors, SETTINGS_FIELDS, SETTINGS_LIMITS, themesErrors, timelessErrors } from '../src/kernel/settingsdata';
import { SETTINGS_FILE, SETTINGS_MODULE, themeOfText, TIMELESS_LAYOUTS, WORLD_THEMES } from '../src/kernel/themes';
import type { FileMap } from '../src/kernel/types';
import { SEED_FILE, seedHashes, upgradeFromSeed } from '../src/kernel/universes';
import { Validator } from '../src/kernel/validator';
import type { VehicleMedium } from '../src/kernel/vehicle';
import { KERNEL_VERSION } from '../src/kernel/version';
import { namesOne, tokensOf, WORD_LIMITS, wordsErrors, type WordsByLanguage } from '../src/kernel/wordlists';
import { playerChanges, playerFiles, publicFiles } from '../src/session/files';
import { parseArgs } from '../tools/generazione/genera';
import {
  asksRideBefore,
  ESSENTIAL_BEFORE,
  FURNITURE_WORDS_BEFORE,
  headBefore,
  isKindBefore,
  isRideBefore,
  KINDS_BEFORE,
  OWN_RIDES_BEFORE,
  RIDES_BEFORE,
  ROOMS_BEFORE,
  seedRulesBefore,
  ZONES_BEFORE,
} from './cataloghi-di-prima';

/** Every name of the libraries of the six copies of the run 4 and of the three worlds of T743 (`cataloghi-registra.ts --nomi`). */
const NAMES = JSON.parse(readFileSync('tests/fixtures/nomi-librerie.json', 'utf8')) as Record<'models' | 'modules', Array<[string, string]>>;
const PIECES = [...NAMES.models, ...NAMES.modules].map(([id, name]) => ({ id, name }));

const manifest = JSON.parse(bundledFiles[SETTINGS_FILE]) as Record<string, any>;
const without = (files: FileMap): FileMap => Object.fromEntries(Object.entries(files).filter(([p]) => p !== SETTINGS_FILE));
/** The seed's files with the module of the settings changed. */
const having = (patch: (m: Record<string, any>) => void, files: FileMap = bundledFiles): FileMap => {
  const m = structuredClone(manifest);
  patch(m);
  return { ...files, [SETTINGS_FILE]: JSON.stringify(m, null, 2) + '\n' };
};
const born = (files: FileMap = bundledFiles): FileMap => ({
  ...files,
  'universe.json': JSON.stringify({ ...JSON.parse(files['universe.json']), kernel: KERNEL_VERSION }, null, 2) + '\n',
  [SEED_FILE]: JSON.stringify(seedHashes(files), null, 1) + '\n',
});
const boot = (files: FileMap) => Kernel.boot({ files, seed: bundledFiles, store: memoryStore(), ai: new MockAiModels() });

/**
 * Every text an expression of those lists names, from its source: alternatives, groups, classes, `?`, and `\b`, here `|`. What begins a word and
 * ends one is a whole word (`|barca|`), what only begins it a stem (`|armad`).
 */
function textsOf(re: RegExp): string[] {
  const s = re.source;
  let i = 0;
  const cross = (a: string[], b: string[]) => a.flatMap((x) => b.map((y) => x + y));
  const alternatives = (): string[] => {
    let out: string[] = [];
    let row = [''];
    while (i < s.length && s[i] !== ')') {
      if (s[i] === '|') {
        out = [...out, ...row];
        row = [''];
        i++;
        continue;
      }
      let atom: string[];
      if (s[i] === '(') {
        i += s.startsWith('(?:', i) ? 3 : 1;
        atom = alternatives();
        i++;
      } else if (s[i] === '[') {
        const end = s.indexOf(']', i);
        atom = [...s.slice(i + 1, end)];
        i = end + 1;
      } else if (s.startsWith('\\b', i)) {
        atom = ['|'];
        i += 2;
      } else atom = [s[i++]];
      if (s[i] === '?') {
        atom = [...atom, ''];
        i++;
      }
      row = cross(row, atom);
    }
    return [...out, ...row];
  };
  return alternatives();
}
/** The same of a list of words. */
const textsIn = (by: WordsByLanguage): string[] => Object.values(by).flatMap((l) => [...(l?.words ?? []).map((w) => `|${w}|`), ...(l?.stems ?? []).map((w) => `|${w}`)]);

/** What an expression named and no list does: no word at all, the slip of a class; and the word one of them was meant for. */
const SLIPS = { gone: ['|bigha|', '|pancha', '|pance'], meant: ['|biga|'] };
function sameWords(before: RegExp, now: WordsByLanguage, what: string): void {
  const was = new Set(textsOf(before).filter((w) => !SLIPS.gone.includes(w)));
  const is = new Set(textsIn(now).filter((w) => !SLIPS.meant.includes(w)));
  // A stem says every word that begins so: a longer one beside it is no other word.
  const beyond = (set: Set<string>) => new Set([...set].filter((w) => ![...set].some((s) => s !== w && !s.endsWith('|') && w.startsWith(s))));
  expect([...beyond(is)].sort(), what).toEqual([...beyond(was)].sort());
}

describe('il modulo delle ambientazioni nel seme (T778)', () => {
  it('è un modulo di base, coi cataloghi validi e i tetti che le stanze hanno', () => {
    expect(manifest).toMatchObject({ id: SETTINGS_MODULE, kind: 'data' });
    expect(manifest.origin).toBeUndefined();
    for (const [field, errorsOf] of Object.entries(SETTINGS_FIELDS)) if (field !== 'whole') expect(errorsOf(manifest[field], manifest.furniture), field).toEqual([]);
    // The seed's are where a universe starts from: no list of its own, whole (T823).
    expect(manifest.whole).toBeUndefined();
    expect(new Validator({} as Sandbox).parseManifest(SETTINGS_FILE, bundledFiles[SETTINGS_FILE]).errors).toEqual([]);
    expect(SETTINGS_LIMITS.rooms).toBe(INTERIOR_LIMITS.rules);
    expect(Object.keys(manifest.rides)).toEqual([...WORLD_THEMES.map((t) => t.id), OWN_RIDES]);
  });

  it('i temi sono quelli di prima, parola per parola: un universo si riconosce dal suo', () => {
    // The prints of the texts as they were in `themes.ts`: a text changed here would take its setting from every universe born with it.
    expect(Object.fromEntries(WORLD_THEMES.map((t) => [t.id, hex(hashStr(t.text))]))).toEqual(THEME_PRINTS);
    expect(WORLD_THEMES[0].text.trim()).toBe(bundledFiles['prompts/theme.md'].replace(/\r\n/g, '\n').trim());
    expect(WORLD_THEMES.find((t) => t.id === 'western')).toMatchObject({ hydro: HYDRO_DRY, nature: { relief: 'true' } });
    expect(WORLD_THEMES.find((t) => t.id === 'space')?.nature?.planets).toHaveLength(3);
    // Every environment of no age is one of the seed's.
    const layouts = JSON.parse(bundledFiles['modules/world.layouts/manifest.json']).layouts;
    expect(TIMELESS_LAYOUTS.size).toBe(8);
    for (const id of TIMELESS_LAYOUTS) expect(layouts[id], id).toBeDefined();
  });
});

/** What came after the lists (T837, the rooms of a castle; T839, what carries people along the main roads): the kinds, the functions and the rides no expression of before named. */
const LATER = { kinds: ['altar', 'pew', 'throne', 'weapon-rack'], uses: ['worship', 'armoury', 'dormitory', 'great-hall'], rides: ['coach', 'omnibus', 'bus'] };
const ridesOfThen = (theme: string) => SETTING_RIDES[theme as keyof typeof SETTING_RIDES].filter((r) => !LATER.rides.includes(r.key));
const lateRule = (r: { use?: string }) => LATER.uses.includes(r.use ?? '');

describe('le liste di parole al posto delle espressioni (T778)', () => {
  it('nominano le stesse parole, una per una: mezzi, mobili, stanze', () => {
    for (const [theme, list] of Object.entries(RIDES_BEFORE)) {
      const now = ridesOfThen(theme);
      expect(now.map((r) => [r.key, r.medium, r.request])).toEqual(list.map((r) => [r.key, r.medium, r.request]));
      list.forEach((r, i) => sameWords(r.words, now[i].words!, `${theme} ${r.key}`));
    }
    expect(SEED_RIDES[OWN_RIDES]).toEqual(OWN_RIDES_BEFORE.map(({ key, medium, request }) => ({ key, medium, request })));
    const kindsNow = FURNITURE_KINDS.filter((k) => !LATER.kinds.includes(k.key));
    expect(FURNITURE_KINDS.length - kindsNow.length).toBe(LATER.kinds.length);
    expect(kindsNow.map((k) => [k.key, k.uses, k.home ?? false, k.used, k.request])).toEqual(KINDS_BEFORE.map((k) => [k.key, k.uses, k.home, k.used, k.request]));
    for (const [key, words] of Object.entries(FURNITURE_WORDS_BEFORE)) sameWords(words, SEED_FURNITURE.furniture[key].words, key);
    for (const [use, keys] of Object.entries(ESSENTIAL_BEFORE)) expect(essentials(use as keyof typeof ESSENTIAL_BEFORE).map((k) => k.key), use).toEqual(keys);
    expect(SEED_FURNISHING.kinds.filter((k) => !LATER.kinds.includes(k.key)).flatMap((k) => k.essential)).toHaveLength(Object.values(ESSENTIAL_BEFORE).flat().length);
    const rooms = [...ROOMS_BEFORE.map((r) => ({ at: { use: r.use }, r })), ...ZONES_BEFORE.map((r) => ({ at: { zone: r.zone }, r }))];
    const roomsNow = SEED_FURNISHING.rooms.filter((r) => !lateRule(r));
    expect(roomsNow.map(({ use, zone, count }) => ({ use, zone, count }))).toEqual(rooms.map(({ at, r }) => ({ use: undefined, zone: undefined, ...at, count: r.count })));
    rooms.forEach(({ at, r }, i) => r.words.forEach((w, n) => sameWords(w, roomsNow[i].things[n], `${JSON.stringify(at)} ${n}`)));
  });

  it('danno le stesse risposte su ogni nome delle librerie dei nove universi', () => {
    expect(PIECES.length).toBeGreaterThan(1000);
    let rides = 0, kinds = 0;
    for (const [theme, list] of Object.entries(RIDES_BEFORE)) {
      const now = ridesOfThen(theme);
      for (const p of PIECES)
        list.forEach((r, i) => {
          const was = isRideBefore(r, { name: p.name, medium: r.medium });
          if (was) rides++;
          expect(isRide(now[i], { name: p.name, medium: r.medium }), `${theme} ${r.key}: ${p.name}`).toBe(was);
          expect(asksRide(now[i], p.name), `${theme} ${r.key}: ${p.name}`).toBe(asksRideBefore(r, p.name));
        });
    }
    for (const [key, words] of Object.entries(FURNITURE_WORDS_BEFORE))
      for (const p of PIECES) {
        const was = isKindBefore(words, p);
        if (was) kinds++;
        expect(isKind(SEED_FURNITURE.furniture[key], p), `${key}: ${p.id} «${p.name}»`).toBe(was);
      }
    // The libraries do name them: the answers are not all «no».
    expect(rides).toBeGreaterThan(20);
    expect(kinds).toBeGreaterThan(100);
    for (let i = 0; i < PIECES.length; i += 16) {
      const lib = PIECES.slice(i, i + INTERIOR_LIMITS.catalogue);
      expect((complexSeedInterior(lib)?.rules ?? []).filter((r) => !lateRule(r)), `dal nome ${i}`).toEqual(seedRulesBefore(lib));
    }
  });

  it('le prime parole di un nome finiscono dove finivano', () => {
    const odd = ['Motorino rosso del fornaio', 'Càrro del fieno', 'del fieno', ' di latta', 'Carro del', 'Carro del, vecchio', 'Barca (di Nino)', 'Moto con sidecar', 'cart for hay', 'e-bike', 'Taxi: di notte', 'Auto  di  Pia', 'Navetta «Ghianda»', ''];
    for (const name of [...odd, ...PIECES.map((p) => p.name)]) expect(tokensOf(rideHead(name)), name).toEqual(tokensOf(headBefore(name)));
  });

  it('una parola intera, una radice, una frase', () => {
    const by: WordsByLanguage = { it: { words: ['banco'], stems: ['armad', 'cabina di prova'] }, en: { words: ['tub'] } };
    const says = (text: string) => namesOne(tokensOf(text), by);
    for (const yes of ['un banco di noce', 'armadietto', 'la cabina di prova', 'tub']) expect(says(yes), yes).toBe(true);
    for (const no of ['bancone', 'disarmadio', 'cabina del treno', 'cabina di', 'tube', '']) expect(says(no), no).toBe(false);
  });
});

describe('prima che un universo esista (T778)', () => {
  it('senza il modulo valgono i dati del seme: la Genesi, i mezzi, i mobili', async () => {
    const files = without(bundledFiles);
    expect(ridesOf(files)).toBe(SEED_RIDES);
    expect(furnishingOf(files)).toBe(SEED_FURNISHING);
    const theme = WORLD_THEMES.find((t) => t.id === 'moderno')!;
    const k = await boot(files);
    expect(k.faults.list().map((f) => f.key)).toContain(`seed:${SETTINGS_MODULE}`);
    expect(await k.runGenesis(theme.text)).toBe(true);
    expect(themeOfText(k.repo.working['prompts/theme.md'])?.id).toBe('moderno');
    expect(k.settingRides().map((r) => r.key)).toEqual(['scooter', 'motorbike', 'bicycle', 'car', 'bus', 'boat']);
    expect(k.libraryState()).toMatchObject({ ridesWanted: 6 });
  }, 120_000);

  it('il generatore sceglie un tema per nome, e il primo senza', () => {
    for (const t of WORLD_THEMES) expect(parseArgs(['universes/prova', '--tema', t.id]), t.id).toMatchObject({ theme: t.text });
    expect(parseArgs(['universes/prova', '--tema', 'atlantide'])).toMatch(/tema sconosciuto: atlantide \(medievale, steampunk/);
  });

  it('un universo nato prima lo riceve; uno che lo ha riscritto tiene il suo e riceve le voci nuove', () => {
    const before = born(without(bundledFiles));
    const up = upgradeFromSeed(before, bundledFiles);
    expect(up.updated).toContain(SETTINGS_FILE);
    expect(up.files[SETTINGS_FILE]).toBe(bundledFiles[SETTINGS_FILE]);

    const mine = having((m) => {
      m.rides.medievale = [{ key: 'sedan', medium: 'land', request: 'portantina dei nobili, che si porta in due', words: { it: { words: ['portantina'] } } }];
      delete m.furniture.sofa;
      m.furniture.hammock = { uses: ['bedroom'], request: 'amaca di corda per le stanze calde', words: { it: { stems: ['amac'] } } };
    }, born());
    const next = JSON.parse(upgradeFromSeed(mine, bundledFiles).files[SETTINGS_FILE]);
    expect(next.rides.medievale.map((r: { key: string }) => r.key)).toEqual(['sedan']);
    expect(next.furniture.hammock).toBeDefined();
    expect(next.furniture.sofa).toEqual(manifest.furniture.sofa);
  });
});

describe('un universo tiene i suoi mezzi e i suoi mobili (T778)', () => {
  const OWN = having((m) => {
    m.rides.medievale = [{ key: 'sedan', medium: 'land', request: 'portantina dei nobili, che si porta in due', words: { it: { words: ['portantina'] } } }];
    m.rides[OWN_RIDES] = [{ key: 'litter', medium: 'land', request: 'lettiga di canne', words: { it: { words: ['lettiga'] } } }];
    m.furniture.hammock = { uses: ['bedroom'], essential: ['bedroom'], home: true, request: 'amaca di corda per le stanze calde', words: { it: { stems: ['amac'] } } };
    m.furniture.bed.request = undefined;
    m.rooms.bedroom = { use: 'bedroom', count: 1, things: ['hammock'] };
  });

  it('il direttore della libreria chiede quelli, e la stanza prende quelli', async () => {
    const k = await boot(OWN);
    expect(k.faults.list().filter((f) => f.key.startsWith('seed:') || f.key.startsWith('manifest:'))).toEqual([]);
    expect(k.settingRides().map((r) => r.key)).toEqual(['sedan']);
    const state = k.libraryState();
    expect(state).toMatchObject({ rides: 0, ridesLacking: ['sedan'] });
    expect(state.furnitureLacking).toContain('hammock');
    // A kind whose request the universe took away is recognised, never asked for.
    expect(furnitureKind('bed', k.forms.furnishing.kinds)).toBeUndefined();
    const lib = [{ id: 'letto', name: 'Letto' }, { id: 'obj-amaca', name: 'Amaca di corda' }];
    expect(isKind(k.forms.furnishing.kinds.find((x) => x.key === 'bed')!, lib[0])).toBe(true);
    expect(complexSeedInterior(lib, k.forms.furnishing)!.rules).toEqual([
      { use: 'bedroom', furniture: ['obj-amaca'], count: 1 },
      { use: 'hotel-room', furniture: ['letto'], count: 2 },
      // A thing a room says more than once is there as often (T837): of what a dormitory has, three times out of four a bed.
      { use: 'dormitory', furniture: ['letto', 'letto', 'letto'], count: 3 },
    ]);
    // The seed's, where the universe says nothing.
    expect(complexSeedInterior(lib)!.rules.filter((r) => !lateRule(r)).map((r) => r.furniture)).toEqual([['letto'], ['letto']]);
  }, 60_000);

  it('un tema scritto a mano ha i suoi mezzi in «own»; un tema della lista quelli del seme se non li dice', () => {
    expect(settingRides('# Tema: Un regno di palafitte', undefined, ridesOf(OWN)).map((r) => r.key)).toEqual(['litter']);
    expect(settingRides(WORLD_THEMES[1].text, undefined, ridesOf(OWN)).map((r) => r.key)).toEqual(['carriage', 'velocipede', 'cart', 'omnibus', 'steamboat']);
    // Named `own`, and with words: only a vehicle named so is it; without words, any of its medium.
    expect(isRide(ridesOf(OWN)[OWN_RIDES][0], { name: 'Carro', medium: 'land' })).toBe(false);
    expect(isRide(SEED_RIDES[OWN_RIDES][0], { name: 'Carro', medium: 'land' })).toBe(true);
  });

  it('la Genesi chiede alla Fucina i mezzi del catalogo che trova', async () => {
    const asked: string[] = [];
    class Listening extends MockAiModels {
      async text(call: TextCall): Promise<string> {
        if (call.task === 'forge.concept') asked.push(call.prompt);
        return super.text(call);
      }
    }
    const theme = WORLD_THEMES.find((t) => t.id === 'steampunk')!;
    const files = having((m) => {
      m.rides.steampunk = [{ key: 'handcar', medium: 'land', request: 'triciclo postale di ottone, su cui si pedala per le strade', words: { it: { words: ['triciclo'] } } }];
    });
    const k = await Kernel.boot({ files, seed: bundledFiles, store: memoryStore(), ai: new Listening() });
    expect(await k.runGenesis(theme.text)).toBe(true);
    expect(asked.some((p) => p.includes('triciclo postale di ottone'))).toBe(true);
    expect(asked.some((p) => p.includes('carrozza di città con le lanterne'))).toBe(false);
  }, 120_000);

  it('le stanze di un client sono quelle del server, e gli arriva solo ciò che le fa', () => {
    const shown = JSON.parse(playerFiles(OWN)[SETTINGS_FILE]);
    expect(Object.keys(shown).sort()).toEqual(['description', 'furniture', 'id', 'kind', 'name', 'rooms', 'version']);
    for (const k of Object.values<object>(shown.furniture)) for (const f of Object.keys(k)) expect(FURNISHING_FIELDS).toContain(f);
    expect(JSON.stringify(shown)).not.toMatch(/portantina|amaca di corda|Valmora/);
    expect(JSON.parse(playerChanges(OWN, [SETTINGS_FILE])[SETTINGS_FILE]!)).toEqual(shown);
    expect(JSON.parse(publicFiles(OWN)[SETTINGS_FILE])).toEqual(shown);
    const rooms = (files: FileMap) => {
      const f = furnishingOf(files);
      return { rooms: f.rooms, kinds: f.kinds.map((k) => [k.key, k.words, k.essential, k.used, k.once]) };
    };
    // The seed's, a universe's own, one whose request is broken (the server's too then reads its words), one that does not hold at all.
    const broken = having((m) => ((m.furniture.table.request = 'x'.repeat(9999)), (m.furniture.table.words = { it: { words: ['desco'] } })));
    const refused = having((m) => (m.furniture.table.words = { it: { words: ['(a+)+$'] } }));
    // Nor what is no map at all, one field beside another that holds.
    const odd = ['x', 7, null, [], [{ words: {} }]].flatMap((v) => [having((m) => (m.furniture = v), OWN), having((m) => ((m.furniture = v), (m.rooms = { hall: { use: 'hall', count: 1, things: ['bed'] } }))), having((m) => (m.rooms = v))]);
    for (const files of [bundledFiles, OWN, broken, refused, ...odd]) expect(rooms(playerFiles(files))).toEqual(rooms(files));
    expect(rooms(broken).kinds[0][1]).toEqual({ it: { words: ['desco'] } });
    expect(furnitureKind('table', furnishingOf(broken).kinds)).toBeUndefined();
    expect(furnishingOf(refused)).toBe(SEED_FURNISHING);
  });
});

describe('un catalogo guasto o enorme è rifiutato (T778)', () => {
  const refuse = (patch: (m: Record<string, any>) => void) => new Validator({} as Sandbox).parseManifest(SETTINGS_FILE, having(patch)[SETTINGS_FILE]).errors.join('; ');

  it('mai un’espressione al posto di una parola, coi tetti a quante e a quanto lunghe', () => {
    for (const bad of ['(a+)+$', 'barc.*', '^carro', 'a|b', 'Carro', ' carro', 'carro  rosso', 'car\nro', 'x'.repeat(WORD_LIMITS.length + 1), 'a b c d e', '', 7, null, ['carro'], {}])
      expect(wordsErrors({ it: { words: [bad] } }, 'w').join(), String(bad)).toMatch(/non è una parola piana/);
    expect(wordsErrors({ it: { stems: ['ca'] } }, 'w').join()).toMatch(/radice di almeno 3/);
    expect(wordsErrors({ it: { words: Array.from({ length: WORD_LIMITS.entries + 1 }, (_, i) => `parola${i}`) } }, 'w').join()).toMatch(/da 1 a 48 parole/);
    expect(wordsErrors({ xx: { words: ['carro'] } }, 'w').join()).toMatch(/lingua sconosciuta/);
    for (const bad of [undefined, 'barca', ['barca'], {}, { it: ['barca'] }, { it: {} }, { it: { words: 'barca' } }]) expect(wordsErrors(bad, 'w').length, JSON.stringify(bad)).toBeGreaterThan(0);
    // The name of a vehicle is read without its accents, that of a piece of furniture with them.
    expect(wordsErrors({ it: { stems: ['comò'] } }, 'w')).toEqual([]);
    expect(wordsErrors({ it: { stems: ['comò'] } }, 'w', true).join()).toMatch(/senza accenti/);
    expect(refuse((m) => (m.rides.moderno[0].words = { it: { words: ['(moto)+'] } }))).toMatch(/rides\.moderno\[0\]\.words\.it\.words.*mai un'espressione/);
    expect(refuse((m) => (m.furniture.table.words = '/tavol/'))).toMatch(/furniture\.table\.words: parole per lingua/);
  });

  it('ogni campo dice che cosa non va, e i cataloghi stanno solo nel loro modulo', () => {
    expect(refuse((m) => (m.rides.moderno[0].medium = 'rail'))).toMatch(/medium: uno tra water, land, void/);
    expect(refuse((m) => (m.rides.moderno[1].key = 'scooter'))).toMatch(/moderno\[1\]\.key/);
    expect(refuse((m) => (m.rides.moderno[0].request = 'x'.repeat(SETTINGS_LIMITS.request + 1)))).toMatch(/request/);
    expect(refuse((m) => (m.rides['net.metro'] = []))).toMatch(/id non valido/);
    expect(refuse((m) => (m.furniture.table.uses = ['kitchen', 'cripta']))).toMatch(/furniture\.table\.uses: valori tra entrance/);
    expect(refuse((m) => (m.rooms.bedroom.things = ['letto a castello']))).toMatch(/non è un genere di furniture/);
    expect(refuse((m) => (m.rooms.bedroom.zone = 'till'))).toMatch(/"use" oppure "zone"/);
    expect(refuse((m) => (m.rooms.bedroom.count = 99))).toMatch(/count: intero da 1 a/);
    expect(refuse((m) => (m.themes.medievale.nature = { gravity: 40 }))).toMatch(/themes\.medievale\.nature/);
    expect(refuse((m) => (m.themes.western.hydro.rain = 90))).toMatch(/themes\.western\.hydro/);
    expect(refuse((m) => (m.themes.own = m.themes.moderno))).toMatch(/tema scritto a mano/);
    expect(refuse((m) => (m.timeless = ['woods', '../world']))).toMatch(/timeless/);
    const elsewhere = JSON.stringify({ id: 'items.mine', name: 'Miei', kind: 'data', rides: SEED_RIDES });
    expect(new Validator({} as Sandbox).parseManifest('modules/items.mine/manifest.json', elsewhere).errors.join()).toMatch(/rides vale solo nel modulo data world\.settings/);
    for (const bad of [null, [], 'x', 7]) for (const errorsOf of [themesErrors, ridesErrors, furnitureErrors, roomsErrors]) expect(errorsOf(bad).length).toBeGreaterThan(0);
    for (const bad of [null, {}, 'x', [7]]) expect(timelessErrors(bad).length).toBeGreaterThan(0);
  });

  it('un catalogo enorme non si legge nemmeno: un motivo, subito', () => {
    const many = Object.fromEntries(Array.from({ length: 50_000 }, (_, i) => [`k${i}`, { words: { it: { words: ['(a+)+$'] } } }]));
    const t0 = performance.now();
    for (const errorsOf of [furnitureErrors, ridesErrors, themesErrors, roomsErrors]) expect(errorsOf(many)).toHaveLength(1);
    expect(furnishingOf({ [SETTINGS_FILE]: JSON.stringify({ ...manifest, furniture: many }) })).toBe(SEED_FURNISHING);
    expect(performance.now() - t0).toBeLessThan(2_000);
  });

  it('il mondo va avanti coi dati del seme, col guasto detto', async () => {
    const files = having((m) => {
      m.rides.medievale = [{ key: 'sedan', medium: 'land', request: 'portantina', words: { it: { words: ['.*'] } } }];
    });
    const k = await boot(files);
    expect(k.modules.has(SETTINGS_MODULE)).toBe(false);
    expect(k.faults.list().find((f) => f.key === `seed:${SETTINGS_MODULE}`)?.message).toMatch(/è guasto.*mai un'espressione/);
    expect(k.settingRides().map((r) => r.key)).toEqual(['cart', 'wagon', 'boat', 'coach']);
    expect(k.libraryState().ridesLacking).toEqual(['cart', 'wagon', 'boat', 'coach']);
  }, 60_000);

  it('ciò che manca alla libreria si misura come prima', () => {
    const medium: VehicleMedium = 'land';
    expect(settingRides(undefined, undefined).filter((r) => !LATER.rides.includes(r.key)).map((r) => r.key)).toEqual(RIDES_BEFORE.medievale.map((r) => r.key));
    expect(settingRides(WORLD_THEMES[6].text, 'void').map((r) => r.key)).toEqual(['shuttle', 'rover']);
    expect(settingRides(WORLD_THEMES[6].text, 'continent').map((r) => r.key)).toEqual(['rover']);
    expect(isRide(SETTING_RIDES.western[1], { name: 'Biga da corsa', medium })).toBe(true);
    expect(furnitureLacking(wantedFurniture(true), [])).toEqual(KINDS_BEFORE.filter((k) => !k.used).map((k) => k.key));
  });
});

/** `hex(hashStr(text))` of the seven texts as the kernel 0.14.61 had them. */
const THEME_PRINTS: Record<string, string> = { medievale: 'e76fe8a0', steampunk: 'fbaa4ed1', moderno: '5defffc9', futuristico: '5fc9f43f', western: '960c181a', pirates: '6661a0fa', space: '0405ecf9' };
