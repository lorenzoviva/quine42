// T790 (ADR-0424): the tables of the people of the world in `world.society` — validation (`societyErrors`, K2), fallback to the bundled seed
// when missing or broken, custom `world.society` overrides, multilingual support (`en`), no text-used-as-data in `life.ts`, the three fixes for
// the real length of a day (`forks`, `away`, `ventures`), and `readPeople` caching.

import { describe, expect, it, vi } from 'vitest';
import { MockAiModels } from '../src/kernel/ai/mock';
import { bundledFiles } from '../src/kernel/bundle';
import { Kernel } from '../src/kernel/kernel';
import { awayWork } from '../src/kernel/npc/away';
import { forkEvery, optionMeaning } from '../src/kernel/npc/forks';
import {
  applyLifeEvent,
  bondClaims,
  calendarDay,
  chronicleLine,
  defaultRoutine,
  forkWeight,
  housePhases,
  inferActivity,
  lifeStage,
  missingWords,
  readPeople,
  readPeopleView,
  reviewPlot,
  validateVenturePlan,
  type Individual,
  type People,
  type Venture,
} from '../src/kernel/npc/model';
import { memoryStore } from '../src/kernel/repo';
import type { Sandbox } from '../src/kernel/sandbox';
import { SEED_SOCIETY, SEED_SOCIETY_SPEC, societyErrors, societyForLang, type SocietySpec } from '../src/kernel/societydata';
import type { FileMap } from '../src/kernel/types';
import { prepareUniverse } from '../src/kernel/universes';
import { Validator } from '../src/kernel/validator';

const SOCIETY_MANIFEST = 'modules/world.society/manifest.json';

function boot(files: FileMap, seed?: FileMap) {
  return Kernel.boot({ files, store: memoryStore(), ai: new MockAiModels(), ...(seed ? { seed } : {}) });
}

function born(): FileMap {
  return prepareUniverse({ ...bundledFiles }, bundledFiles).files;
}

