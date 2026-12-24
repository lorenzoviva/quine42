// V-069 (T774, ADR-0427): the ambience asked from Lua. What must hold: nothing of it in the corona nor in the studio (rule 8), and the kernel says
// so, not the renderer; a module cannot fill the world with it, ask without end, make it stand for ever nor make a screen flash (rules 7, 8e);
// the whole world is only a system's, a line of the carpet asks nothing (rule 8b); a client gets how the places look and never who asked it,
// until when, nor the region the master holds (rule 8f), and believes only what is within the lists; a save written by hand is read the same way.

import { describe, expect, it } from 'vitest';
import { ambientValue, readAmbientView } from '../../src/kernel/ambient';
import { MockAiModels } from '../../src/kernel/ai/mock';
import { LUA_AMBIENT, LUA_LIMITS, LUA_PRECIPS, LUA_SKIES } from '../../src/kernel/contract';
import { Kernel } from '../../src/kernel/kernel';
import { memoryStore } from '../../src/kernel/repo';
import { FADE_SECONDS } from '../../src/render/ambience';
import { FALLING } from '../../src/render/windbornestep';
import { SessionClient } from '../../src/session/client';
import { playerFiles, publicFiles } from '../../src/session/files';
import { fakeLink, type ServerMsg } from '../../src/session/protocol';
import { SessionServer } from '../../src/session/server';
import { ThinClient } from '../../src/session/thin';
import { ask, ATLAS, looks, middle, open, world } from '../ambiente';
import { DT, manyPlayers } from '../eventi';

const L = LUA_LIMITS.ambient;
const FAULT = 'module:prova.cielo:ambient';
const standing = (k: Kernel): Array<Record<string, unknown>> => (k as unknown as { ambience: { toSave(): Array<Record<string, unknown>> } }).ambience.toSave();

