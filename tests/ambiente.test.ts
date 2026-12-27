// T774 (ADR-0427): the hour of the world and its light read from Lua, and the ambience a module asks for a region and for a while: a colour, a
// mist, a sky, what falls, the colour of the ground. The ceilings, the corona and what a client may hear are in `sicurezza/ambiente.test.ts`.

import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { groundOf, type AmbientView } from '../src/kernel/ambient';
import { bundledFiles } from '../src/kernel/bundle';
import type { Kernel } from '../src/kernel/kernel';
import { DEFAULT_NATURE, STILL_DAY } from '../src/kernel/nature';
import { dayPhase } from '../src/kernel/npc/model';
import { airGoal, airOf, AmbienceLayer, Fade, FADE_SECONDS, hourSeen, weather, type FrameLight } from '../src/render/ambience';
import { MAT, U } from '../src/render/materials';
import { WindborneLayer } from '../src/render/windborne';
import { FALL_LOOK, FALLING, fallSeconds } from '../src/render/windbornestep';
import { SessionClient } from '../src/session/client';
import { fakeLink } from '../src/session/protocol';
import { SessionServer } from '../src/session/server';
import { ask, looks, middle, open, world, still } from './ambiente';
import { closeWorld, newLasting, open as openLasting, play, universeWith } from './espressivita/banco';
import { DT, manyPlayers } from './eventi';

const withNature = (nature: Record<string, unknown>) => {
  const cfg = JSON.parse(bundledFiles['universe.json']);
  return world({ 'universe.json': JSON.stringify({ ...cfg, nature: { ...DEFAULT_NATURE, ...nature } }, null, 2) });
};
const hour = (k: Kernel, ...at: number[]): any => k.runModule('prova.cielo', 'hour', ...at).value;

describe('the hour of the world, from Lua', () => {
  it('world.day is the day of the kernel, its phase the one its people live by, its seconds go from dawn to dawn', async () => {
    for (const length of [600, 1440, 120]) {
      const k = await open(withNature({ day: length }));
      for (const t of [0, 1, length * 0.29, length * 0.5, length * 0.87, length * 0.88, length * 1.4, length * 7.999, length * 365.25]) {
        k.time = t;
        const h = hour(k);
        expect(h.day, `${t}`).toBe(k.day());
        expect(h.length).toBe(k.daySeconds());
        expect(h.phase).toBe(dayPhase(t, length));
        expect(h.seconds).toBeGreaterThanOrEqual(0);
        expect(h.seconds).toBeLessThan(length);
        // The day and its seconds together are the time: nothing has to be worked out of `time`.
        expect((h.day - 0.12) * length + h.seconds).toBeCloseTo(t, 2);
        expect(h.light).toBeCloseTo(k.daylight(), 9);
        expect(h.world).toBe(h.light);
      }
      // Dawn is the start of a day, with the light at its half; deep in the night there is none.
      k.time = (1 - 0.12) * length + 0.001;
      expect(hour(k)).toMatchObject({ day: 1, phase: 'morning' });
      expect(hour(k).light).toBeCloseTo(0.5, 1);
      k.time = (0.75 - 0.12) * length;
      expect(hour(k)).toMatchObject({ phase: 'night', light: 0 });
    }
  }, 120_000);

  it('under a light that never changes it is always full day, and its days still go by', async () => {
    const k = await open(withNature({ day: STILL_DAY }));
    k.time = 450;
    expect(hour(k, 1, 1)).toMatchObject({ day: k.day(), length: 600, light: 1 });
  }, 60_000);

  it('a planet has a light of its own', async () => {
    const k = await open(withNature({ geography: 'void', planets: [{ geography: 'continent', sky: 'earth', day: 900, gravity: 1 }] }));
    const { planetPlace } = await import('../src/kernel/planets');
    const there = planetPlace(1, k.config.chunkSize) * k.config.chunkSize;
    k.time = 600 * 0.63;
    expect(hour(k, there, 0).light).toBeCloseTo(k.daylight(there), 9);
    expect(hour(k, there, 0).light).not.toBeCloseTo(hour(k, there, 0).world, 3);
  }, 60_000);
});