describe('world.society: schema, validatore e ripiego sul seme (T790)', () => {
  it('il modulo di base del seme è valido e senza origin', () => {
    const raw = bundledFiles[SOCIETY_MANIFEST];
    expect(raw).toBeDefined();
    const parsed = JSON.parse(raw);
    expect(parsed.id).toBe('world.society');
    expect(parsed.kind).toBe('data');
    expect(parsed.origin).toBeUndefined();
    expect(societyErrors(parsed.society)).toEqual([]);
    const v = new Validator({} as Sandbox);
    expect(v.parseManifest(SOCIETY_MANIFEST, raw).errors).toEqual([]);
  });

  it('societyErrors rifiuta valori fuori soglia, lingue ignote ed espressioni regolari nei dati', () => {
    expect(societyErrors(null).length).toBeGreaterThan(0);
    // Regex metacharacters in word lists are forbidden.
    const withRegex = structuredClone(SEED_SOCIETY_SPEC);
    withRegex.words.it!.places.beds.push('letto|branda');
    expect(societyErrors(withRegex).some((e) => e.includes('places.beds'))).toBe(true);
    // Out-of-range numbers and bad stage ordering.
    const badNumbers = structuredClone(SEED_SOCIETY_SPEC);
    badNumbers.life.chance.death = 1.5;
    badNumbers.ventures.house.phases[3].stage = 0.5;
    const errs = societyErrors(badNumbers);
    expect(errs.some((e) => e.includes('life.chance.death'))).toBe(true);
    expect(errs.some((e) => e.includes('stage'))).toBe(true);
    // Unknown language key.
    const badLang = structuredClone(SEED_SOCIETY_SPEC) as unknown as { words: Record<string, unknown> };
    badLang.words.de = SEED_SOCIETY_SPEC.words.it;
    expect(societyErrors(badLang).some((e) => e.includes('words.de'))).toBe(true);
    // `society` only allowed on `kind: 'data'`.
    const v = new Validator({} as Sandbox);
    const wrongKind = JSON.stringify({ id: 'x.bad', name: 'Bad', kind: 'entity', version: '0.1.0', society: SEED_SOCIETY_SPEC });
    expect(v.parseManifest('modules/x.bad/manifest.json', wrongKind).errors.some((e) => e.includes('data'))).toBe(true);
  });

  it('se world.society manca o è guasto, vale il seme impacchettato e seed:world.society è segnalato', async () => {
    const missing = born();
    delete missing[SOCIETY_MANIFEST];
    const km = await boot(missing, bundledFiles);
    expect(km.faults.get('seed:world.society')?.message).toMatch(/manca/);
    expect(km.societyData().ventures.house.phases.length).toBe(SEED_SOCIETY.ventures.house.phases.length);
    expect(km.societyData().words.ventures.harvestPhase).toBe('mietitura');

    const broken = born();
    const badSpec = structuredClone(SEED_SOCIETY_SPEC);
    badSpec.words.it!.places.beds = ['(letto|amaca)'];
    broken[SOCIETY_MANIFEST] = JSON.stringify({ id: 'world.society', name: 'Guasto', kind: 'data', version: '0.1.0', society: badSpec });
    const kb = await boot(broken, bundledFiles);
    expect(kb.faults.get('seed:world.society')?.message).toMatch(/guasto/);
    expect(kb.societyData().words.places.beds).toEqual(SEED_SOCIETY.words.places.beds);
  }, 60_000);

  it('un world.society personalizzato cambia fasi, bivi, parole e routine senza toccare il kernel', async () => {
    const custom: SocietySpec = structuredClone(SEED_SOCIETY_SPEC);
    custom.ventures.house.smallScale = 0.5;
    custom.ventures.house.phases = [
      { name: 'fondamenta', materials: { 'item.mattone': 10 }, work: 100, stage: 0.4 },
      { name: 'cupola', materials: { 'item.calce': 4 }, work: 200, stage: 1 },
    ];
    custom.forks.minWeight = 0.25;
    custom.forks.leaning.pray = { faith: 2 };
    custom.words.it!.activities.unshift({ activity: 'read', stems: ['decifra'] });
    custom.words.it!.routines.default[0] = { when: 'morning', does: 'apre la bottega', where: 'work', activity: 'work' };
    expect(societyErrors(custom)).toEqual([]);

    const files = born();
    files[SOCIETY_MANIFEST] = JSON.stringify({ id: 'world.society', name: 'Società del deserto', kind: 'data', version: '0.1.0', society: custom }, null, 2);
    const k = await boot(files, bundledFiles);
    expect(k.faults.get('seed:world.society')).toBeUndefined();
    const soc = k.societyData();
    expect(housePhases('building', undefined, soc)).toEqual([
      { name: 'fondamenta', materials: { 'item.mattone': 5 }, work: 50, stage: 0.4 },
      { name: 'cupola', materials: { 'item.calce': 2 }, work: 100, stage: 1 },
    ]);
    expect(forkWeight('pray', { faith: -1 }, soc)).toBe(0.25);
    expect(inferActivity('decifra le stelle', 'about', soc)).toBe('read');
    expect(defaultRoutine('vasaio', soc)[0].does).toBe('apre la bottega');
  }, 60_000);
});

