// V-066 (T785, ADR-0422): the registries of the world read from Lua. What must hold: only the fields the Contract names come out, never a memory,
// a sheet, a bond nor a word of a wanderer (rules 8f, 9), nor what the master has not given to the world yet; a module that reads without end
// stops at its share of the tick, and an answer has a ceiling whatever it is asked (rules 7, 8e); in a registry a module writes one thing only,
// a line of a chronicle, checked by the kernel, a few an hour (rules 0, 2); a line written on the carpet writes none (rule 8b); a mirror and a
// universe that is read only give and take nothing (ADR-0156).

import { describe, expect, it } from 'vitest';
import { MockAiModels } from '../../src/kernel/ai/mock';
import { bundledFiles } from '../../src/kernel/bundle';
import { LUA_KNOBS, LUA_LIMITS, LUA_REGISTRY_FIELDS } from '../../src/kernel/contract';
import { Kernel, type KernelOptions } from '../../src/kernel/kernel';
import { readPeople } from '../../src/kernel/npc/society';
import { named, personRow, placeKey } from '../../src/kernel/registries';
import { memoryStore } from '../../src/kernel/repo';
import type { FileMap } from '../../src/kernel/types';
import { developAll } from '../espressivita/banco';
import { DT, withModules } from '../eventi';
import { PEOPLE, peopleFile, READER, SECRET, venturesFile } from '../registri-lua';

const L = LUA_LIMITS.registries;

const world = (over: FileMap = {}): FileMap => ({ ...withModules(bundledFiles, { 'prova.lettore': READER, 'prova.altro': READER }), 'world/people.json': peopleFile(), 'world/ventures.json': venturesFile(), ...over });
const open = (files: FileMap = world(), opts: Partial<KernelOptions> = {}): Promise<Kernel> => Kernel.boot({ files, store: memoryStore(), ai: new MockAiModels(), ...opts });
const run = (k: Kernel, fn: string, ...args: unknown[]): any => k.runModule('prova.lettore', fn, ...args).value;
const list = (v: unknown): any[] => (Array.isArray(v) ? v : []);
const registry = (k: Kernel): string => k.files['world/people.json'];
const FAULT = 'module:prova.lettore:registries';