describe('what stands asked of the ambience', () => {
  it('a storm is over one region and nowhere else; the land between the regions is one, the first place with it', async () => {
    const k = await open();
    const conca = middle(k, 3, 0);
    expect(ask(k, 'sky', 'storm', conca)).toEqual({ ok: true });
    expect(ask(k, 'precip', 'rain', { ...conca, amount: 1 })).toEqual({ ok: true });
    const storm = { sky: 'storm', precip: ['rain', 1] };
    expect(looks(k, [2, 0], [4, 1], [3, -1], [1, 0], [5, 0], [3, 2], [0, 0])).toEqual([storm, storm, storm, undefined, undefined, undefined, undefined]);
    // Asked from a point where the atlas has no region: all the land between them, never the region.
    expect(ask(k, 'fog', 0.4, middle(k, 0, 0))).toEqual({ ok: true });
    expect(looks(k, [0, 0], [-3, 5], [3, 0])).toEqual([{ fog: 0.4 }, { fog: 0.4 }, storm]);
  }, 60_000);

  it('it ends at its hour, by itself, and asked again it stands longer', async () => {
    const k = await open();
    const at = middle(k, 3, 0);
    ask(k, 'fog', 0.5, { ...at, seconds: 30 });
    k.time += 29;
    expect(looks(k, [3, 0])).toEqual([{ fog: 0.5 }]);
    ask(k, 'fog', 0.5, { ...at, seconds: 30 });
    k.time += 29;
    expect(looks(k, [3, 0])).toEqual([{ fog: 0.5 }]);
    k.time += 1.5;
    expect(looks(k, [3, 0])).toEqual([undefined]);
    expect(k.ambientSeen()).toBeUndefined();
    // Unsaid, a day of the world.
    ask(k, 'fog', 0.5, at);
    k.time += k.daySeconds() - 1;
    expect(looks(k, [3, 0])).toEqual([{ fog: 0.5 }]);
    k.time += 1.5;
    expect(looks(k, [3, 0])).toEqual([undefined]);
  }, 60_000);

  it('a module taken away stops weighing on the world at once', async () => {
    const k = await open();
    ask(k, 'tint', '#ff0000', middle(k, 3, 0), 'prova.sasso');
    ask(k, 'fog', 0.2, middle(k, 3, 0));
    expect(looks(k, [3, 0])).toEqual([{ tint: ['#ff0000', 0.25], fog: 0.2 }]);
    const files = Object.fromEntries(Object.entries(k.files).filter(([p]) => !p.startsWith('modules/prova.sasso/')));
    k.applyFiles(files);
    expect(looks(k, [3, 0])).toEqual([{ fog: 0.2 }]);
    // And it is not kept: a module of the same name that comes later starts from nothing.
    k.saveState();
    expect(JSON.parse(k.files['world/state.json']).ambient.map((a: any) => a.by)).toEqual(['prova.cielo']);
  }, 60_000);

  it('a region wins over the world, the last asked over the one before; the same module changes what it asked, and takes it back', async () => {
    const k = await open();
    const conca = middle(k, 3, 0);
    // The whole world: a system, without a point.
    expect(ask(k, 'precip', 'snow')).toEqual({ ok: true });
    expect(ask(k, 'fog', 0.3)).toEqual({ ok: true });
    expect(looks(k, [0, 0], [3, 0])).toEqual([{ precip: ['snow', 0.6], fog: 0.3 }, { precip: ['snow', 0.6], fog: 0.3 }]);
    // Dry in the hollow, under the snow of the world.
    ask(k, 'precip', 'none', conca, 'prova.sasso');
    expect(looks(k, [0, 0], [3, 0])).toEqual([{ precip: ['snow', 0.6], fog: 0.3 }, { fog: 0.3 }]);
    ask(k, 'precip', 'ash', { ...conca, amount: 0.9 });
    expect(looks(k, [3, 0])).toEqual([{ precip: ['ash', 0.9], fog: 0.3 }]);
    // Its own again: one, the new one.
    ask(k, 'precip', 'dust', conca);
    expect(looks(k, [3, 0])).toEqual([{ precip: ['dust', 0.6], fog: 0.3 }]);
    ask(k, 'precip', undefined, conca);
    expect(looks(k, [3, 0])).toEqual([{ fog: 0.3 }]);
    ask(k, 'precip', undefined, conca, 'prova.sasso');
    ask(k, 'fog', undefined);
    expect(looks(k, [0, 0], [3, 0])).toEqual([{ precip: ['snow', 0.6] }, { precip: ['snow', 0.6] }]);
    expect(ask(k, 'sky', 'clear', conca)).toEqual({ ok: true });
    expect(looks(k, [3, 0])).toEqual([{ precip: ['snow', 0.6] }]);
  }, 60_000);

  it('the ground takes a colour terrain by terrain, all the land or only the codes said, never the water, a wall or a floor', async () => {
    const k = await open();
    const at = middle(k, 3, 0);
    ask(k, 'ground', '#EEF4FA', { ...at, tiles: 'gm' });
    ask(k, 'ground', '#805030', { ...at, tiles: 'm', amount: 0.5 });
    const [look] = looks(k, [3, 0]) as any[];
    // The last asked first, the colour in small letters, the codes in order.
    expect(look).toEqual({ ground: [['#805030', 0.5, 'm'], ['#eef4fa', 0.7, 'gm']] });
    expect(groundOf(look, 'm', k.palette.m)).toEqual(['#805030', 0.5]);
    expect(groundOf(look, 'g', k.palette.g)).toEqual(['#eef4fa', 0.7]);
    expect(groundOf(look, 'p', k.palette.p)).toBeUndefined();
    // Taken back: the one of those terrains, or all of them.
    ask(k, 'ground', undefined, { ...at, tiles: 'm' });
    expect(looks(k, [3, 0])).toEqual([{ ground: [['#eef4fa', 0.7, 'gm']] }]);
    ask(k, 'ground', '#ffffff', at);
    ask(k, 'ground', undefined, at);
    expect(looks(k, [3, 0])).toEqual([undefined]);
    ask(k, 'ground', '#ffffff', at);
    const [all] = looks(k, [3, 0]) as any[];
    const takes = (code: string) => !!groundOf(all, code, k.palette[code]);
    expect(['g', 'p', 's', 't', 'r', 'm'].every(takes)).toBe(true);
    expect(['w', 'o', 'h', 'b', 'f', 'l'].some(takes)).toBe(false);
  }, 60_000);

  it('what is not asked right is refused with the reason, and nothing changes', async () => {
    const k = await open();
    const at = middle(k, 3, 0);
    const wrong: Array<[unknown, unknown, Record<string, unknown>?]> = [
      ['weather', 'rain', at],
      ['sky', 'green', at],
      ['precip', 'frogs', at],
      ['tint', 'red', at],
      ['tint', '#fff', at],
      ['fog', 'thick', at],
      ['ground', '#ffffff', { ...at, tiles: 'abcdefghijklmnopqrstuvwxyz' }],
      ['ground', '#ffffff', { ...at, tiles: 7 }],
      ['tint', '#ffffff', { ...at, amount: 'much' }],
      ['fog', 0.5, { ...at, seconds: 0 }],
      ['fog', 0.5, { ...at, seconds: -3 }],
      ['fog', 0.5, { x: 3 }],
      ['fog', 0.5, { x: 'east', y: 2 }],
    ];
    for (const [key, value, t] of wrong) {
      const r = ask(k, key, value, t);
      expect(r.ok, `${String(key)} ${String(value)}`).toBe(false);
      expect(typeof r.why).toBe('string');
    }
    expect(looks(k, [3, 0])).toEqual([undefined]);
    // A strength past its most is its most.
    ask(k, 'tint', '#112233', { ...at, amount: 9 });
    ask(k, 'fog', 7, at);
    expect(looks(k, [3, 0])).toEqual([{ tint: ['#112233', 0.5], fog: 1 }]);
  }, 60_000);

  it('it lasts as the game does: saved with its hour, found again, gone when its hour has passed', async () => {
    const k = await open();
    k.time = 5000;
    ask(k, 'sky', 'storm', { ...middle(k, 3, 0), seconds: 100 });
    ask(k, 'ground', '#ffffff', { ...middle(k, 0, 0), seconds: 1000, tiles: 'g' });
    expect(k.saveState()).toBe(true);
    const saved = JSON.parse(k.files['world/state.json']).ambient;
    expect(saved).toEqual([
      { key: 'sky', value: 'storm', region: 'conca', until: 5100, by: 'prova.cielo' },
      { key: 'ground', value: '#ffffff', amount: 0.7, tiles: 'g', land: 0, until: 6000, by: 'prova.cielo' },
    ]);
    const again = await open({ ...k.files });
    expect(looks(again, [3, 0], [0, 0])).toEqual([{ sky: 'storm' }, { ground: [['#ffffff', 0.7, 'g']] }]);
    again.time += 200;
    expect(looks(again, [3, 0], [0, 0])).toEqual([undefined, { ground: [['#ffffff', 0.7, 'g']] }]);
    again.saveState();
    expect(JSON.parse(again.files['world/state.json']).ambient).toHaveLength(1);
  }, 60_000);

  it('a world nobody asks anything of has nothing in its state, and works nothing out', async () => {
    const k = await open();
    expect(k.ambientSeen()).toBeUndefined();
    expect(k.ambientViewAt(0, 0)).toBeUndefined();
    k.saveState();
    expect(JSON.parse(k.files['world/state.json'])).not.toHaveProperty('ambient');
  }, 60_000);

  it('what the renderer asks is the same object while nothing changes', async () => {
    const k = await open();
    k.tick(DT);
    ask(k, 'fog', 0.3, { ...middle(k, 0, 0), seconds: 500 });
    const seen = k.ambientSeen();
    expect(seen).toBeDefined();
    const chunks = k.chunks.size;
    for (let i = 0; i < 120; i++) k.tick(DT);
    if (k.chunks.size === chunks) expect(k.ambientSeen()).toBe(seen);
    ask(k, 'fog', 0.6, middle(k, 0, 0));
    expect(k.ambientSeen()).not.toBe(seen);
  }, 60_000);
});

