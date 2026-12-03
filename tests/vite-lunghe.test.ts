// T245i (ADR-0342): the long lives of the people. A line of chronicle a time, written by the kernel; the kernel's calendar (at most one event a
// day: betrothals, weddings, births, moves, a new trade, a natural death, a friendship or a rivalry between colleagues), the neighbours and the
// colleagues derived; a reflection (`npc.reflect`) that folds the chronicle into the story and moves an opinion or a trait a little; the events
// told by the Narrator (`npc.life`) when the knob `lives` lets it. A universe of trial made 90 days older. The local models answer: no network.

import { describe, expect, it } from 'vitest';
import { MockAiModels } from '../src/kernel/ai/mock';
import type { TextCall } from '../src/kernel/ai/models';
import { bundledFiles } from '../src/kernel/bundle';
import { CENSUS, FULL_DETAIL, hourlyEstimate } from '../src/kernel/coefficients';
import { buildGraph } from '../src/kernel/graph';
import { Kernel } from '../src/kernel/kernel';
import {
  addChronicle,
  applyLifeEvent,
  bondClaims,
  calendarDay,
  CHRONICLE_MAX,
  chronicleLine,
  colleaguesOf,
  LIFE_FILE,
  lifeStage,
  markLife,
  neighboursOf,
  readLife,
  readPeople,
  relationKind,
  repairSociety,
  settleReflection,
  sheetFingerprint,
  writeLife,
  type Individual,
  type JobProgram,
  type LifeEvent,
  type LifeState,
  type People,
} from '../src/kernel/npc/model';
import { memoryStore } from '../src/kernel/repo';
import { readConfig } from '../src/kernel/universe';

const SEED = 4242;

const person = (name: string, gender: 'male' | 'female', job: string, place: string, extra: Partial<Individual> = {}): Individual => ({
  name,
  kind: 'npc.villager',
  species: 'person',
  gender,
  job,
  age: 'adulto',
  family: [],
  routine: [],
  place,
  origin: `${place === 'Borgo' ? '0,0' : '3,1'}#o-${name}`,
  persona: `Sei ${name}.`,
  ...extra,
});

/** A village of sixteen in two places: a betrothed pair, a married couple, two old ones, a couple of trades the world does not know. */
function village(): People {
  const people: Individual[] = [
    person('Ada', 'female', 'contadina', 'Borgo', { family: [{ name: 'Bruno', bond: 'fidanzata', kind: 'betrothed' }] }),
    person('Bruno', 'male', 'boscaiolo', 'Borgo', { family: [{ name: 'Ada', bond: 'fidanzato', kind: 'betrothed' }] }),
    person('Carla', 'female', 'contadina', 'Borgo', { family: [{ name: 'Dario', bond: 'moglie', kind: 'spouse' }] }),
    person('Dario', 'male', 'pescatore', 'Rive', { family: [{ name: 'Carla', bond: 'marito', kind: 'spouse' }] }),
    person('Elsa', 'female', 'contadina', 'Borgo'),
    person('Fausto', 'male', 'contadino', 'Borgo'),
    person('Gemma', 'female', 'erborista', 'Borgo', { age: 'giovane', traits: { curiosity: 0.9, openness: 0.8 } }),
    person('Igor', 'male', 'senza lavoro', 'Rive', { traits: { curiosity: 0.9 } }),
    person('Ugo', 'male', 'cantastorie', 'Rive'),
    person('Lena', 'female', 'pescatrice', 'Rive'),
    person('Mauro', 'male', 'pescatore', 'Rive', { traits: { temper: 0.9, distrust: 0.9 } }),
    person('Nella', 'female', 'tessitrice', 'Rive', { age: 'anziana' }),
    person('Osvaldo', 'male', 'boscaiolo', 'Borgo', { age: 'vecchio' }),
    person('Pia', 'female', 'boscaiola', 'Borgo'),
    person('Quinto', 'male', 'pescatore', 'Rive'),
    person('Rita', 'female', 'contadina', 'Rive'),
    person('Saverio', 'male', 'boscaiolo', 'Rive'),
  ];
  return repairSociety({ people, expected: [] }).people;
}

