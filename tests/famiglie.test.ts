// The households of a place (T819, ADR-0444): one every four homes, from one to four, each a nucleus of the reserve in a home of its own, two of one
// place never with the same surname, never more people than the places around hold; the same seed, the same people, alone and in a game of many;
// somebody lives by the start of a world that has people; those the reserve had nobody for come later, only where no wanderer has looked; a
// reserve that ends invents nobody. And a kind the Forge made one person of (`unique`) does not keep the others of that kind out of the world.

import { afterEach, describe, expect, it } from 'vitest';
import type { ChunkPlan } from '../src/kernel/agents/cartography';
import { MockAiModels } from '../src/kernel/ai/mock';
import { bundledFiles } from '../src/kernel/bundle';
import { MemoryChunks } from '../src/kernel/chunks';
import { complexHomes, complexModules } from '../src/kernel/complex';
import { householdSteps } from '../src/kernel/deferred';
import { homeFor, HOUSEHOLDS, householdsWanted, type PlaceHome } from '../src/kernel/homes';
import { Kernel } from '../src/kernel/kernel';
import { defaultRoutine, drawNucleus, nucleiKept, nucleiWanted, readPeople, START_PEOPLE, startNuclei, surnameOf, type Individual, type Nucleus } from '../src/kernel/npc/model';
import { memoryStore } from '../src/kernel/repo';
import type { FileMap } from '../src/kernel/types';
import { DT } from './world';

const TITLE = 'Il Mondo di Prova';
const json = (t: string) => JSON.parse(t);

const person = (name: string, other: string, over: Partial<Individual> = {}): Individual => ({
  name,
  kind: 'npc.villager',
  gender: 'female',
  job: 'fornaia',
  family: [{ name: other, bond: 'sorella', kind: 'sibling' }],
  routine: defaultRoutine('fornaia'),
  repertoire: [{ on: 'greet', text: 'Buona giornata.' }],
  ...over,
});
const pair = (a: string, b: string, over: Partial<Nucleus> = {}): Nucleus => ({ world: TITLE, members: [person(a, b), person(b, a)], ...over });

/** Pairs of the commons that fit any house, no two names alike. */
const PAIRS: Array<[string, string]> = [
  ['Rosaura', 'Ludovico'], ['Palmira', 'Severino'], ['Clarice', 'Amilcare'], ['Ondina', 'Domenico'], ['Edvige', 'Arnaldo'], ['Lisetta', 'Teodoro'], ['Sabina', 'Pietro'], ['Vittoria', 'Riccardo'],
  ['Zelia', 'Gervasio'], ['Marcella', 'Ubaldo'], ['Annunziata', 'Fortunato'], ['Beatrice', 'Cipriano'], ['Nives', 'Ottorino'], ['Ginevra', 'Quirino'], ['Tullia', 'Eusebio'], ['Fosca', 'Venanzio'],
];
const crowd = (n: number): Nucleus[] => PAIRS.slice(0, n).map(([a, b]) => pair(a, b));

/** A world of the Council played offline whose villages have as many houses as their ground holds. */
function world(reserve: Nucleus[], patch: Record<string, unknown> = {}): FileMap {
  const layouts = json(bundledFiles['modules/world.layouts/manifest.json']);
  layouts.layouts.village.program = { type: 'sequence', children: [{ type: 'all', rules: [{ in: 't', out: 'g' }] }, { type: 'stamp', shape: 'huts', codes: { wall: 'a', floor: 'f' }, count: 12 }] };
  const atlas = json(bundledFiles['world/atlas.json']);
  atlas.regions = [{ id: 'borgo', name: 'Il Borgo', description: 'Case una accanto all’altra.', environment: 'village', center: [0, 0], radius: 3 }];
  const cfg = json(bundledFiles['universe.json']);
  return {
    ...bundledFiles,
    'universe.json': JSON.stringify({ ...cfg, ...patch }, null, 2) + '\n',
    'modules/world.layouts/manifest.json': JSON.stringify(layouts, null, 2) + '\n',
    'world/atlas.json': JSON.stringify(atlas, null, 2) + '\n',
    'world/bible.json': JSON.stringify({ ...json(bundledFiles['world/bible.json']), title: TITLE }, null, 2) + '\n',
    'world/people.json': JSON.stringify({ people: [], expected: [], reserve }, null, 2) + '\n',
  };
}