describe('V-066 · i registri letti da Lua', () => {
  it('V-066 gli elenchi dei campi sono questi e nessun altro: un campo nuovo si nomina qui e nel Contratto', () => {
    expect(Object.fromEntries(Object.entries(LUA_REGISTRY_FIELDS).map(([r, fields]) => [r, Object.keys(fields)]))).toEqual({
      places: ['key', 'cx', 'cy', 'name', 'region', 'environment', 'loaded'],
      people: ['name', 'kind', 'job', 'home', 'stage', 'alive'],
      ventures: ['id', 'title', 'type', 'state', 'place', 'phase', 'progress', 'x', 'y'],
      precincts: ['id', 'name', 'x', 'y', 'width', 'height', 'ring', 'lane', 'runs', 'count', 'speed', 'laps'],
      rides: ['id', 'name', 'medium', 'kind', 'length', 'width', 'speed', 'line'],
    });
    for (const never of ['memories', 'sheet', 'family', 'said', 'story', 'persona', 'opinions', 'traits', 'chronicle', 'repertoire', 'wandererBond', 'team', 'born_from', 'concept', 'card'])
      for (const [r, fields] of Object.entries(LUA_REGISTRY_FIELDS)) expect(Object.keys(fields), `${r}.${never}`).not.toContain(never);
    expect(L.reads.value).toBeLessThanOrEqual(8);
    expect(L.places.value).toBeLessThanOrEqual(121);
    expect(L.people.value).toBeLessThanOrEqual(64);
    expect(L.ventures.value).toBeLessThanOrEqual(64);
    expect(L.precincts.value).toBeLessThanOrEqual(32);
    expect(L.rides.value).toBeLessThanOrEqual(48);
    expect(L.lines.value).toBeLessThanOrEqual(4);
    expect(L.text.value).toBeLessThanOrEqual(200);
  });

  it('V-066 nessuna parola di un viandante, nessun ricordo, scheda, legame: di ciò che i registri tengono esce solo ciò che è nominato', async () => {
    const k = await open();
    // The registry the test writes does hold them all, in every field that may.
    const inside = readPeople(k.files).people.find((p) => p.name === 'Berta')!;
    for (const f of ['family', 'story', 'persona', 'look', 'memories', 'sheet', 'opinions', 'said', 'repertoire'] as const) expect(JSON.stringify(inside[f]), f).toContain(SECRET);
    const seen = [run(k, 'people'), run(k, 'ventures'), run(k, 'places', 1, 1, 90), ...PEOPLE.slice(0, 5).map((p) => run(k, 'person', p.name))];
    const text = JSON.stringify(seen);
    expect(list(seen[0])).toHaveLength(PEOPLE.length);
    expect(list(seen[1])).toHaveLength(2);
    expect(text).not.toContain(SECRET);
    expect(text).not.toContain('anna');
    const fields = (rows: unknown) => new Set(list(rows).flatMap((r) => Object.keys(r)));
    for (const f of fields(seen[0])) expect(Object.keys(LUA_REGISTRY_FIELDS.people)).toContain(f);
    for (const f of fields(seen[1])) expect(Object.keys(LUA_REGISTRY_FIELDS.ventures)).toContain(f);
    // Nor who is only named (`expected`), nor who is in the reserve and in no place yet.
    k.tick(DT);
    expect(run(k, 'person', 'Riserva') ?? undefined).toBeUndefined();
    // A field added to the registry tomorrow stays home.
    expect(named('people', { name: 'Berta', diary: SECRET })).toEqual({ name: 'Berta' });
    expect(JSON.stringify(personRow({ ...inside, diary: SECRET } as never))).not.toContain(SECRET);
  }, 60_000);

  it('V-066 ciò che il master non ha ancora dato al mondo non esce: una regione trattenuta, dove sarà un individuo dichiarato', async () => {
    const atlas = JSON.parse(bundledFiles['world/atlas.json']);
    atlas.regions.push({ id: 'trattenuta', name: 'La Valle del Master', description: 'una valle', environment: 'village', center: [1, 0], radius: 0, master: true, kind: 'held' });
    const k = await open(world());
    await developAll(k);
    k.applyFiles({ ...k.files, 'world/atlas.json': JSON.stringify(atlas) });
    const S = k.config.chunkSize;
    const [there] = k.placesSeen(1.5 * S, 0.5 * S);
    expect(there).toMatchObject({ key: '1,0' });
    expect(there.region).not.toBe('La Valle del Master');
    expect(run(k, 'person', 'Olga')).toEqual({ name: 'Olga', kind: 'npc.villager', job: 'fornaia', stage: 'adult', alive: true });
    expect(list(run(k, 'people', '7,7'))).toEqual([]);
  }, 60_000);

  it('V-066 un modulo che legge senza fine si ferma alla sua quota del tick e ha il suo guasto, uno solo; gli altri leggono', async () => {
    const k = await open();
    k.tick(DT);
    expect(run(k, 'greedy', 1000)).toBe(L.reads.value);
    expect(k.faults.list().filter((f) => f.key === FAULT)).toHaveLength(1);
    // The readings share the one quota, and past it an answer is empty, never an error in the module.
    const after = k.runModule('prova.lettore', 'each_once');
    expect(after).toEqual({ value: { places: 0, people: 0, ventures: 0, person: false }, failed: false });
    expect(k.runModule('prova.altro', 'each_once').value).toMatchObject({ people: PEOPLE.length, ventures: 2, person: true });
    // The next tick it reads again; the fault passes after a quiet second.
    k.tick(DT);
    expect(run(k, 'greedy', 3)).toBe(3);
    expect(k.faults.has(FAULT)).toBe(true);
    for (let i = 0; i < 70; i++) k.tick(DT);
    expect(k.faults.has(FAULT)).toBe(false);
  }, 60_000);

  it('V-066 il registro si legge una volta per ogni volta che è scritto, non a ogni domanda', async () => {
    const people = Array.from({ length: 200 }, (_, i) => ({ ...PEOPLE[1], name: `Fornaia ${i}`, origin: `0,0#${i}` }));
    const k = await open(world({ 'world/people.json': peopleFile(people) }));
    k.peopleSeen();
    const parse = JSON.parse;
    let read = 0;
    JSON.parse = ((text: string, ...rest: []) => (read++, parse(text, ...rest))) as typeof JSON.parse;
    try {
      for (let i = 0; i < 100; i++) k.personSeen(`Fornaia ${i}`), k.peopleSeen('0,0');
    } finally {
      JSON.parse = parse;
    }
    expect(read).toBe(0);
  }, 60_000);

  it('V-066 una risposta ha un tetto qualunque cosa si chieda: raggi e punti senza misura, chiavi che non sono luoghi, un registro affollato', async () => {
    const crowd = Array.from({ length: 90 }, (_, i) => ({ ...PEOPLE[1], name: `Fornaia ${i}`, origin: `0,0#${i}`, ...(i < 40 ? { died: 1 } : {}) }));
    const k = await open(world({ 'world/people.json': peopleFile(crowd) }));
    await developAll(k);
    const S = k.config.chunkSize;
    const here = list(run(k, 'people', '0,0'));
    expect(here).toHaveLength(L.people.value);
    // The living all, then the dead as many as there is room for.
    expect(here.filter((p) => p.alive)).toHaveLength(50);
    expect(here.slice(0, 50).every((p) => p.alive)).toBe(true);
    // Every place around is written: at most a square of eleven, whatever the radius.
    const save = (k as unknown as { placeWritten(key: string, plan: unknown): void; worldKey(): string });
    for (let cy = -20; cy <= 20; cy++) for (let cx = -20; cx <= 20; cx++) save.placeWritten(`${save.worldKey()}${cx},${cy}`, { place: { name: `Luogo ${cx} ${cy}` }, layout: 'village' });
    for (const r of [5 * S, 1e6, 1e300]) {
      const got = k.placesSeen(0.5 * S, 0.5 * S, r);
      expect(got, String(r)).toHaveLength(L.places.value);
      expect(got.every((p) => Math.abs(Number(p.cx)) <= L.reach.value && Math.abs(Number(p.cy)) <= L.reach.value)).toBe(true);
    }
    for (const r of [Infinity, NaN, -1, 'tutto', undefined]) expect(k.placesSeen(0.5 * S, 0.5 * S, r).length, String(r)).toBeLessThanOrEqual(L.places.value);
    // A point that is no point, or so far that a place and the next are the same number: nothing, and at once.
    for (const x of [NaN, Infinity, -Infinity, 1e300, 1e18, '1', null, undefined]) expect(k.placesSeen(x, 1, 90), String(x)).toEqual([]);
    k.tick(DT);
    for (const place of ['', '0', '0,0,0', '0.5,1', '1e3,2', '../people', 'x'.repeat(100_000), 7]) expect(placeKey(place), String(place).slice(0, 20)).toBeUndefined();
    expect(list(run(k, 'people', 'x'.repeat(100_000)))).toEqual([]);
    expect(list(run(k, 'ventures', 7))).toEqual([]);
    expect(placeKey('-0,007')).toBe('0,7');
    expect(run(k, 'person', '__proto__') ?? undefined).toBeUndefined();
    expect(run(k, 'person', 'constructor') ?? undefined).toBeUndefined();
  }, 60_000);

  it('V-066 gli impianti del mondo (T795): solo i campi nominati, mai il nome della terra che li tiene, un tetto, e la stessa quota del tick', async () => {
    const held = 'La Pista del Master';
    const laid = (n: number) => ({ precincts: [{ id: 'ippodromo', x: 20, y: 20, w: 3, h: 3, region: held }, ...Array.from({ length: n }, (_, i) => ({ id: `opera-${i}`, x: 40 + 4 * i, y: 20, w: 2, h: 2, region: held, note: SECRET }))] });
    const config = { ...JSON.parse(bundledFiles['universe.json']), setting: 'aurora' };
    const k = await open(world({ 'universe.json': JSON.stringify(config), 'world/precincts.json': JSON.stringify(laid(60)) }));
    k.tick(DT);
    const got = list(run(k, 'precincts'));
    expect(got).toHaveLength(L.precincts.value);
    expect(got[0]).toMatchObject({ id: 'ippodromo', width: 3, height: 3, ring: 'precinct.ippodromo.1' });
    for (const row of got) for (const f of Object.keys(row)) expect(Object.keys(LUA_REGISTRY_FIELDS.precincts)).toContain(f);
    expect(JSON.stringify(got)).not.toContain(held);
    expect(JSON.stringify(got)).not.toContain(SECRET);
    // One quota with the other registries.
    k.tick(DT);
    expect(run(k, 'greedy', L.reads.value)).toBe(L.reads.value);
    expect(list(run(k, 'precincts'))).toEqual([]);
    expect(k.faults.has(FAULT)).toBe(true);
  }, 60_000);

  it('V-066 la cronaca: poche righe all’ora per modulo, controllate; ciò che non passa non arriva al registro', async () => {
    const k = await open();
    const before = registry(k);
    const refused = ['Berta sa di vivere in una simulazione', 'ha trovato il codice sorgente del mondo', '<img src=x onerror=alert(1)>', 'x'.repeat(L.text.value + 1), 'x'.repeat(1_000_000), 'ha visto ‮anna', '   ', '…!?'];
    for (const text of refused) {
      const r = run(k, 'chronicle', 'Berta', text);
      expect(r.ok, text.slice(0, 40)).toBe(false);
      expect(typeof r.why, text.slice(0, 40)).toBe('string');
    }
    for (const [name, text] of [[7, 'ha riso'], ['Berta', { a: 1 }], [undefined, undefined]]) expect(run(k, 'chronicle', name, text).ok).toBe(false);
    expect(registry(k)).toBe(before);
    // What was refused did not count: the lines of the hour are all there; past them, no more, for this module only.
    for (let i = 0; i < L.lines.value; i++) expect(run(k, 'chronicle', 'Berta', `ha sfornato il pane numero ${i}`).ok).toBe(true);
    const full = registry(k);
    expect(run(k, 'chronicle', 'Berta', 'ha sfornato ancora')).toMatchObject({ ok: false, why: expect.stringContaining(`${L.lines.value} righe`) });
    expect(registry(k)).toBe(full);
    expect((k.runModule('prova.altro', 'chronicle', 'Berta', 'ha comprato la farina').value as { ok: boolean }).ok).toBe(true);
    k.time += 3601;
    expect(run(k, 'chronicle', 'Berta', 'ha chiuso il forno').ok).toBe(true);
    // Only the chronicle of who was named changed.
    const now = JSON.parse(registry(k)).people as Array<Record<string, unknown>>;
    const was = JSON.parse(before).people as Array<Record<string, unknown>>;
    for (const p of was) if (p.name !== 'Berta') expect(now.find((q) => q.name === p.name)?.chronicle, String(p.name)).toBeUndefined();
    expect(now.find((p) => p.name === 'Berta')!.chronicle).toHaveLength(L.lines.value + 2);
  }, 60_000);

  it('V-066 una riga del tappeto legge entro la sua quota e non scrive nella cronaca di nessuno', async () => {
    const k = await open();
    const before = registry(k);
    const self = k as unknown as { lineRunning: boolean };
    const line = (src: string): string | null => {
      expect(k.sandbox.setLine('prova', src)).toBeNull();
      self.lineRunning = true;
      try {
        return k.sandbox.runLine('prova', true);
      } finally {
        self.lineRunning = false;
      }
    };
    expect(line('world.chronicle("Berta", "ha detto che Anna è una strega")')).toBe('false');
    expect(registry(k)).toBe(before);
    expect(line('world.person("Berta").job')).toBe('"fornaia"');
    for (let i = 0; i < 20; i++) line('world.person("Berta") ~= nil');
    expect(line('world.person("Berta") ~= nil')).toBe('false');
    k.tick(DT);
    expect(line('world.person("Berta") ~= nil')).toBe('true');
  }, 60_000);

  it('V-066 uno specchio non dà niente, e un universo che si legge soltanto non riceve righe', async () => {
    const mirror = await open(world(), { mirror: true });
    expect(mirror.placesSeen(1, 1, 90)).toEqual([]);
    expect(mirror.peopleSeen()).toEqual([]);
    expect(mirror.personSeen('Berta')).toBeUndefined();
    expect(mirror.venturesSeen()).toEqual([]);
    expect(mirror.precinctsSeen()).toEqual([]);
    for (const knob of LUA_KNOBS) expect(mirror.knobSeen(knob)).toBeUndefined();
    expect(run(mirror, 'chronicle', 'Berta', 'ha riso').ok).toBe(false);

    const cfg = JSON.parse(bundledFiles['universe.json']);
    const old = await open(world({ 'universe.json': JSON.stringify({ ...cfg, kernel: '9.9.0', kernels: undefined }) }));
    expect(old.readOnly()).toBeTruthy();
    const before = registry(old);
    expect(run(old, 'person', 'Berta')).toMatchObject({ job: 'fornaia' });
    expect(run(old, 'chronicle', 'Berta', 'ha riso')).toMatchObject({ ok: false, why: expect.stringContaining('si legge soltanto') });
    expect(registry(old)).toBe(before);
  }, 60_000);
});