const program = (id: string, names: string[]): JobProgram => ({ id, names, day: { morning: [], day: [], evening: [], night: [] } });
const PROGRAMS = [program('farmer', ['contadino', 'contadina']), program('woodcutter', ['boscaiolo', 'boscaiola']), program('fisher', ['pescatore', 'pescatrice']), program('baker', ['fornaio', 'fornaia'])];

/** The calendar lived `days` days on a registry, as the kernel does it (the event, the society repaired, the marks, a line each). */
function age(start: People, days: number, opts: { watched?: (n: string) => boolean; from?: number } = {}): { people: People; life: LifeState; events: LifeEvent[] } {
  let people = start;
  let life: LifeState = { day: (opts.from ?? 0) - 1, since: {}, events: [] };
  const events: LifeEvent[] = [];
  for (let d = opts.from ?? 0; d < (opts.from ?? 0) + days; d++) {
    const { since, event } = calendarDay({ people: people.people, life, day: d, seed: SEED, programs: PROGRAMS, watched: opts.watched });
    life = { day: d, since: event ? markLife(since, event) : since, events: event ? [...life.events, event] : life.events };
    if (!event) continue;
    events.push(event);
    people = repairSociety(applyLifeEvent(people, event)).people;
    for (const p of people.people) if (event.who.includes(p.name)) p.chronicle = addChronicle(p.chronicle, { day: d, text: chronicleLine(event, p.name, people.people), weight: 2 });
  }
  return { people, life, events };
}

describe('la cronaca e chi sta attorno', () => {
  it('la cronaca tiene al più 24 righe: le ultime otto restano, delle vecchie va la più leggera', () => {
    let c = addChronicle(undefined, { day: 0, text: 'ha sposato Ivo', weight: 3 });
    for (let i = 1; i < 40; i++) c = addChronicle(c, { day: i, text: `riga ${i}`, weight: 1 });
    expect(c).toHaveLength(CHRONICLE_MAX);
    expect(c[0].text).toBe('ha sposato Ivo');
    expect(c.slice(-8).map((l) => l.day)).toEqual([32, 33, 34, 35, 36, 37, 38, 39]);
    // On disk: what is not a line goes, a file written by hand reads within the ceiling.
    const files = { 'world/people.json': JSON.stringify({ people: [{ ...person('Ada', 'female', 'contadina', 'Borgo'), chronicle: [{ day: 3, text: 'ha arato' }, { text: '' }, 7, ...Array.from({ length: 30 }, (_, i) => ({ day: i, text: `r${i}`, weight: 9 }))], died: 'ieri', livesWith: 'Bruno' }] }) };
    const p = readPeople(files).people[0];
    expect(p.chronicle).toHaveLength(CHRONICLE_MAX);
    expect(p.chronicle!.every((l) => l.weight === 3)).toBe(true);
    expect(p.died).toBeUndefined();
    expect(p.livesWith).toBe('Bruno');
  });

  it('i vicini e i colleghi si derivano: lo stesso luogo, lo stesso mestiere nello stesso luogo, la stessa impresa aperta', () => {
    const v = village().people;
    expect(neighboursOf(v, 'Elsa')).toContain('Fausto');
    expect(neighboursOf(v, 'Elsa')).not.toContain('Lena');
    expect(colleaguesOf(v, 'Elsa')).toEqual(expect.arrayContaining(['Ada', 'Carla', 'Fausto']));
    expect(colleaguesOf(v, 'Elsa')).not.toContain('Rita');
    const venture = { id: 'v1', title: 'Il ponte', state: 'active', team: [{ name: 'Elsa', role: 'x' }, { name: 'Lena', role: 'y' }] } as never;
    expect(colleaguesOf(v, 'Elsa', [venture])).toContain('Lena');
    // The graph has them as edges: who lives in the same place, who is a colleague; and the dead said dead.
    const dead = v.map((p) => (p.name === 'Osvaldo' ? { ...p, died: 12 } : p));
    const g = buildGraph({ ...bundledFiles, 'world/people.json': JSON.stringify({ people: dead, expected: [] }) });
    const elsa = g.resolve(['Elsa'])[0];
    expect(g.neighbors(elsa, 1, ['collega']).map((n) => n.label)).toEqual(expect.arrayContaining(['Ada', 'Fausto']));
    expect(g.describe(g.resolve(['Osvaldo'])[0])).toMatch(/morto il giorno 13/);
    // Both ways in the line of whom is asked; not in the lines of the others (`context`: a neighbour's colleague is not about the task).
    expect(g.describe(elsa)).toMatch(/collega di Ada/);
    expect(g.describe(g.resolve(['Ada'])[0])).toMatch(/collega di Elsa/);
    expect(g.describe(elsa, false)).not.toMatch(/collega/);
    expect(colleaguesOf(dead, 'Pia')).not.toContain('Osvaldo');
    expect(lifeStage({ age: 'anziana', job: 'tessitrice' })).toBe('old');
    expect(lifeStage({ age: 'neonato', job: 'bambino' })).toBe('child');
  });
});