type Inside = {
  homesOf(ch: { cx: number; cy: number; key: string; draft: string }, plan: ChunkPlan): PlaceHome[];
  homeOfOrigin(origin: string): number | undefined;
  npc: { places: { placeFor(id: number, identity: { name: string }, where: string, activity?: string): { x: number; y: number } | undefined } };
};
const inside = (k: Kernel) => k as unknown as Inside;
const booted = (files: FileMap, chunks = new MemoryChunks()) => Kernel.boot({ files, store: memoryStore(), ai: new MockAiModels(), chunks });
const spiral = (r: number): Array<[number, number]> => {
  const out: Array<[number, number]> = [];
  for (let d = 0; d <= r; d++) for (let y = -d; y <= d; y++) for (let x = -d; x <= d; x++) if (Math.max(Math.abs(x), Math.abs(y)) === d) out.push([x, y]);
  return out;
};
const planOf = (k: Kernel, at: string) => k.chunks.get(at)!.plan!;
const peopleOf = (plan: ChunkPlan) => plan.objects.flatMap((o) => (o.individual ? [`${o.individual}@${o.home}`] : []));

describe('le famiglie di un luogo, pure (T819)', () => {
  it('una ogni quattro case, da una a quattro; nessuna dove non si abita', () => {
    expect([0, 1, 4, 5, 8, 9, 12, 13, 16, 23, 400].map(householdsWanted)).toEqual([0, 1, 1, 2, 2, 3, 3, 4, 4, 4, 4]);
  });

  it('la casa di una famiglia: quella del suo mestiere, poi una casa comune, poi quella che c’è; mai due nella stessa finché ce n’è una libera', () => {
    const homes: PlaceHome[] = [{ home: 0, role: 'worship', post: true }, { home: 1, role: 'farm' }, { home: 2 }, { home: 3 }];
    expect(homeFor(homes, new Set(), 'farm')).toBe(1);
    expect(homeFor(homes, new Set(), 'worship')).toBe(0);
    expect(homeFor(homes, new Set())).toBe(2);
    expect(homeFor(homes, new Set([2]))).toBe(3);
    expect(homeFor(homes, new Set([2, 3]))).toBe(1);
    // Every house taken: again from the first, never the church.
    expect(homeFor(homes, new Set([0, 1, 2, 3]))).toBe(2);
    expect(homeFor([], new Set())).toBeUndefined();
  });

  it('due famiglie di un luogo non hanno lo stesso cognome; un luogo senza una casa prende solo chi è scritto per ciò che ha', () => {
    expect(surnameOf('Il professor Aldo Restelli')).toBe('restelli');
    expect(surnameOf('Tobia')).toBeUndefined();
    const reserve = [pair('Rosa Ferrante', 'Matteo Ferrante'), pair('Nando Galli', 'Ornella Galli')];
    const q = { seed: 1, cx: 2, cy: 2, world: TITLE, kinds: new Set(['npc.villager']), taken: [] as string[], fits: ['dwelling'] };
    for (let nth = 0; nth < 8; nth++) expect(drawNucleus(reserve, { ...q, nth, surnames: new Set(['ferrante']) })).toBe(1);
    expect(drawNucleus(reserve, { ...q, any: false })).toBeUndefined();
    expect(drawNucleus([pair('Rosaura', 'Ludovico', { fits: 'worship' })], { ...q, any: false, fits: ['worship'] })).toBe(0);
  });

  it('la Genesi chiede la gente dei luoghi attorno alla partenza, mai meno di prima, mai più di un tetto; la riserva tenuta è il doppio dove si abita', () => {
    expect(startNuclei(true, 1, 0)).toBe(nucleiWanted(true, 1));
    expect(startNuclei(false, 3, 0)).toBe(1);
    expect(startNuclei(true, 2, 10)).toBe(8);
    expect(startNuclei(false, 2, 20)).toBe(4);
    expect(startNuclei(true, 4, 81)).toBe(START_PEOPLE.land);
    expect([nucleiKept(true, 1), nucleiKept(true, 2), nucleiKept(false, 2)]).toEqual([4, 6, 1]);
  });

  it('le case di un complesso si contano prima di tesserlo, le stesse a ogni conto', () => {
    const mod = complexModules(bundledFiles).find((m) => m.setting === 'neapolis')!;
    const count = (seed: number) => complexHomes(mod, bundledFiles, 'lot', seed);
    const all = [1, 2, 3, 4, 5].map(count);
    expect(all).toEqual([1, 2, 3, 4, 5].map(count));
    expect(Math.max(...all)).toBeGreaterThan(4);
    expect(complexHomes(mod, bundledFiles, 'non-c-e', 1)).toBe(1);
  }, 60_000);
});