describe('the seasons without writing a tile', () => {
  it('the winter is a colour of the ground and a snow, renewed at every dawn: no place keeps anything of it, and in spring it is gone', async () => {
    const w = newLasting(still(universeWith('mech.inverno')));
    const k = await openLasting(w);
    const day = k.daySeconds();
    const seen = () => {
      const c = k.wandererCarpet();
      return looks(k, [Math.floor(c.x / k.config.chunkSize), Math.floor(c.y / k.config.chunkSize)])[0] as any;
    };
    expect(seen()).toBeUndefined();
    // The first winter: the days from 9 to 11 of a year of twelve, from the dawn of the first.
    k.time = (9 - 0.12) * day + 1;
    play(k, 1);
    expect(seen()).toEqual({ precip: ['snow', 0.5], ground: [['#eef4fa', 0.8, 'egmpx']] });
    const edits = () => [...k.chunks.values()].reduce((n, ch) => n + Object.keys((ch.plan as { edits?: object } | undefined)?.edits ?? {}).length, 0);
    expect(edits()).toBe(0);
    // Closed in winter, opened in winter: the snow is there from the first frame.
    await closeWorld(k, w);
    const again = await openLasting(w);
    expect(again.ambientSeen()?.looks[0]?.ground).toBeDefined();
    again.time = (12 - 0.12) * day + 1;
    play(again, 1);
    expect(again.ambientSeen()).toBeUndefined();
  }, 120_000);
});