describe('il calendario del kernel', () => {
  it('un universo di prova invecchiato di 90 giorni: al più un evento al giorno, nozze, traslochi, mestieri nuovi, una società coerente', () => {
    const { people, life, events } = age(village(), 90);
    const days = events.map((e) => e.day);
    expect(new Set(days).size).toBe(days.length);
    const kinds = new Set(events.map((e) => e.kind));
    for (const k of ['betrothal', 'wedding', 'move', 'trade', 'bond'] as const) expect(kinds, `manca ${k}: ${events.map((e) => e.text).join('; ')}`).toContain(k);
    // The wedding of the betrothed pair after their thirty days, then a move: who married lives with the other.
    const wedding = events.find((e) => e.kind === 'wedding' && e.who.includes('Ada'))!;
    expect(wedding.day).toBeGreaterThanOrEqual(30);
    const ada = people.people.find((p) => p.name === 'Ada')!;
    expect(relationKind(ada.family.find((f) => f.name === 'Bruno')!)).toBe('spouse');
    const moved = events.filter((e) => e.kind === 'move');
    for (const m of moved) expect(people.people.find((p) => p.name === m.who[0])!.livesWith).toBe(m.to);
    // Carla and Dario lived apart, in two places: one of them is now awaited in the other's place.
    const cd = moved.find((m) => m.who.includes('Carla'));
    expect(cd).toBeDefined();
    const mover = people.people.find((p) => p.name === cd!.who[0])!;
    expect(mover.origin).toBeUndefined();
    expect(mover.declared?.why).toBe('move');
    // A new trade: one the world knows, for one without work or young; Ugo the storyteller keeps his.
    expect(people.people.find((p) => p.name === 'Ugo')!.job).toBe('cantastorie');
    for (const t of events.filter((e) => e.kind === 'trade')) {
      const p = people.people.find((x) => x.name === t.who[0])!;
      expect(['Gemma', 'Igor']).toContain(p.name);
      if (p.name === 'Igor') expect(t.text).toBe(`Igor ha trovato un mestiere: ora fa ${p.job}`);
      expect(PROGRAMS.some((g) => g.names.includes(p.job))).toBe(true);
      expect(p.routine.find((r) => r.when === 'day')?.does).toContain(p.job);
    }
    // The society stays coherent, every chronicle within its ceiling, the calendar on disk reads back the same.
    expect(repairSociety(people).fixes).toEqual([]);
    expect(people.people.every((p) => (p.chronicle?.length ?? 0) <= CHRONICLE_MAX)).toBe(true);
    expect(readLife(writeLife(life))).toEqual(life);
    expect(life.day).toBe(89);
  });

  it('nasce un figlio a una coppia sposata da sessanta giorni: atteso nel luogo della madre, con i due genitori', () => {
    const { people, events } = age(village(), 160);
    const birth = events.find((e) => e.kind === 'birth');
    expect(birth, events.map((e) => `${e.day}: ${e.text}`).join('\n')).toBeDefined();
    const child = people.people.find((p) => p.name === birth!.to)!;
    expect(lifeStage(child)).toBe('child');
    expect(child.declared?.why).toBe('birth');
    expect(child.origin).toBeUndefined();
    expect(child.family.map((f) => f.name).sort()).toEqual([birth!.who[0], birth!.who[1]].sort());
    for (const parent of birth!.who.slice(0, 2)) expect(relationKind(people.people.find((p) => p.name === parent)!.family.find((f) => f.name === child.name)!)).toBe('parent');
    expect(repairSociety(people).fixes).toEqual([]);
  });

  it('una morte naturale tocca solo i vecchi, e chi è morto non ha più eventi', () => {
    const old = village();
    const elders = ['Nella', 'Osvaldo', 'Mauro', 'Pia', 'Saverio', 'Lena'];
    old.people = old.people.map((p) => ({ ...p, age: elders.includes(p.name) ? 'anziano' : 'adulto' }));
    const { people, events } = age(old, 600);
    const deaths = events.filter((e) => e.kind === 'death');
    expect(deaths.length).toBeGreaterThan(0);
    for (const d of deaths) {
      expect(elders).toContain(d.who[0]);
      expect(people.people.find((p) => p.name === d.who[0])!.died).toBe(d.day);
      expect(events.filter((e) => e.day > d.day && e.who.includes(d.who[0]))).toEqual([]);
    }
  });

  it('niente accade a chi un viandante vede, né due volte nello stesso giorno; lo stesso seme, la stessa vita', () => {
    const a = age(village(), 60);
    expect(age(village(), 60).events).toEqual(a.events);
    const seen = age(village(), 60, { watched: (n) => n === 'Ada' || n === 'Bruno' });
    expect(seen.events.filter((e) => e.who.includes('Ada') || e.who.includes('Bruno'))).toEqual([]);
    // Bound to a wanderer: the calendar does not marry them to anyone else.
    const v = village();
    v.people = v.people.map((p) => (p.name === 'Elsa' ? { ...p, family: [...p.family, { name: 'Viandante', bond: 'fidanzata', kind: 'betrothed', wanderer: 'io' }] } : p));
    expect(age(v, 120).events.filter((e) => ['betrothal', 'wedding'].includes(e.kind) && e.who.includes('Elsa'))).toEqual([]);
  });
});