describe('le famiglie nel mondo (T819)', () => {
  const near = HOUSEHOLDS.near;
  afterEach(() => void ((HOUSEHOLDS as { near: number }).near = near));

  it('più famiglie dove ci sono più case, ognuna nella sua; lo stesso seme la stessa gente, da soli e in molti; il tetto dei luoghi vicini', async () => {
    const compose = async (files: FileMap) => {
      const k = await booted(files);
      for (const [x, y] of spiral(1)) await k.planAhead(x, y);
      return k;
    };
    const k = await compose(world(crowd(16)));
    let most = 0;
    for (const ch of k.chunks.values()) {
      const plan = ch.plan!;
      const homes = inside(k).homesOf(ch, plan);
      const live = new Set(plan.objects.flatMap((o) => (o.individual ? [o.home!] : [])));
      expect(live.size + (plan.awaits ?? 0), ch.key).toBe(homes.length ? householdsWanted(homes.length) : 0);
      // Two of a pair together, no other pair with them.
      for (const h of live) expect(plan.objects.filter((o) => o.individual && o.home === h), ch.key).toHaveLength(2);
      most = Math.max(most, live.size);
    }
    expect(most).toBeGreaterThan(1);
    const who = (x: Kernel) => [...x.chunks.values()].map((ch) => [ch.key, ...peopleOf(ch.plan!)].join(' ')).sort();
    expect(who(await compose(world(crowd(16))))).toEqual(who(k));
    expect(who(await compose(world(crowd(16), { game: { ...json(bundledFiles['universe.json']).game, mode: 'multiplayer', master: 'me' } })))).toEqual(who(k));
    // Never more than the places around hold: with room for five, two pairs in all the nine places.
    (HOUSEHOLDS as { near: number }).near = 5;
    const few = await compose(world(crowd(16)));
    expect([...few.chunks.values()].flatMap((ch) => peopleOf(ch.plan!))).toHaveLength(4);
    expect([...few.chunks.values()].every((ch) => ch.plan!.awaits === 0)).toBe(true);
  }, 240_000);

  it('tutta la famiglia dorme nella sua casa, e una famiglia non in quella di un’altra', async () => {
    const k = await booted(world(crowd(16)));
    for (const [x, y] of spiral(1)) await k.planAhead(x, y);
    const ch = [...k.chunks.values()].find((c) => new Set(c.plan!.objects.flatMap((o) => (o.individual ? [o.home] : []))).size > 1)!;
    const S = k.config.chunkSize;
    for (let i = 0; i < 3; i++) k.tick(DT);
    let seen = 0;
    ch.plan!.objects.forEach((o, i) => {
      if (!o.individual) return;
      const id = k.ecs.query('origin').find((e) => k.ecs.get(e, 'origin').key === `${ch.key}#o${i}`)!;
      expect(id, o.individual).toBeDefined();
      expect(inside(k).homeOfOrigin(`${ch.key}#o${i}`)).toBe(o.home);
      // A child of theirs has their home.
      expect(inside(k).homeOfOrigin(`${ch.key}#o${i}#figlio3`)).toBe(o.home);
      for (const what of ['sleep', undefined]) {
        const at = inside(k).npc.places.placeFor(id, { name: o.individual }, 'home', what)!;
        const tile = (Math.floor(at.y) - ch.cy * S) * S + Math.floor(at.x) - ch.cx * S;
        const lot = ch.lots[o.home!];
        expect([...lot.floor, ...lot.walls, ...lot.doors], `${o.individual} ${what}`).toContain(tile);
      }
      seen++;
    });
    expect(seen).toBeGreaterThan(2);
  }, 240_000);

  it('nel primo luogo o in uno accanto vive qualcuno, per chiunque sia scritto; senza nessuno nella riserva nessuno nasce', async () => {
    const start = async (reserve: Nucleus[]) => {
      const k = await booted(world(reserve));
      for (const [x, y] of spiral(1)) await k.planAhead(x, y);
      return { k, there: [...k.chunks.values()].flatMap((ch) => peopleOf(ch.plan!)) };
    };
    // Written for a mill of a land that is nowhere near: they live by the start all the same, once.
    const one = await start([pair('Rosaura', 'Ludovico', { fits: 'craft', region: 'capanne' })]);
    expect(one.there.map((x) => x.split('@')[0])).toEqual(['Rosaura', 'Ludovico']);
    expect(readPeople(one.k.files).reserve).toBeUndefined();
    const none = await start([]);
    expect(none.there).toEqual([]);
    expect(readPeople(none.k.files).people).toEqual([]);
  }, 240_000);

  it('un luogo mai visto prende dopo le famiglie che gli mancano; uno già visto resta com’è', async () => {
    const chunks = new MemoryChunks();
    const first = await booted(world(crowd(1)), chunks);
    for (const [x, y] of spiral(3)) await first.planAhead(x, y);
    const waiting = [...first.chunks.values()].filter((c) => (c.plan!.awaits ?? 0) > 0).map((c) => c.key);
    expect(waiting.length).toBeGreaterThan(1);
    expect(first.householdsAwaited().size).toBeGreaterThan(0);
    expect(readPeople(first.files).people).toHaveLength(2);
    // The reserve grows, and the world opens again: the wanderer stands far off, by the last of those places alone.
    const files = { ...first.files };
    const people = readPeople(files);
    files['world/people.json'] = JSON.stringify({ ...people, reserve: crowd(16).slice(1) }, null, 2) + '\n';
    const [seen, unseen] = [waiting.find((x) => Math.max(...x.split(',').map((n) => Math.abs(Number(n)))) <= 1) ?? waiting[0], waiting.at(-1)!];
    // Seen in a session before: closed for good.
    const rec = first.chunks.get(seen)!.plan!;
    const second = await booted(files, chunks);
    const inKernel = second as unknown as { recordKey(ch: { cx: number; cy: number; key: string }): string; noteSights(w: Array<{ x: number; y: number }>): void };
    const [sx, sy] = seen.split(',').map(Number), [ux, uy] = unseen.split(',').map(Number);
    await chunks.save(inKernel.recordKey({ cx: sx, cy: sy, key: seen }), { plan: { ...rec, awaits: 0 } });
    await second.planAhead(sx, sy);
    await second.planAhead(ux, uy);
    expect(peopleOf(planOf(second, seen))).toEqual(peopleOf(rec));
    const came = planOf(second, unseen);
    expect(came.awaits).toBe(0);
    expect(peopleOf(came).length).toBeGreaterThan(0);
    expect(readPeople(second.files).people.filter((p) => p.origin?.startsWith(`${unseen}#`))).toHaveLength(peopleOf(came).length);
    // The things of the place are the ones it had, in the order they had: who comes is after them.
    const was = first.chunks.get(unseen)!.plan!;
    expect(came.objects.slice(0, was.objects.length)).toEqual(was.objects);
  }, 240_000);

  it('il kernel segna i luoghi che un viandante ha davanti, dalla prima partita di un universo, e nello stato dice che lo fa', async () => {
    const k = await booted(world(crowd(1)));
    for (const [x, y] of spiral(3)) await k.planAhead(x, y);
    const waiting = () => [...k.chunks.values()].filter((c) => (c.plan!.awaits ?? 0) > 0).length;
    expect(waiting()).toBeGreaterThan(0);
    const S = k.config.chunkSize;
    (k as unknown as { noteSights(w: Array<{ x: number; y: number; vx: number; vy: number }>): void }).noteSights([{ x: 200 * S, y: 0, vx: 0, vy: 0 }]);
    expect(waiting()).toBeGreaterThan(0);
    (k as unknown as { noteSights(w: Array<{ x: number; y: number; vx: number; vy: number }>): void }).noteSights([{ x: S / 2, y: S / 2, vx: 0, vy: 0 }]);
    for (const ch of k.chunks.values()) if (Math.hypot(ch.cx, ch.cy) * S < k.config.circleRadius) expect(ch.plan!.awaits ?? 0, ch.key).toBe(0);
    // The place with the complex of a block may still take some, as soon as the world opens (its block is not known yet); its ring never.
    const may = (plan: Partial<ChunkPlan>) => (k as unknown as { mayWelcome(ch: { cx: number; cy: number; key: string }, plan: unknown): boolean }).mayWelcome({ cx: 40, cy: 40, key: '40,40' }, plan);
    expect(may({ awaits: 2, block: { x: 40, y: 40 }, structures: [{ concept: 'un isolato', complex: 'block', seed: 1 }] })).toBe(true);
    expect(may({ block: { x: 40, y: 40 } })).toBe(false);
    expect([may({ awaits: 0 }), may({ awaits: 2, promise: { id: 'p1' } }), may({ seen: 12 }), may({})]).toEqual([false, false, false, true]);
    k.saveState();
    expect(json(k.files['world/state.json']).sights).toBe(true);
    // A universe played before the kernel marked them does not say it, and its plans of before stay as they are.
    const old = await booted({ ...world(crowd(2)), 'world/state.json': JSON.stringify({ time: 40 }) });
    expect((old as unknown as { sightsKept: boolean }).sightsKept).toBe(false);
  }, 240_000);

  it('una casa di città: il luogo di prima, senza segno, di un universo mai giocato prende le famiglie che gli mancano; di uno giocato no', async () => {
    // A place beside the start with room for more than a family.
    const scout = await booted(world([]));
    for (const [x, y] of spiral(1)) await scout.planAhead(x, y);
    const big = [...scout.chunks.values()].find((c) => householdsWanted(inside(scout).homesOf(c, c.plan!).length) > 1)!;
    const at: [number, number] = [big.cx, big.cy];
    const chunks = new MemoryChunks();
    const first = await booted(world(crowd(1)), chunks);
    await first.planAhead(...at);
    const inKernel = first as unknown as { recordKey(ch: { cx: number; cy: number; key: string }): string };
    const key = inKernel.recordKey(big);
    // As a kernel of before wrote it: no home, no mark.
    const { awaits: _, ...plan } = structuredClone(planOf(first, big.key));
    const old: ChunkPlan = { ...plan, objects: plan.objects.map(({ home: _h, ...o }) => o) };
    const wanted = householdsWanted(inside(first).homesOf(first.chunks.get(big.key)!, plan).length);
    expect(wanted).toBeGreaterThan(1);
    const open = async (state?: string) => {
      const store = new MemoryChunks();
      await store.save(key, { plan: structuredClone(old) });
      const people = readPeople(first.files);
      const k = await booted({ ...first.files, 'world/people.json': JSON.stringify({ ...people, reserve: crowd(8).slice(1) }) + '\n', ...(state ? { 'world/state.json': state } : {}) }, store);
      await k.planAhead(...at);
      return planOf(k, big.key);
    };
    const now = await open();
    expect(new Set(now.objects.flatMap((o) => (o.individual ? [o.home] : []))).size).toBe(wanted);
    expect(now.awaits).toBe(0);
    expect(await open(JSON.stringify({ time: 40 }))).toEqual(old);
  }, 240_000);

  it('la generazione differita chiede la gente che i luoghi aspettano, e arriva subito; un terreno finito non si richiede', async () => {
    const ai = new MockAiModels();
    ai.world = TITLE;
    ai.corruptRate = 0;
    Object.defineProperty(ai, 'name', { value: 'differita' });
    const k = await Kernel.boot({ files: world(crowd(1)), store: memoryStore(), ai, chunks: new MemoryChunks() });
    for (const [x, y] of spiral(2)) await k.planAhead(x, y);
    const missing = () => [...k.householdsAwaited().values()].reduce((n, x) => n + x, 0);
    const before = missing(), reserve = readPeople(k.files).people.length;
    expect(before).toBeGreaterThan(START_PEOPLE.ask);
    const ids: string[] = [];
    for await (const s of householdSteps(k, { gate: undefined as never }, 2, new Set())) {
      ids.push(s.id);
      expect(await s.run()).toBe(true);
    }
    expect(ids).toEqual(['gente:borgo:0', 'gente:borgo:1']);
    expect(missing()).toBeLessThan(before);
    const people = readPeople(k.files).people;
    expect(people.length).toBeGreaterThan(reserve);
    // They stand in their places at once.
    const there = new Set(k.ecs.query('mind', 'origin').map((id) => k.ecs.get(id, 'origin').key as string));
    expect(people.filter((p) => !there.has(p.origin!)).map((p) => p.name)).toEqual([]);
    // The runs before leave no world halfway (T818): the next goes on, with new names for its steps, and a step not run is not asked twice.
    const more: string[] = [];
    for await (const s of householdSteps(k, { gate: undefined as never }, Infinity, new Set(ids))) more.push(s.id);
    expect(more).toEqual(missing() ? ['gente:borgo:2'] : []);
  }, 240_000);

  it('un tipo che è una persona sola non tiene fuori dal mondo gli altri di quel tipo: ognuno col suo nome è lì', async () => {
    const files = world(crowd(16));
    const path = 'modules/npc.villager/manifest.json';
    files[path] = JSON.stringify({ ...json(files[path]), unique: true }, null, 2) + '\n';
    const k = await booted(files);
    for (const [x, y] of spiral(1)) await k.planAhead(x, y);
    const planned = [...k.chunks.values()].flatMap((ch) => ch.plan!.objects.flatMap((o, i) => (o.individual ? [`${ch.key}#o${i}`] : [])));
    expect(planned.length).toBeGreaterThan(4);
    const there = new Set(k.ecs.query('mind', 'origin').map((id) => k.ecs.get(id, 'origin').key as string));
    expect(planned.filter((o) => !there.has(o))).toEqual([]);
    // Seen from afar, before anyone came near them, they are called by their own name, never by their kind's.
    for (const id of k.ecs.query('mind', 'origin')) {
      const [at, n] = (k.ecs.get(id, 'origin').key as string).split('#o');
      const who = k.chunks.get(at)?.plan?.objects[Number(n)]?.individual;
      if (who) expect(k.nameOf(id)).toBe(who);
    }
  }, 240_000);
});