describe('in a game of many', () => {
  it('each client gets what the places around its wanderer look like, when it changes, and nothing when it ends', async () => {
    const k = await open(manyPlayers(world()));
    const server = new SessionServer(k);
    const { server: s, client: c } = fakeLink();
    server.connect(s);
    const session = new SessionClient(c, { id: 'anna' });
    await session.ready;
    expect(session.ambient).toBeUndefined();
    const S = k.config.chunkSize;
    const at = k.wandererAt('anna')!;
    const here = `${Math.floor(at.x / S)},${Math.floor(at.y / S)}`;
    ask(k, 'precip', 'rain', { x: at.x, y: at.y, seconds: 20 });
    const heard: unknown[] = [];
    session.onMessage = (m) => void (m.t === 'update' && m.ambient !== undefined && heard.push(m.ambient));
    for (let i = 0; i < 120; i++) server.tick(DT);
    const view = session.ambient!;
    expect(view.looks[view.at[here]!]).toEqual({ precip: ['rain', 0.6] });
    expect(heard.length).toBeGreaterThan(0);
    k.time += 25;
    for (let i = 0; i < 60; i++) server.tick(DT);
    expect(heard.at(-1)).toBeNull();
    expect(session.ambient).toBeUndefined();
  }, 60_000);

  it('who comes in finds it at the door', async () => {
    const k = await open(manyPlayers(world()));
    k.tick(DT);
    const server = new SessionServer(k);
    ask(k, 'sky', 'overcast', middle(k, 0, 0));
    const { server: s, client: c } = fakeLink();
    server.connect(s);
    const session = new SessionClient(c, { id: 'bruno' });
    await session.ready;
    expect(session.ambient?.looks).toEqual([{ sky: 'overcast' }]);
  }, 60_000);
});