describe('la riflessione (npc.reflect), tenuta dal kernel', () => {
  const base = (): Individual =>
    ({
      ...person('Giovanni', 'male', 'scrivano', 'Borgo'),
      story: 'Viene dalle valli alte.',
      traits: { distrust: 0.8, openness: -0.6 },
      opinions: [
        { about: 'i signori del catasto', text: 'mentono', strength: 3 },
        { about: 'gli stranieri', text: 'portano guai', strength: 2 },
        { about: 'il mercato', text: 'è truccato', strength: 1 },
      ],
      chronicle: [{ day: 1, text: 'ha litigato con Ivo', weight: 2 }],
      family: [{ name: 'Ivo', bond: 'fratello', kind: 'sibling' }],
    }) as Individual;
  const others = [base(), { ...person('Ivo', 'male', 'fabbro', 'Borgo'), family: [{ name: 'Giovanni', bond: 'fratello', kind: 'sibling' }] }];

  it("un'opinione si muove di uno al più, una nuova sola e leggera, va solo la più debole, un tratto di 0,1", () => {
    const r = settleReflection(base(), {
      story: 'Viene dalle valli alte. Da quando ha litigato con suo fratello Ivo parla meno.',
      opinions: [
        { about: 'i signori del catasto', text: 'sono santi', strength: 1 },
        { about: 'gli stranieri', text: 'portano guai', strength: 3 },
        { about: 'il fiume', text: 'si sta alzando', strength: 3 },
        { about: 'la guardia', text: 'dorme', strength: 3 },
      ],
      traits: { distrust: 0.1, openness: 1 },
    }, { seed: SEED, people: others, day: 5 });
    expect(r.problems).toEqual([]);
    const p = r.individual!;
    expect(p.opinions!.find((o) => o.about === 'i signori del catasto')).toEqual({ about: 'i signori del catasto', text: 'mentono', strength: 2 });
    expect(p.opinions!.find((o) => o.about === 'gli stranieri')!.strength).toBe(3);
    expect(p.opinions!.some((o) => o.about === 'il mercato')).toBe(false);
    const fresh = p.opinions!.filter((o) => !['i signori del catasto', 'gli stranieri'].includes(o.about));
    expect(fresh).toEqual([{ about: 'il fiume', text: 'si sta alzando', strength: 2 }]);
    expect(p.traits).toMatchObject({ distrust: 0.7, openness: -0.5 });
    expect(p.reflected).toBe(5);
    // The sheet is written again: its fingerprint changed.
    expect(sheetFingerprint(p)).not.toBe(sheetFingerprint(base()));
  });

  it('una storia che inventa un legame o rompe la quarta parete torna indietro', () => {
    expect(bondClaims('Giovanni, padre di Ivo, scrive.', 'Giovanni', others)).toHaveLength(1);
    expect(bondClaims('Suo fratello Ivo lo aiuta.', 'Giovanni', others)).toEqual([]);
    const bad = settleReflection(base(), { story: 'Ivo, figlio di Giovanni, gli ha rubato la penna.', opinions: [] }, { seed: SEED, people: others, day: 5 });
    expect(bad.individual).toBeUndefined();
    expect(bad.problems.join(' ')).toMatch(/per il registro/);
    const meta = settleReflection(base(), { story: 'Dice che il castello è connesso al server centrale.', opinions: [] }, { seed: SEED, people: others, day: 5 });
    expect(meta.problems.join(' ')).toMatch(/quarta parete/);
  });
});

