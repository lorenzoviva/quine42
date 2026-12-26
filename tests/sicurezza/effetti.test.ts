// V-077 (T784, ADR-0439): the sounds and the effects asked from Lua. What must hold: a screen never flashes past what an eye should be shown,
// whoever asks, however many they are, and whatever a server says; only a program of the library that passed the validator is played, never one
// of the game's own nor a piece of music; a module that asks without end stops at its share and does not take the others' (rule 8e); nothing
// with the corona (rule 8); a client gets which, where and nothing else (rule 8f), and believes only what is within the lists (rule 8i).

import { describe, expect, it } from 'vitest';
import { CUE_REASONS, LUA_FLASHES, LUA_LIMITS } from '../../src/kernel/contract';
import { flashOf, readCues, StrongLights, strengthOf, type WorldCue } from '../../src/kernel/cues';
import { EASE, SteadyLights, type Lamp } from '../../src/render/steadylights';
import { SessionServer } from '../../src/session/server';
import { by, glow, heard, join, open, run, world } from '../effetti';
import { DT, manyPlayers } from '../eventi';

const L = LUA_LIMITS.cues;
const FAULT = 'module:prova.campana:cue';

/** The most strength shown in any second, of effects shown at these times. */
const busiest = (shown: Array<{ at: number; strength: number }>): number => Math.max(0, ...shown.map((s) => shown.filter((o) => o.at >= s.at && o.at - s.at < 1).reduce((n, o) => n + o.strength, 0)));