describe('world.society: multilingua e nessun testo usato come dato in life.ts (T790)', () => {
  it('in inglese usa parole, routine, bivi, stadi e trame inglesi', () => {
    const en = societyForLang(SEED_SOCIETY_SPEC, 'en');
    expect(inferActivity('bakes bread in the oven', 'work', en)).toBe('cook');
    expect(lifeStage({ age: 'elder', job: 'smith' }, en)).toBe('old');
    expect(lifeStage({ age: 'toddler' }, en)).toBe('child');
    expect(defaultRoutine('baker', en)[1].does).toBe('works as baker');
    expect(optionMeaning('buy', 'wheat', en)).toContain('wheat');

    const people: People = {
      people: [
        { name: 'Ada', kind: 'npc.villager', species: 'person', gender: 'female', job: 'baker', family: [], routine: [] },
        { name: 'Bram', kind: 'npc.villager', species: 'person', gender: 'male', job: 'smith', family: [], routine: [] },
        { name: 'Pip', kind: 'npc.cat', species: 'animal', gender: 'female', job: 'cat', family: [], routine: [] },
      ],
      expected: [],
    };
    const badPlot = reviewPlot(
      {
        id: 'p1',
        title: 'Test',
        mystery: 'Pip writes letters.',
        involved: ['Pip', 'Ada'],
        beats: [
          { day: 0, moment: 'day', who: 'Pip', where: 'square', what: 'writes a secret note' },
          { day: 0, moment: 'day', who: 'Ada', where: 'square', what: 'talks', line: 'my brother Bram is here' },
        ],
        start: 0,
        state: 'active',
      },
      people,
      [],
      [],
      en,
    );
    expect(badPlot.problems.some((x) => x.includes('writes'))).toBe(true);
    expect(badPlot.problems.some((x) => x.includes('Bram'))).toBe(true);
    expect(bondClaims('my sister Ada went away', 'Bram', people.people, en).length).toBe(1);
  });

  it('nascita e mestiere funzionano senza leggere e.text come dato (anche con testi personalizzati e in inglese)', () => {
    const enSpec = structuredClone(SEED_SOCIETY_SPEC);
    // Custom templates with zero Italian markers ("è nata", "ha trovato un mestiere").
    enSpec.words.en!.life.events.birth = { m: 'arrived {child} to {a} and {b}', f: 'arrived {child} to {a} and {b}' };
    enSpec.words.en!.life.events.tradeFound = '{a} began {to}';
    enSpec.words.en!.life.chronicle.birthParent = { m: 'had boy {child}', f: 'had girl {child}' };
    enSpec.words.en!.life.chronicle.tradeFound = 'first craft: {to}';
    enSpec.words.en!.life.chronicle.tradeChanged = 'switched craft: {to}';
    const en = societyForLang(enSpec, 'en');

    const couple: Individual[] = [
      { name: 'Ada', kind: 'npc.villager', species: 'person', gender: 'female', job: 'baker', place: 'Mill', origin: '0,0#o0', family: [{ name: 'Bram', bond: 'wife', kind: 'spouse' }], routine: [] },
      { name: 'Bram', kind: 'npc.villager', species: 'person', gender: 'male', job: 'smith', place: 'Mill', origin: '0,0#o1', family: [{ name: 'Ada', bond: 'husband', kind: 'spouse' }], routine: [] },
    ];
    // Find one female birth and one male birth over deterministic days.
    let sawFemale = false;
    let sawMale = false;
    for (let day = 70; day < 250 && (!sawFemale || !sawMale); day++) {
      const r = calendarDay({ people: couple, life: { day: day - 1, since: { 'spouse|Ada|Bram': 0 }, events: [] }, day, seed: 42, society: en });
      if (r.event?.kind !== 'birth') continue;
      // Same text format regardless of gender: gender MUST NOT come from parsing `e.text`.
      expect(r.event.text.startsWith('arrived ')).toBe(true);
      const after = applyLifeEvent({ people: couple, expected: [] }, r.event, en);
      const newborn = after.people.find((p) => p.name === r.event!.to)!;
      const parentLine = chronicleLine(r.event, 'Ada', after.people, en);
      if (newborn.gender === 'female') {
        sawFemale = true;
        expect(parentLine).toBe(`had girl ${newborn.name}`);
      } else {
        sawMale = true;
        expect(parentLine).toBe(`had boy ${newborn.name}`);
      }
    }
    expect(sawFemale && sawMale).toBe(true);

    // Trade event: jobless person vs young person changing trade.
    const prog = { id: 'farmer', names: ['farmer'], day: { morning: [], day: [], evening: [], night: [] } };
    const idlePeople: Individual[] = [
      { name: 'Nora', kind: 'npc.villager', species: 'person', gender: 'female', job: 'unemployed', place: 'Mill', origin: '0,0#o0', family: [], routine: [] },
      { name: 'Owen', kind: 'npc.villager', species: 'person', gender: 'male', job: 'farmer', place: 'Hill', origin: '1,0#o1', family: [], routine: [] },
    ];
    let tradeEv = undefined;
    for (let day = 1; day < 100 && !tradeEv; day++) {
      const r = calendarDay({ people: idlePeople, life: { day: day - 1, since: {}, events: [] }, day, seed: 7, programs: [prog], society: en });
      if (r.event?.kind === 'trade') tradeEv = r.event;
    }
    expect(tradeEv).toBeDefined();
    expect(chronicleLine(tradeEv!, 'Nora', idlePeople, en)).toBe('first craft: farmer');
  });
});