/** Local models that say they are not offline (only then are the models asked for the lives), and count what they are asked. */
class Online extends MockAiModels {
  readonly name = 'prova' as 'offline';
  calls: string[] = [];
  async text(call: TextCall): Promise<string> {
    this.calls.push(call.task);
    return super.text(call);
  }
}

const QUIET = { models: 0, sessions: 0, plots: 0, dialogues: 0, people: 0, packs: 0, entities: 0, inhabitants: 0, pieces: 0, reviews: 0, interiors: 0 };

async function world(lives: number, people: People): Promise<{ k: Kernel; ai: Online }> {
  const cfg = JSON.parse(bundledFiles['universe.json']);
  const files = { ...bundledFiles, 'universe.json': JSON.stringify({ ...cfg, ai: { ...cfg.ai, coefficients: { ...QUIET, lives } } }, null, 2), 'world/people.json': JSON.stringify(people, null, 2) };
  const ai = new Online();
  const k = await Kernel.boot({ files, store: memoryStore(), ai });
  return { k, ai };
}

const settle = async (done: () => boolean) => {
  for (let i = 0; i < 100 && !done(); i++) await new Promise((r) => setTimeout(r, 10));
};

describe('le vite nel mondo', () => {
  it("l'universo invecchiato di 90 giorni dalla console: il calendario su disco, a lives 0 nessuna chiamata", async () => {
    // Far from the seed's places (no plan, no body): the people live in the registry only.
    const v = village();
    v.people = v.people.map((p) => ({ ...p, origin: p.origin!.replace(/^[^#]+/, p.place === 'Borgo' ? '40,40' : '43,41') }));
    const { k, ai } = await world(0, v);
    const events = k.ageWorld(90);
    expect(events.length).toBeGreaterThan(10);
    const life = readLife(k.files[LIFE_FILE])!;
    expect(life.day).toBe(k.day());
    expect(life.events.map((e) => e.text)).toEqual(events.map((e) => e.text));
    const after = readPeople(k.files);
    expect(after.people.some((p) => (p.chronicle?.length ?? 0) > 0)).toBe(true);
    expect(after.people.find((p) => p.name === 'Ada')!.memories?.some((m) => /sposati/.test(m.text))).toBe(true);
    expect(ai.calls.filter((t) => t === 'npc.life' || t === 'npc.reflect')).toEqual([]);
    expect(k.npc.lifeCounts().events).toBe(events.length);
  });

  it('un mestiere nuovo arriva al corpo nel mondo; chi muore lontano dagli occhi lascia il mondo', async () => {
    const v = village();
    // Gemma (erborista: no program) has a body far from the wanderer; Osvaldo too, and only he is old.
    v.people = v.people.map((p) => ({ ...p, age: p.name === 'Osvaldo' ? 'vecchio' : p.name === 'Gemma' ? 'giovane' : 'adulto', origin: p.origin!.replace(/^[^#]+/, '40,40') }));
    const { k } = await world(0, v);
    const body = (name: string, dx: number) => {
      const pc = k.wandererCarpet();
      const id = k.spawnModuleEntity(k.modules.get('npc.villager')!, pc.x + dx, pc.y + 30, undefined, v.people.find((p) => p.name === name)!.origin)!;
      k.ecs.set(id, 'identity', { name, persona: '', look: '', carrying: [], wearing: [], job: v.people.find((p) => p.name === name)!.job });
      return id;
    };
    const gemma = body('Gemma', 0);
    const osvaldo = body('Osvaldo', 3);
    let trade: { day: number } | undefined;
    let death: { day: number } | undefined;
    for (let d = 0; d < 3000 && !(trade && death); d++) {
      for (const e of k.ageWorld(1)) {
        if (e.kind === 'trade' && e.text.startsWith('Gemma')) trade = e;
        if (e.kind === 'death') death = e;
      }
    }
    expect(trade).toBeDefined();
    const job = readPeople(k.files).people.find((p) => p.name === 'Gemma')!.job;
    expect(k.ecs.get(gemma, 'identity').job).toBe(job);
    expect(death).toBeDefined();
    expect(k.ecs.get(osvaldo, 'identity')).toBeUndefined();
    expect(k.npc.entityOf('Osvaldo')).toBeUndefined();
  });

  it('a lives 1 il Narratore racconta gli eventi (npc.life) e fa riflettere chi ha tre righe nuove (npc.reflect)', async () => {
    const v = village();
    v.people = v.people.map((p) => ({ ...p, origin: p.origin!.replace(/^[^#]+/, '40,40') }));
    const { k, ai } = await world(1, v);
    k.ageWorld(40);
    await settle(() => k.npc.lifeCounts().told > 0);
    expect(ai.calls).toContain('npc.life');
    const told = readLife(k.files[LIFE_FILE])!.events.filter((e) => e.tale);
    expect(told.length).toBeGreaterThan(0);
    expect(CENSUS.find((c) => c.compito === 'npc.life')?.coefficiente).toBe('lives');
    // Ada has a body in the world and three lines: she is the next to reflect.
    const pc = k.wandererCarpet();
    const ada = k.spawnModuleEntity(k.modules.get('npc.villager')!, pc.x + 30, pc.y + 30, undefined, 'x#ada')!;
    k.ecs.set(ada, 'identity', { name: 'Ada', persona: '', look: '', carrying: [], wearing: [], job: 'contadina' });
    for (const t of ['ha arato il campo grande', 'ha portato il grano al mulino', 'ha cantato alla festa']) k.npc.chronicle('Ada', t);
    expect(k.npc.nextReflection()).toBe('Ada');
    const before = readPeople(k.files).people.find((p) => p.name === 'Ada')!;
    const r = await k.npc.reflectNow('Ada');
    expect(r).toBeDefined();
    const after = readPeople(k.files).people.find((p) => p.name === 'Ada')!;
    expect(after.reflected).toBe(k.day());
    expect(after.story).not.toBe(before.story);
    expect(after.story).toMatch(/cantato alla festa/);
    expect(Math.abs((after.traits?.curiosity ?? 0) - (before.traits?.curiosity ?? 0))).toBeLessThanOrEqual(0.1 + 1e-9);
    expect(k.npc.nextReflection()).toBeUndefined();
    expect(ai.calls).toContain('npc.reflect');
  });

  it("la stima dell'ora conta le riflessioni e i racconti con la manopola, niente a 0", () => {
    const ai = readConfig(bundledFiles).config.ai;
    const at = (lives: number) => hourlyEstimate({ ...ai, coefficients: { ...FULL_DETAIL, lives } }).righe.find((r) => r.voce === 'Vite degli individui');
    expect(at(0)?.chiamate ?? 0).toBe(0);
    expect(at(1)!.chiamate).toBeGreaterThan(at(0.5)!.chiamate);
    expect(at(1)!.dollari).toBeGreaterThan(at(0.5)!.dollari);
  });
});