// --- On screen ---------------------------------------------------------------------------------------------------------------------------

const light = (): FrameLight => ({
  sun: new THREE.Color('#fff0d8'),
  sunIntensity: 2,
  sky: new THREE.Color('#dcecff'),
  ground: new THREE.Color('#5a4a3a'),
  hemiIntensity: 1,
  background: new THREE.Color('#9cc8e8'),
  near: 12,
  far: 33,
  shadow: 0.8,
});

describe('the light under an ambience', () => {
  it('no change is over in less than two seconds, whatever is asked and however often', () => {
    expect(FADE_SECONDS).toBeGreaterThanOrEqual(2);
    const f = new Fade([0]);
    f.go([1]);
    let t = 0, most = 0;
    while (f.moving && t < 10) {
      const was = f.now[0]!;
      f.step(DT);
      t += DT;
      most = Math.max(most, Math.abs(f.now[0]! - was) / DT);
    }
    expect(f.now[0]).toBe(1);
    expect(t).toBeGreaterThanOrEqual(FADE_SECONDS - DT);
    // Never faster than once and a half the even pace.
    expect(most).toBeLessThanOrEqual(1.5 / FADE_SECONDS + 1e-6);
    // Black and white at every frame: it does not flash, it stays about where it is.
    const g = new Fade([0.5]);
    for (let i = 0; i < 600; i++) {
      const was = g.now[0]!;
      g.go([i % 2]);
      g.step(DT);
      expect(Math.abs(g.now[0]! - was)).toBeLessThan(0.01);
    }
    expect(Math.abs(g.now[0]! - 0.5)).toBeLessThan(0.1);
  });

  it('without an ambience the light is the one of the hour, to the number', () => {
    const l = light();
    weather(l, airOf([1, 1, 1, 0, 0, 0, 0, 0]), 1, 15);
    expect(l).toEqual(light());
    expect(hourSeen(0.8, airOf([1, 1, 1, 0, 0, 0, 0, 0]))).toBe(0.8);
  });

  it('a storm darkens, the mist closes in and leaves the wanderer out, a dusk is never lighter than the hour, the colour is the one asked', () => {
    const look = (l: Parameters<typeof airGoal>[0]) => airOf(airGoal(l, [1, 1, 1, 0, 0, 0, 0, 0]));
    const storm = light();
    weather(storm, look({ sky: 'storm' }), 1, 15);
    const clouds = light();
    weather(clouds, look({ sky: 'overcast' }), 1, 15);
    expect(storm.sunIntensity).toBeLessThan(clouds.sunIntensity);
    expect(clouds.sunIntensity).toBeLessThan(light().sunIntensity);
    expect(storm.shadow).toBeLessThan(clouds.shadow);
    const mist = light();
    weather(mist, look({ fog: 1 }), 1, 15);
    expect(mist.far).toBeLessThan(light().far);
    const over = (15 - mist.near) / (mist.far - mist.near);
    expect(over).toBeLessThan(0.25);
    expect(hourSeen(1, look({ sky: 'dusk' }))).toBeCloseTo(0.3, 9);
    expect(hourSeen(0.1, look({ sky: 'dusk' }))).toBe(0.1);
    const red = light();
    weather(red, look({ tint: ['#ff0000', 0.5] }), 1, 15);
    expect(red.sun.g).toBeCloseTo(light().sun.g / 2, 5);
    expect(red.sun.r).toBeGreaterThan(red.sun.g);
    // Under the stars there is no sky to cloud.
    const starry = light();
    weather(starry, look({ sky: 'storm', fog: 1 }), 1, 15, true);
    expect(starry.background).toEqual(light().background);
    expect(starry.far).toBe(light().far);
  });
});