describe('V-077 · i suoni e gli effetti chiesti da Lua', () => {
  it('V-077 gli elenchi sono chiusi e i tetti sono questi: uno più largo si decide qui e nel Contratto', () => {
    expect(Object.keys(LUA_FLASHES)).toEqual(['spark', 'smoke', 'dust', 'splash', 'glow', 'shake']);
    expect(Object.keys(CUE_REASONS)).toEqual(['module', 'often', 'name', 'where', 'value']);
    expect(L.strong.value).toBeLessThanOrEqual(3);
    expect(L.asks.value).toBeLessThanOrEqual(4);
    expect(L.universe.value).toBeLessThanOrEqual(30);
    expect(L.module.value).toBeLessThan(L.universe.value);
    expect(L.update.value).toBeLessThanOrEqual(16);
    expect(L.voices.value).toBeLessThan(8);
    for (const f of Object.values(LUA_FLASHES)) {
      expect(f.size.most).toBeLessThanOrEqual(4);
      expect(f.seconds.most).toBeLessThanOrEqual(3);
    }
  });

  it('V-077 i lampi: in un secondo qualunque mai più di tre bagliori forti o scosse, neppure a pezzetti o chiesti da molti', () => {
    const kinds = [glow({ size: 4 }), glow({ size: 1 }), glow({ size: 0.25 }), { ...glow(), flash: 'shake' as const }, glow({ size: 0.6 })];
    for (const only of [...kinds.map((k) => [k]), kinds]) {
      const lights = new StrongLights();
      const shown: Array<{ at: number; strength: number }> = [];
      for (let i = 0; i < 1200; i++) {
        const f = only[i % only.length]!;
        if (lights.take(f, i / 240)) shown.push({ at: i / 240, strength: strengthOf(f) });
      }
      expect(busiest(shown)).toBeLessThanOrEqual(L.strong.value + 1e-9);
      // They go on being shown, at that pace.
      expect(shown.length).toBeGreaterThan(10);
    }
    // What is no light is not held back by the lights.
    const lights = new StrongLights();
    for (let i = 0; i < 50; i++) lights.take(glow(), 0);
    expect(lights.take({ flash: 'spark', x: 0, y: 0, size: 1, seconds: 1 }, 0)).toBe(true);
  });

  it('V-077 il bagliore di un incantesimo è un lampo forte come gli altri: un conto solo coi moduli', async () => {
    const k = await open();
    const { x, y } = k.wandererCarpet();
    const shown = [0, 0.05, 0.1, 0.15, 0.2, 0.25].filter((t, i) => (i % 2 ? k.cueSeen(glow({ x, y }), t) !== undefined : k.strongLight(1, t)));
    expect(shown).toHaveLength(L.strong.value);
    expect(k.strongLight(1, 0.99)).toBe(false);
    expect(k.strongLight(1, 1.01)).toBe(true);
  }, 60_000);

  it('V-077 una luce accesa e spenta da un modulo sfuma: né il suo quanto, né il colore, né il posto scattano, qualunque cosa si chieda', () => {
    const DT = 1 / 60;
    const lamp = (over: Partial<Lamp> = {}): Lamp => ({ id: 1, x: 0, y: 0, reach: 8, color: [1, 1, 1], ...over });
    /** What three numbers of the light one sees do in a frame at most, and how much of it comes and goes over the last seconds. */
    const watch = (ask: (i: number) => Lamp[], n = 600) => {
      const lights = new SteadyLights(8);
      const sums: number[] = [];
      let was = 0, jump = 0;
      for (let i = 0; i < n; i++) {
        const each = lights.update(ask(i), DT).map((s) => (s ? s.level * (0.2126 * s.color[0] + 0.7152 * s.color[1] + 0.0722 * s.color[2]) : 0));
        const sum = each.reduce((a, b) => a + b, 0);
        jump = Math.max(jump, Math.abs(sum - was));
        was = sum;
        if (i >= n / 2) sums.push(sum);
      }
      return { jump, swing: Math.max(...sums) - Math.min(...sums), last: was };
    };
    // Left on it comes up whole, in its time.
    expect(watch(() => [lamp()])).toMatchObject({ last: 1, swing: 0 });
    // On and off, from three times a second up: never more than a sixth of it, less and less.
    let before = 1;
    for (const hz of [3, 5, 10, 30]) {
      const half = Math.round(60 / hz / 2);
      const r = watch((i) => (Math.floor(i / half) % 2 ? [] : [lamp()]));
      expect(r.jump, `${hz}`).toBeLessThanOrEqual(DT / EASE + 1e-9);
      expect(r.swing, `${hz}`).toBeLessThanOrEqual(1 / (2 * hz) / EASE + 1e-6);
      expect(r.swing).toBeLessThan(before);
      before = r.swing;
    }
    // The other ways to the same: another thing every time in the same place or in another, black and white, two that take turns, eight together.
    const most = 0.17;
    expect(watch((i) => (i % 2 ? [] : [lamp({ id: i })])).swing).toBeLessThan(most);
    expect(watch((i) => [lamp({ id: i, x: i * 5 })]).swing).toBeLessThan(most);
    expect(watch((i) => [lamp({ color: Math.floor(i / 10) % 2 ? [0, 0, 0] : [1, 1, 1] })]).swing).toBeLessThan(most);
    expect(watch((i) => [lamp(Math.floor(i / 10) % 2 ? { id: 2, x: 9 } : {})]).swing).toBeLessThan(2 * most);
    const eight = watch((i) => (Math.floor(i / 10) % 2 ? [] : Array.from({ length: 8 }, (_, j) => lamp({ id: j, x: j * 3 }))));
    expect(eight.swing / 8).toBeLessThan(most);
    // A lamp carried is followed, one that jumps goes out where it was; what is no number does not get in.
    const lights = new SteadyLights(2);
    for (let i = 0; i < 120; i++) lights.update([lamp({ x: i * DT * 12 })], DT);
    expect(lights.slots[0]).toMatchObject({ level: 1 });
    expect(lights.slots[0]!.x).toBeCloseTo(119 * DT * 12, 1);
    lights.update([lamp({ x: 500, reach: Infinity })], DT);
    expect(lights.slots[0]!.x).toBeLessThan(30);
    expect(lights.slots[1]).toMatchObject({ x: 500, reach: 4 });
    for (let i = 0; i < 61; i++) lights.update([lamp({ x: 500, reach: 1e9 })], DT);
    expect(lights.slots[0]).toBeUndefined();
    expect(lights.slots[1]!.reach).toBeLessThanOrEqual(40);
  });

  it('V-077 lo stesso tetto vale da soli e in uno specchio, qualunque cosa dica il server', async () => {
    const files = manyPlayers(world());
    const server = new SessionServer(await open(files));
    const { mirror } = await join(server, 'anna');
    for (const k of [await open(), mirror]) {
      const here = k.wandererCarpet();
      const shown: Array<{ at: number; strength: number }> = [];
      k.bus.on('world:cue', (c: WorldCue) => {
        if ('flash' in c && k.cueSeen(c, now)) shown.push({ at: now, strength: strengthOf(c) });
      });
      let now = 0;
      for (let i = 0; i < 300; i++) {
        now = i / 60;
        if (k === mirror) k.applyCues(Array.from({ length: 16 }, () => ({ ...glow({ size: 4 }), x: here.x, y: here.y })));
        else k.bus.emit('world:cue', { ...glow({ size: 4 }), x: here.x, y: here.y });
      }
      expect(busiest(shown)).toBe(L.strong.value);
    }
  }, 60_000);

  it('V-077 suona solo un effetto della libreria passato dal validatore: né un brano, né i suoni del gioco, né un programma forzato', async () => {
    const k = await open();
    const cues = heard(k);
    const { x, y } = k.wandererCarpet();
    const says = (name: unknown) => {
      k.tick(DT);
      return run(k, 'sound', name, x, y);
    };
    const NO = { ok: false, why: 'name' };
    for (const name of ['sound-music-night', 'music-night', 'sound-melodic-path', 'melodic-path', 'fault', 'rollback', 'threshold', 'sound-effect-threshold', '__proto__', 'constructor', '', '../forge-hammer', 'x'.repeat(5000), '<sound/>', 7, undefined, true, { a: 1 }])
      expect(says(name), String(name).slice(0, 40)).toEqual(NO);
    expect(cues).toEqual([]);
    expect(says('forge-hammer')).toEqual({ ok: true });
    // The master writes over it something the validator refuses, and keeps it all the same: it is their right, and it is no sound.
    const path = 'models/sound-effect-forge-hammer.xml';
    const good = k.files[path]!;
    expect(k.saveFile(path, '<sequence values="B" sound="x"/>', true)).toMatchObject({ committed: false, written: true });
    expect(says('forge-hammer')).toEqual(NO);
    expect(k.engineerContext().sounds).not.toContain('forge-hammer');
    expect(k.saveFile(path, good)).toMatchObject({ committed: true });
    expect(says('forge-hammer')).toEqual({ ok: true });
  }, 60_000);

  it('V-077 un modulo che chiede senza fine si ferma alla sua quota, ha un guasto solo, e non prende quella degli altri', async () => {
    const more = ['prova.b', 'prova.c', 'prova.d'];
    const k = await open(world({}, more));
    const cues = heard(k);
    const { x, y } = k.wandererCarpet();
    k.tick(DT);
    expect(run(k, 'flood', 'sound', 500, x, y)).toBe(L.asks.value);
    expect(run(k, 'flood', 'spark', 500, x, y)).toBe(L.asks.value);
    expect(run(k, 'sound', 'forge-hammer', x, y)).toEqual({ ok: false, why: 'often' });
    expect(k.faults.list().filter((f) => f.key === FAULT)).toHaveLength(1);
    // Another module in the same tick has its own.
    expect(by(k, 'prova.b', 'sound', 'forge-hammer', x, y)).toEqual({ ok: true });
    for (let i = 0; i < 90; i++) k.tick(DT);
    expect(k.faults.has(FAULT)).toBe(false);

    // A second of the world: what one module may have said, and what all of them may.
    const second = (of: string[]) => {
      for (let i = 0; i < 90; i++) k.tick(DT);
      cues.length = 0;
      const start = k.time;
      while (k.time - start < 0.95) {
        k.tick(DT);
        for (const m of of) by(k, m, 'flood', 'sound', 2, x, y);
      }
      return cues.length;
    };
    expect(second(['prova.b'])).toBe(L.module.value);
    expect(second(['prova.campana', ...more])).toBe(L.universe.value);
    expect(k.faults.has(FAULT)).toBe(false);
  }, 60_000);

  it('V-077 solo un modulo, e solo nel mondo: né una riga del tappeto né uno specchio', async () => {
    const k = await open();
    const cues = heard(k);
    const { x, y } = k.wandererCarpet();
    const self = k as unknown as { lineRunning: boolean };
    for (const line of [`world.sound("forge-hammer", ${x}, ${y})`, `world.flash("glow", ${x}, ${y})`]) {
      expect(k.sandbox.setLine('prova', line)).toBeNull();
      self.lineRunning = true;
      expect(k.sandbox.runLine('prova', true)).toContain('false');
      self.lineRunning = false;
    }
    const mirror = await open(world(), { mirror: true });
    const there = heard(mirror);
    mirror.runModule('prova.campana', 'sound', 'forge-hammer', x, y);
    mirror.runModule('prova.campana', 'flash', 'glow', x, y);
    // Nor does a world take cues from anybody.
    k.applyCues([glow({ x, y })]);
    expect([cues, there]).toEqual([[], []]);
  }, 60_000);

  it('V-077 con la corona non si sente e non si vede niente del mondo: lo dice il kernel', async () => {
    const k = await open();
    const R = k.config.circleRadius;
    const room = k.corona.building('persone')!.storeys[0]!;
    for (const at of [{ x: R, y: 0 }, { x: 0, y: -R - 4 }, { x: room.ox + 12.5, y: room.oy + 10.5 }]) {
      Object.assign(k.wandererPos(), at);
      expect(k.coronaRevealed()).toBe(true);
      const { x, y } = k.wandererCarpet();
      expect(k.cueSeen({ sound: 'sound-effect-forge-hammer', seed: 1, x, y }, 0)).toBeUndefined();
      expect(k.cueSeen(glow({ x, y }), 0)).toBeUndefined();
    }
    Object.assign(k.wandererPos(), { x: 0, y: 0 });
    const { x, y } = k.wandererCarpet();
    expect(k.cueSeen(glow({ x, y }), 0)).toBeDefined();
    for (const far of [L.reach.value + 1, Infinity, NaN]) expect(k.cueSeen({ sound: 'a', seed: 1, x: x + far, y }, 0), String(far)).toBeUndefined();
  }, 60_000);

  it('V-077 a un client: quale, dove e nient’altro, al più sedici per aggiornamento; mai chi lo ha chiesto né ciò che è lontano', async () => {
    const more = ['prova.b', 'prova.c', 'prova.d'];
    const k = await open(manyPlayers(world({}, more)));
    const server = new SessionServer(k);
    const { said } = await join(server, 'anna');
    const at = k.wandererAt('anna')!;
    for (let i = 0; i < 120; i++) {
      for (const m of ['prova.campana', ...more]) {
        by(k, m, 'flood', 'sound', 4, at.x, at.y);
        by(k, m, 'flood', 'spark', 4, at.x + 1, at.y);
        by(k, m, 'flood', 'dust', 1, at.x + L.reach.value + 2, at.y);
      }
      server.tick(DT);
    }
    const updates = said.flatMap((m) => (m.t === 'update' && m.cues ? [m.cues] : []));
    expect(updates.length).toBeGreaterThan(1);
    for (const list of updates) {
      expect(list.length).toBeLessThanOrEqual(L.update.value);
      for (const c of list) for (const f of Object.keys(c)) expect(['sound', 'seed', 'flash', 'x', 'y', 'z', 'color', 'size', 'seconds']).toContain(f);
    }
    // Two seconds of the world, sounds and effects.
    expect(updates.flat().length).toBeLessThanOrEqual(3 * 2 * L.universe.value);
    const text = JSON.stringify(updates);
    for (const never of ['prova.', 'dust', 'anna']) expect(text, never).not.toContain(never);
  }, 60_000);

  it('V-077 un client non si fida di ciò che arriva, e un modulo non rompe niente con ciò che non è un punto', async () => {
    const sound = { sound: 'sound-effect-item', seed: 1, x: 1, y: 2 };
    expect(readCues([sound])).toEqual([sound]);
    for (const bad of [null, 7, 'x', {}, [null], [7], [[]], [{}], [{ ...sound, seed: 5 }], [{ ...sound, seed: 0 }], [{ ...sound, seed: 1.5 }], [{ ...sound, seed: '1' }], [{ ...sound, x: 'a' }], [{ ...sound, x: 1e300 }], [{ ...sound, sound: 'x'.repeat(500) }], [{ ...sound, sound: '' }], [{ flash: 'fireworks', x: 0, y: 0 }], [{ flash: '__proto__', x: 0, y: 0 }], [{ flash: 'glow', x: null, y: 0 }], [{ flash: 'glow', x: 0, y: 0, color: 'url(x)' }], [{ flash: 'glow', x: 0, y: 0, size: 'big' }]])
      expect(readCues(bad), JSON.stringify(bad)?.slice(0, 60)).toEqual([]);
    expect(readCues(Array.from({ length: 900 }, () => sound))).toHaveLength(L.update.value);
    expect(readCues([{ flash: 'glow', x: 0, y: 0, size: 1e9, seconds: 1e9, html: '<img>' }])).toEqual([{ flash: 'glow', x: 0, y: 0, color: LUA_FLASHES.glow.color, size: 4, seconds: 3 }]);
    expect(readCues([{ flash: 'glow', x: 0, y: 0, size: -5, seconds: 0 }])[0]).toMatchObject({ size: 0.25, seconds: 0.2 });
    for (const v of [NaN, Infinity, '1', {}, true]) for (const at of [3, 4, 5, 6]) expect(flashOf(...(['glow', 0, 0, ...[3, 4, 5, 6].map((i) => (i === at ? v : undefined))] as Parameters<typeof flashOf>)), `${String(v)} ${at}`).toEqual({ why: 'value' });

    const k = await open();
    for (const v of ['nan', '1e999', '-1e999', '1e300']) {
      k.tick(DT);
      expect(run(k, 'odd', v), v).toEqual({ ok: false, why: 'where' });
    }
    k.tick(DT);
    expect(run(k, 'flash', 'glow', 0, 0, 'big')).toEqual({ ok: false, why: 'value' });
    expect(run(k, 'flash', undefined, 0, 0)).toEqual({ ok: false, why: 'name' });
    expect(k.faults.list().filter((f) => f.key.startsWith('module:prova.'))).toEqual([]);
  }, 60_000);
});