describe("V-069 · l'atmosfera chiesta da Lua", () => {
  it('V-069 gli elenchi sono chiusi e i tetti sono questi: uno più largo si decide qui e nel Contratto', () => {
    expect(Object.keys(LUA_AMBIENT)).toEqual(['tint', 'fog', 'sky', 'precip', 'ground']);
    expect(LUA_SKIES).toEqual(['clear', 'overcast', 'storm', 'dusk']);
    expect(LUA_PRECIPS).toEqual(['none', 'rain', 'snow', 'ash', 'dust']);
    expect(L.asks.value).toBeLessThanOrEqual(8);
    expect(L.entries.value).toBeLessThanOrEqual(64);
    expect(L.module.value).toBeLessThan(L.entries.value);
    expect(L.days.value).toBeLessThanOrEqual(7);
    expect(LUA_AMBIENT.tint.amount.most).toBeLessThanOrEqual(0.5);
    // On screen: no change over in less than two seconds, a few particles.
    expect(FADE_SECONDS).toBeGreaterThanOrEqual(2);
    expect(FALLING.max).toBeLessThanOrEqual(1500);
  });

  it('V-069 niente nella corona e niente nello studio, da soli e in uno specchio: lo dice il kernel', async () => {
    const k = await open();
    k.tick(DT);
    for (const [key, value] of [['sky', 'storm'], ['precip', 'rain'], ['tint', '#ff0000'], ['ground', '#ffffff'], ['fog', 1]]) expect(ask(k, key, value).ok).toBe(true);
    const { mirror } = await joined(await open(manyPlayers(world())), 'anna', (host) => ask(host, 'sky', 'storm'));
    const R = k.config.circleRadius;
    const room = k.corona.building('persone')!.storeys[0]!;
    for (const [who, kernel] of [['da soli', k], ['specchio', mirror]] as const) {
      expect(kernel.ambientSeen(), who).toBeDefined();
      const home = { ...kernel.wandererPos() };
      for (const at of [{ x: R, y: 0 }, { x: 0, y: -R - 4 }, { x: room.ox + 12.5, y: room.oy + 10.5 }]) {
        Object.assign(kernel.wandererPos(), at);
        expect(kernel.coronaRevealed(), `${who} ${at.x}`).toBe(true);
        expect(kernel.ambientSeen(), `${who} ${at.x}`).toBeUndefined();
      }
      // Just inside the edge the world is as it is.
      Object.assign(kernel.wandererPos(), { x: R - 0.5, y: 0 });
      expect(kernel.ambientSeen(), who).toBeDefined();
      Object.assign(kernel.wandererPos(), home);
    }
  }, 60_000);

  it('V-069 un modulo che chiede senza fine si ferma alla sua quota del tick e ha il suo guasto, uno solo; gli altri chiedono', async () => {
    const k = await open();
    k.tick(DT);
    expect(k.runModule('prova.cielo', 'flood', 500).value).toBe(L.asks.value);
    expect(k.faults.list().filter((f) => f.key === FAULT)).toHaveLength(1);
    expect(k.runModule('prova.sasso', 'ask', 'fog', 0.5, middle(k, 0, 0)).value).toMatchObject({ ok: true });
    for (let i = 0; i < 70; i++) k.tick(DT);
    expect(k.faults.has(FAULT)).toBe(false);
    // Asked at every tick with another value, it is one thing standing, not hundreds.
    for (let i = 0; i < 200; i++) {
      k.tick(DT);
      k.runModule('prova.cielo', 'ask', 'tint', i % 2 ? '#000000' : '#ffffff', { amount: 1 });
    }
    expect(standing(k).filter((a) => a.key === 'tint')).toHaveLength(1);
    expect(k.faults.has(FAULT)).toBe(false);
  }, 60_000);

  it('V-069 ciò che sta in piedi ha un tetto, per modulo e nel mondo, e una fine: qualunque durata si chieda', async () => {
    const regions = Array.from({ length: 80 }, (_, i) => ({ id: `r${i}`, name: `Regione ${i}`, description: '', environment: 'fields', center: [10 + i * 3, 0], radius: 1 }));
    const k = await open(world({ 'world/atlas.json': JSON.stringify({ regions }) }));
    let taken = 0;
    for (let i = 0; i < 80; i++) if (ask(k, 'fog', 0.5, middle(k, 10 + i * 3, 0)).ok) taken++;
    expect(taken).toBe(L.module.value);
    const why = ask(k, 'fog', 0.5, middle(k, 10 + 79 * 3, 0));
    expect(why).toMatchObject({ ok: false, why: expect.stringContaining(String(L.module.value)) });
    // One of those it has already: it changes, there is room for it.
    expect(ask(k, 'fog', 0.9, middle(k, 10, 0)).ok).toBe(true);
    // Taken back, another has its place.
    expect(ask(k, 'fog', undefined, middle(k, 10, 0)).ok).toBe(true);
    expect(ask(k, 'fog', 0.5, middle(k, 10 + 79 * 3, 0)).ok).toBe(true);
    // However many modules: the world's ceiling.
    const A = (k as unknown as { ambience: { put(a: Record<string, unknown>): true | string } }).ambience;
    for (let m = 0; m < 9; m++) for (let i = 0; i < 20; i++) A.put({ key: 'fog', value: 0.5, region: `r${i}`, until: 1e6, by: `mod.${m}` });
    expect(standing(k)).toHaveLength(L.entries.value);

    const j = await open();
    for (const seconds of ['1e300', '1e999', String(365 * j.daySeconds())]) {
      j.tick(DT);
      expect(j.runModule('prova.cielo', 'long', seconds).value, seconds).toBe(true);
      expect(standing(j)[0]!.until).toBeLessThanOrEqual(j.time + L.days.value * j.daySeconds() + 1);
    }
    for (const seconds of [NaN, -Infinity, 0, '9', {}, true]) expect(ask(j, 'fog', 0.5, { ...middle(j, 0, 0), seconds }).ok, String(seconds)).toBe(false);
  }, 60_000);

  it('V-069 tutto il mondo è solo di un sistema; una riga del tappeto non chiede niente, e un punto senza misura non è una regione', async () => {
    const k = await open();
    expect(ask(k, 'sky', 'storm', undefined, 'prova.sasso')).toMatchObject({ ok: false, why: expect.stringContaining('sistema') });
    expect(ask(k, 'sky', 'storm', {}, 'prova.sasso').ok).toBe(false);
    for (const x of ['nan', '1e999', '-1e999', '1e300', '1e13']) expect(k.runModule('prova.cielo', 'far', x).value, x).toBe(false);
    const self = k as unknown as { lineRunning: boolean };
    expect(k.sandbox.setLine('prova', 'world.ambient_set("sky", "storm", { x = 1, y = 1 })')).toBeNull();
    self.lineRunning = true;
    expect(k.sandbox.runLine('prova', true)).toBe('false');
    self.lineRunning = false;
    expect(standing(k)).toEqual([]);
    // A module of the world is a system no more: what it asked of the whole world stops.
    ask(k, 'fog', 0.5);
    expect(looks(k, [0, 0])).toEqual([{ fog: 0.5 }]);
    const manifest = JSON.parse(k.files['modules/prova.cielo/manifest.json']);
    k.applyFiles({ ...k.files, 'modules/prova.cielo/manifest.json': JSON.stringify({ ...manifest, kind: 'entity', appearance: { glyph: 'o', color: '#808080' } }) });
    expect(looks(k, [0, 0])).toEqual([undefined]);
  }, 60_000);

  it('V-069 a un client va come appaiono i luoghi, e nient’altro: né chi lo ha chiesto, né fino a quando, né la regione che il master trattiene', async () => {
    const k = await open(manyPlayers(world()));
    // The master holds the hollow: for the world it is not there yet, so it is of the land around it.
    const atlas = JSON.parse(ATLAS);
    Object.assign(atlas.regions[0], { master: true, kind: 'held' });
    k.applyFiles({ ...k.files, 'world/atlas.json': JSON.stringify(atlas) });
    expect(ask(k, 'sky', 'storm', { ...middle(k, 3, 0), seconds: 777 }).ok).toBe(true);
    ask(k, 'ground', '#ffffff', { ...middle(k, 0, 0), tiles: 'g' });
    ask(k, 'precip', 'none', middle(k, 0, 0));
    const heard: ServerMsg[] = [];
    const { server, session } = await joined(k, 'anna', () => undefined, heard);
    for (let i = 0; i < 600; i++) {
      // Asked anew at every tick: a client hears of it at the pace of the wind, not at the module's.
      ask(k, 'fog', (i % 50) / 50, middle(k, 0, 0));
      server.tick(DT);
    }
    const views = [session.ambient, ...heard.flatMap((m) => ('ambient' in m && m.ambient ? [m.ambient] : []))];
    expect(views.length).toBeGreaterThan(2);
    // Ten seconds of the world: twice a second at most, and what it came in with.
    expect(views.length).toBeLessThanOrEqual(10 * 2 + 3);
    for (const v of views) {
      expect(Object.keys(v!).sort()).toEqual(['at', 'looks']);
      for (const l of v!.looks) for (const f of Object.keys(l)) expect(['tint', 'fog', 'sky', 'precip', 'ground']).toContain(f);
      for (const [place, i] of Object.entries(v!.at)) {
        expect(place).toMatch(/^-?\d+,-?\d+$/);
        expect(i).toBeLessThan(v!.looks.length);
      }
      // The hollow looks as what is around it: nothing says where its border is.
      expect(v!.looks).toHaveLength(1);
    }
    const said = JSON.stringify([views, heard.filter((m) => m.t === 'update')]);
    for (const never of ['prova.cielo', '"until"', '"by"', 'conca', 'La Conca']) expect(said, never).not.toContain(never);
    // Nor by the files: the state of the world stays on the server.
    k.saveState();
    expect(k.files['world/state.json']).toContain('prova.cielo');
    expect(playerFiles(k.files)['world/state.json']).toBeUndefined();
    expect(publicFiles(k.files)['world/state.json']).toBeUndefined();
  }, 60_000);

  it('V-069 un client non si fida di ciò che arriva, e uno specchio non chiede niente', async () => {
    const good = { looks: [{ sky: 'storm', fog: 0.5 }], at: { '0,0': 0 } };
    expect(readAmbientView(good)).toEqual(good);
    for (const bad of [
      null,
      7,
      'storm',
      [],
      {},
      { looks: [], at: {} },
      { looks: good.looks },
      { looks: good.looks, at: [0] },
      { looks: Array.from({ length: 65 }, () => ({ fog: 1 })), at: { '0,0': 0 } },
      { looks: good.looks, at: Object.fromEntries(Array.from({ length: 1025 }, (_, i) => [`${i},0`, 0])) },
      { looks: good.looks, at: { __proto__: null, here: 0, '1,1': 9, '2,2': -1, '3,3': 0.5, '4,4': 'x' } },
      { looks: [{ sky: 'green', fog: 'x', tint: ['red', 1], precip: ['frogs', 1], ground: 'all' }], at: { '0,0': 0 } },
    ])
      expect(readAmbientView(bad), JSON.stringify(bad)?.slice(0, 60)).toBeUndefined();
    // Past the strengths of the Contract: their most. A field nobody named: not there.
    const strong = readAmbientView({ looks: [{ tint: ['#ff0000', 1], fog: 9, precip: ['rain', 1e9], ground: [['#ffffff', NaN], ['#ffffff', 7, 'g'.repeat(5000)], ['#000000', 9, 'g']], html: '<img>' }], at: { '0,0': 0 } })!;
    expect(strong.looks).toEqual([{ tint: ['#ff0000', 0.5], fog: 1, precip: ['rain', 1], ground: [['#000000', 1, 'g']] }]);

    const { mirror } = await joined(await open(manyPlayers(world())), 'anna', () => undefined);
    expect(mirror.ambientSeen()).toBeUndefined();
    mirror.applyAmbient({ looks: 'x' });
    expect(mirror.ambientSeen()).toBeUndefined();
    mirror.applyAmbient(good);
    expect(mirror.ambientSeen()).toEqual(good);
    const own = await Kernel.boot({ files: world(), store: memoryStore(), ai: new MockAiModels(), mirror: true });
    expect(ask(own, 'fog', 1)).toMatchObject({ ok: false });
    expect(own.ambientViewAt(0, 0)).toBeUndefined();
  }, 60_000);

  it('V-069 un salvataggio scritto a mano si legge come ciò che chiede un modulo: entro gli elenchi, i tetti e le durate', async () => {
    const good = { key: 'fog', value: 0.4, land: 0, until: 1000, by: 'prova.cielo' };
    const bad: unknown[] = [
      null,
      7,
      { ...good, key: '__proto__' },
      { ...good, key: 'constructor' },
      { ...good, value: 'thick' },
      { ...good, until: 'never' },
      { ...good, until: 1 },
      { ...good, by: 5 },
      { ...good, land: 0.5 },
      { ...good, region: { id: 'conca' } },
      { ...good, region: 'x'.repeat(1000), land: undefined },
      { key: 'ground', value: 'url(x)', land: 0, until: 1000, by: 'prova.cielo' },
    ];
    const state = (ambient: unknown) => world({ 'world/state.json': JSON.stringify({ time: 100, ambient }) });
    const k = await open(state([...bad, good]));
    expect(standing(k)).toEqual([good]);
    expect(looks(k, [0, 0])).toEqual([{ fog: 0.4 }]);
    const far = await open(state([{ ...good, until: 1e12 }]));
    expect(standing(far)[0]!.until).toBeLessThanOrEqual(100 + L.days.value * far.daySeconds());
    const crowd = await open(state(Array.from({ length: 5000 }, (_, i) => ({ ...good, land: undefined, region: `r${i}`, by: `m${i % 9}` }))));
    expect(standing(crowd).length).toBeLessThanOrEqual(L.entries.value);
    // A thing that would ask for the whole world does not get it from the file either.
    const thing = await open(state([{ key: 'fog', value: 1, until: 1000, by: 'prova.sasso' }]));
    expect(looks(thing, [0, 0])).toEqual([undefined]);
    for (const raw of ['x', 7, null, { a: 1 }]) expect(standing(await open(state(raw))), String(raw)).toEqual([]);
  }, 120_000);

  it('V-069 `world.day` è una copia, `world.daylight` un numero da 0 a 1 qualunque cosa si chieda', async () => {
    const files = world({ 'modules/prova.ladro/manifest.json': JSON.stringify({ id: 'prova.ladro', name: 'ladro', kind: 'system', logic: 'logic.lua', order: 61 }), 'modules/prova.ladro/logic.lua': 'local M = {}\nfunction M.steal()\n  local d = world.day()\n  d.day = 99\n  d.length = 1\n  local l = { world.daylight(0/0, 1), world.daylight(1/0), world.daylight("x", {}), world.daylight(-1e300, 0) }\n  return { day = world.day().day, length = world.day().length, light = l }\nend\nreturn M\n' });
    const k = await open(files);
    const r = k.runModule('prova.ladro', 'steal').value as { day: number; length: number; light: number[] };
    expect(r).toMatchObject({ day: 0, length: k.daySeconds() });
    expect(r.light).toHaveLength(4);
    for (const l of r.light) expect(l >= 0 && l <= 1).toBe(true);
    expect(k.day()).toBe(0);
    for (const key of Object.keys(LUA_AMBIENT) as Array<keyof typeof LUA_AMBIENT>) for (const v of [undefined, null, {}, [], NaN, '\u0000', '#GGGGGG']) expect(ambientValue(key, v), `${key} ${String(v)}`).toHaveProperty('why');
  }, 60_000);
});

/** A wanderer in a game of many with a thin client of their own: the server, the session and the mirror; `before` runs with the world ticked once. */
async function joined(k: Kernel, id: string, before: (k: Kernel) => unknown, heard: ServerMsg[] = []): Promise<{ server: SessionServer; session: SessionClient; mirror: Kernel }> {
  k.tick(DT);
  before(k);
  const server = new SessionServer(k);
  const { server: s, client: c } = fakeLink();
  c.onMessage((m) => void heard.push(m));
  server.connect(s);
  const session = new SessionClient(c, { id });
  await session.ready;
  const mirror = await Kernel.boot({ files: session.files, store: memoryStore(), ai: new MockAiModels(), mirror: true });
  void new ThinClient(mirror, session);
  for (let i = 0; i < 40; i++) server.tick(DT);
  return { server, session, mirror };
}