describe('the ground and what falls, on screen', () => {
  /** What the layers read of a kernel: some places of one terrain or two, a view, no wind. */
  const stage = (asked?: AmbientView) => {
    const S = 4;
    const chunks = new Map<string, unknown>();
    for (const [cx, cy] of [[0, 0], [1, 0]]) chunks.set(`${cx},${cy}`, { key: `${cx},${cy}`, cx, cy, version: 1, tiles: 'ggggwwwwggggwwww' });
    const k = {
      asked,
      config: { chunkSize: S },
      chunks,
      palette: { g: { layer: 'ground' }, w: { layer: 'liquid' } },
      ambientSeen() {
        return this.asked;
      },
      windView: () => undefined,
      tileAt: (_x: number, y: number) => (Math.floor(y) % 2 === 0 ? 'g' : 'w'),
      groundAt: () => 0,
      shedding: () => ({ particles: [] }),
      structureAt: () => undefined,
    };
    return k as unknown as Kernel & { asked?: AmbientView };
  };
  const snow = (amount = 0.8): AmbientView => ({ looks: [{ ground: [['#ffffff', amount]], precip: ['snow', 1] }], at: { '0,0': 0 } });
  const at = { x: 2, y: 2 }, on = { shown: true, sheltered: false, away: false }, scroll = { ix: 0, iy: 0 };
  /** The strength in the texture at a tile. */
  const alpha = (x: number, y: number) => {
    const W = U.tintTex.value.image.width;
    const i = ((y - U.tintAt.value.y) * W + (x - U.tintAt.value.x)) * 4;
    return (U.tintTex.value.image.data as Uint8Array)[i + 3]!;
  };

  it('the colour is on the tiles of the land of that region only, a place found with it has it at once, one it comes to takes it slowly', () => {
    const k = stage(snow());
    const layer = new AmbienceLayer();
    layer.update(k, DT, 0, at, scroll, on);
    expect(U.tintOn.value).toBe(1);
    expect(layer.ground.tiles).toBe(8);
    expect(alpha(1, 0)).toBe(204);
    expect(alpha(1, 1)).toBe(0);
    expect(alpha(5, 0)).toBe(0);
    // It goes: little by little, and then nothing is drawn.
    k.asked = undefined;
    let t = 5;
    for (; t < 6; t += DT) layer.update(k, DT, t, at, scroll, on);
    expect(alpha(1, 0)).toBeGreaterThan(60);
    expect(alpha(1, 0)).toBeLessThan(150);
    for (; t < 8.5; t += DT) layer.update(k, DT, t, at, scroll, on);
    expect(U.tintOn.value).toBe(0);
    // It comes to places already in sight.
    k.asked = snow(1);
    for (; t < 9; t += DT) layer.update(k, DT, t, at, scroll, on);
    expect(alpha(1, 0)).toBeGreaterThan(0);
    expect(alpha(1, 0)).toBeLessThan(80);
    for (; t < 12; t += DT) layer.update(k, DT, t, at, scroll, on);
    expect(alpha(1, 0)).toBe(255);
  });

  it('with the corona nothing of it is left, at once: neither the light, nor the ground, nor what falls', () => {
    const k = stage({ looks: [{ tint: ['#ff0000', 0.5], fog: 1, sky: 'storm', precip: ['rain', 1], ground: [['#ffffff', 1]] }], at: { '0,0': 0 } });
    const layer = new AmbienceLayer(), scene = new THREE.Scene(), falling = new WindborneLayer(scene);
    const falls = (key: string) => layer.fallsOn(key);
    let air = layer.update(k, DT, 0, at, scroll, on);
    for (let i = 0; i < 30; i++) falling.update(k, DT, i * DT, { ox: 0, oy: 0 }, at, true, falls);
    expect(air).toMatchObject({ tinted: 0.5, fog: 1, storm: 1 });
    expect(falling.falling).toBeGreaterThan(0);
    air = layer.update(k, DT, 1, at, scroll, { ...on, shown: false });
    falling.update(k, DT, 1, { ox: 0, oy: 0 }, at, false, layer.view ? falls : undefined);
    expect(air).toMatchObject({ tinted: 0, fog: 0, storm: 0, overcast: 0, dusk: 0 });
    expect(U.tintOn.value).toBe(0);
    expect(layer.view).toBeUndefined();
    expect(falling.falling).toBe(0);
    for (const m of scene.children as THREE.InstancedMesh[]) expect(m.count).toBe(0);
  });

  it('what falls falls on its own region, within its ceiling, also where no wind blows, and not on the floors of a building one is in', () => {
    const k = stage(snow());
    const layer = new AmbienceLayer(), scene = new THREE.Scene(), falling = new WindborneLayer(scene);
    layer.update(k, DT, 0, at, scroll, on);
    let most = 0;
    for (let i = 0; i < 60 * 12; i++) {
      falling.update(k, DT, i * DT, { ox: 0, oy: 0 }, at, true, (key) => layer.fallsOn(key));
      most = Math.max(most, falling.falling);
    }
    expect(most).toBeGreaterThan(5);
    expect(most).toBeLessThanOrEqual(FALLING.max);
    const xs = (scene.children as THREE.InstancedMesh[]).flatMap((m) => Array.from({ length: m.count }, (_, i) => (m.instanceMatrix.array as Float32Array)[i * 16 + 12]!));
    // Born over the four tiles of the place, taken a little way by the air.
    expect(xs.length).toBeGreaterThan(0);
    expect(Math.min(...xs)).toBeGreaterThan(-1);
    expect(Math.max(...xs)).toBeLessThan(4 + 12);
    const roofed = { ...k, structureAt: () => 7 } as unknown as Kernel;
    const inside = new WindborneLayer(new THREE.Scene());
    for (let i = 0; i < 120; i++) inside.update(roofed, DT, i * DT, { ox: 0, oy: 0 }, at, true, (key) => layer.fallsOn(key), { id: 7, feet: 0, cut: 1.15, eye: { x: 2, y: 14, z: 10 } });
    expect(inside.falling).toBe(0);
    // Everywhere, at the full amount: the window fills up to the ceiling and no further.
    const all = new WindborneLayer(new THREE.Scene());
    for (let i = 0; i < 60 * 8; i++) all.update(k, DT, i * DT, { ox: 0, oy: 0 }, at, true, () => ['snow', 1]);
    expect(all.falling).toBeGreaterThan(FALLING.max * 0.5);
    expect(all.falling).toBeLessThanOrEqual(FALLING.max);
    for (const look of Object.values(FALL_LOOK)) expect(fallSeconds(look)).toBeGreaterThan(0.3);
  });

  it('from a room one sees what falls only outside: not over its floor, nor between the eye and it, whatever falls; another house hides nothing', () => {
    // A house of six tiles by six, its middle at 0, 0, and one like it further east; the camera to the south, as in the game.
    const house = (x: number, y: number, z?: number) => (z === 0 && Math.abs(x) <= 3 && Math.abs(y) <= 3 ? 7 : Math.abs(x - 10) <= 3 && Math.abs(y) <= 3 ? 8 : undefined);
    const k = { ...stage(), tileAt: () => 'g', structureAt: house } as unknown as Kernel;
    const eye = { x: 0, y: 12.3, z: 8.6 }, CUT = 1.15, who = { x: 0, y: 0 };
    for (const kind of ['rain', 'snow', 'ash', 'dust'] as const) {
      const scene = new THREE.Scene(), layer = new WindborneLayer(scene);
      /** How many boxes are drawn with a point of theirs (the middle, the ends) seen over the room, over the ground around it, over the other house. */
      const seen = () => {
        const n = { room: 0, out: 0, other: 0 };
        for (const m of scene.children as THREE.InstancedMesh[]) {
          const a = m.instanceMatrix.array as Float32Array;
          for (let i = 0; i < m.count; i++) for (const e of [0, 0.5, -0.5]) {
            const o = i * 16, x = a[o + 12]! + a[o + 4]! * e, h = a[o + 13]! + a[o + 5]! * e, z = a[o + 14]! + a[o + 6]! * e;
            if (h <= CUT || h >= eye.y) continue;
            const u = (eye.y - CUT) / (eye.y - h), sx = eye.x + (x - eye.x) * u, sz = eye.z + (z - eye.z) * u;
            const id = house(sx, sz, 0);
            if (id === 7) n.room++;
            else if (id === 8) n.other++;
            else n.out++;
          }
        }
        return n;
      };
      const run = (room?: { id: number; feet: number; cut: number; eye: typeof eye }) => {
        const sum = { room: 0, out: 0, other: 0, hidden: 0 };
        for (let i = 0; i < 60 * 12; i++) {
          layer.update(k, DT, i * DT, { ox: 0, oy: 0 }, who, true, () => [kind, 1], room);
          if (i > 60 * 8 && i % 10 === 0) for (const [f, v] of Object.entries(seen())) sum[f as 'room'] += v;
          sum.hidden += layer.falling - layer.drawn;
        }
        return sum;
      };
      const open = run(), inside = run({ id: 7, feet: 0, cut: CUT, eye });
      expect(open.room, kind).toBeGreaterThan(0);
      expect(inside.room, kind).toBe(0);
      expect(inside.out, kind).toBeGreaterThan(open.out * 0.6);
      expect(inside.other, kind).toBeGreaterThan(0);
      // What is not drawn lives on: going out one finds it.
      expect(inside.hidden, kind).toBeGreaterThan(0);
    }
  });

  it('the ground’s materials read the colour over their grain, with the cut and the clip of the world', () => {
    for (const [m, grain] of [[MAT.land, false], [MAT.ground, true]] as const) {
      const lib = THREE.ShaderLib.toon;
      const sh = { vertexShader: lib.vertexShader, fragmentShader: lib.fragmentShader, uniforms: {} } as unknown as THREE.WebGLProgramParametersWithUniforms;
      m.onBeforeCompile(sh, undefined as unknown as THREE.WebGLRenderer);
      expect(sh.uniforms.uTintTex).toBe(U.tintTex);
      expect(sh.fragmentShader).toMatch(/if \(length\(vClipXZ\) > uClipR\) discard;/);
      const f = sh.fragmentShader;
      expect(f.indexOf('tintSpeck')).toBeGreaterThan(f.indexOf('#include <color_fragment>'));
      if (grain) expect(f.indexOf('tintSpeck =')).toBeGreaterThan(f.indexOf('grainOn ='));
      else expect(f).not.toContain('grainHash');
    }
    expect(new Set([MAT.world, MAT.land, MAT.ground].map((m) => m.customProgramCacheKey())).size).toBe(3);
  });
});