describe('giornata vera (non fissa a 600 s) e cache di readPeople (T790)', () => {
  it('forkEvery, awayWork, missingWords e validateVenturePlan seguono la giornata vera del mondo', () => {
    expect(forkEvery(1, 600)).toBe(150);
    expect(forkEvery(1, 900)).toBe(225);
    expect(awayWork(600)).toBe(144);
    expect(awayWork(900)).toBe(216);

    const v: Venture = {
      id: 'i-test',
      title: 'Casa',
      type: 'construction',
      state: 'active',
      chunk: '0,0',
      spot: { x: 1, y: 1 },
      phases: [{ name: 'platea', materials: {}, work: 200, stage: 1 }],
      roles: [{ role: 'manovale', job: 'any', count: 1 }],
      brought: {},
      worked: 0,
      team: [],
      start: 0,
      last: 0,
      born_from: 'regola:casa',
    };
    expect(missingWords(v, (x) => x, 600)).toBe('8 ore di lavoro');
    expect(missingWords(v, (x) => x, 900)).toBe('6 ore di lavoro');

    const world = { items: new Set(['item.ciocco']), producible: new Set(['item.ciocco']), jobs: new Set(['farmer']) };
    const raw = {
      title: 'Ponte',
      type: 'construction',
      building: false,
      phases: [{ name: 'assi', materials: [{ item: 'item.ciocco', count: 2 }], hours: 4 }],
      roles: [{ role: 'operaio', job: 'any', count: 2 }],
    };
    expect(validateVenturePlan(raw, world, 600).plan?.phases[0].work).toBe(100);
    expect(validateVenturePlan(raw, world, 900).plan?.phases[0].work).toBe(150);
  });

  it('readPeopleView e readPeople non rileggono il JSON se world/people.json non cambia, e mutare readPeople non sporca la cache', () => {
    const textA = JSON.stringify({
      people: [{ name: 'Ada', kind: 'npc.villager', species: 'person', gender: 'female', job: 'fornaia', family: [], routine: [] }],
      expected: [],
    });
    const textB = JSON.stringify({
      people: [{ name: 'Bruno', kind: 'npc.villager', species: 'person', gender: 'male', job: 'fabbro', family: [], routine: [] }],
      expected: [],
    });
    const filesA: FileMap = { 'world/people.json': textA };
    const filesB: FileMap = { 'world/people.json': textB };

    const spy = vi.spyOn(JSON, 'parse');
    try {
      const v1 = readPeopleView(filesA);
      const v2 = readPeopleView(filesA);
      const c1 = readPeople(filesA);
      const c2 = readPeople(filesA);
      expect(spy).toHaveBeenCalledTimes(1);
      expect(v1).toBe(v2);
      // Mutating the mutable copy from `readPeople` must never affect the cached view.
      c1.people[0].name = 'CORROTTO';
      expect(readPeopleView(filesA).people[0].name).toBe('Ada');
      expect(c2.people[0].name).toBe('Ada');
      // Updating the file text parses the new JSON once.
      expect(readPeopleView(filesB).people[0].name).toBe('Bruno');
      expect(spy).toHaveBeenCalledTimes(2);
    } finally {
      spy.mockRestore();
    }
  });
});
