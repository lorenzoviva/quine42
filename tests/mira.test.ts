// The keys and the aim (T783, ADR-0433): `input.held` of the use and of the other use, `input.pressed`, `input.aim`, the field `aim`; alone, and in a
// game of many with what each client says of them. What a client may not make of them is in `sicurezza/mira.test.ts` (V-074).

import { describe, expect, it } from 'vitest';
import { aimPoint, readAim, readsAim } from '../src/kernel/aim';
import { MockAiModels } from '../src/kernel/ai/mock';
import { INPUT_ACTIONS, LUA_LIMITS } from '../src/kernel/contract';
import { Input } from '../src/kernel/input';
import { EMPTY_HANDED } from '../src/kernel/inventory';
import { Kernel } from '../src/kernel/kernel';
import { memoryStore } from '../src/kernel/repo';
import { playerFiles } from '../src/session/files';
import { SessionServer } from '../src/session/server';
import { DT } from './eventi';
import { armed, BLIND, bootArmed, browser, frames, keysOf, RIFLE, seenOf, shotOf, wield } from './mira';

/** A page that only hears keys. */
function keyboard() {
  const on: Record<string, Array<(e: unknown) => void>> = {};
  const input = new Input();
  input.attach({ addEventListener: (t: string, f: (e: unknown) => void) => (on[t] ??= []).push(f) } as unknown as Window);
  const fire = (t: string, code: string, more = {}) => on[t]?.forEach((f) => f({ code, repeat: false, shiftKey: false, preventDefault: () => undefined, ...more }));
  return { input, down: (code: string, more = {}) => fire('keydown', code, more), up: (code: string) => fire('keyup', code), blur: () => fire('blur', '') };
}

describe('the keyboard', () => {
  it('F and B are held, and F is still the press of the game it was; a press shorter than a frame is there', () => {
    const { input, down, up, blur } = keyboard();
    down('KeyF');
    expect(input.isHeld('use')).toBe(true);
    down('KeyF', { repeat: true });
    up('KeyF');
    down('KeyB');
    up('KeyB');
    expect(input.isHeld('use') || input.isHeld('alt')).toBe(false);
    // Held down it repeats: one press, one action.
    expect(input.drain()).toEqual(['action']);
    expect(input.takePresses()).toEqual(['use', 'alt']);
    expect(input.takePresses()).toEqual([]);
    down('KeyB');
    blur();
    expect(input.isHeld('alt')).toBe(false);
  });

  it('a way is pressed in the world’s terms, on its own, whatever else is held and however the camera is turned', () => {
    const { input, down } = keyboard();
    down('KeyW');
    down('KeyD');
    expect(input.takePresses()).toEqual(['up', 'right']);
    input.releaseAll();
    input.setTurn(1);
    down('KeyW');
    const [way] = input.takePresses();
    expect(input.isHeld(way)).toBe(true);
    expect(way).not.toBe('up');
    // Between two quarters a key goes two ways of the world, held and pressed alike.
    input.releaseAll();
    input.setAngle(Math.PI / 4);
    down('KeyS');
    expect(input.takePresses().sort()).toEqual(INPUT_ACTIONS.filter((a) => input.isHeld(a)).sort());
  });

  it('with a window open nothing is pressed; no more wait than the Contract keeps', () => {
    const { input, down, up } = keyboard();
    input.enabled = false;
    down('KeyF');
    expect(input.takePresses()).toEqual([]);
    input.enabled = true;
    for (let i = 0; i < 20; i++) down('KeyF'), up('KeyF');
    expect(input.takePresses()).toHaveLength(LUA_LIMITS.input.presses.value);
  });
});

describe('an aim', () => {
  it('is two numbers in quarters of a tile, within the reach, and nothing else', () => {
    expect(readAim([1.1, -2.6])).toEqual([1, -2.5]);
    expect(readAim([-0.1, 0.1])).toEqual([0, 0]);
    const reach = LUA_LIMITS.input.reach.value;
    for (const far of [[100, 0], [30, -40], [1e300, 1e300], [Number.MAX_VALUE, 1], [-12.2, 0.3], [9, 9]]) {
      const [x, y] = readAim(far)!;
      expect(Math.hypot(x, y), String(far)).toBeLessThanOrEqual(reach);
      expect(Math.hypot(x, y), String(far)).toBeGreaterThan(reach - 0.5);
      expect(Math.sign(x) * Math.sign(far[0])).toBeGreaterThanOrEqual(0);
      expect(Number.isInteger(x * 4) && Number.isInteger(y * 4)).toBe(true);
    }
    for (const no of [undefined, null, 'x', {}, [], [1], [1, 2, 3], [NaN, 1], [1, Infinity], ['1', 2], [null, 0]]) expect(readAim(no)).toBeUndefined();
  });

  it('is a point and the way to it; without one, some tiles where one faces', () => {
    const at = { x: 10, y: 5 };
    expect(aimPoint(at, 'up', [3, 4])).toEqual({ x: 13, y: 9, dx: 0.6, dy: 0.8 });
    expect(aimPoint(at, 'left')).toEqual({ x: 7, y: 5, dx: -1, dy: 0 });
    // The cursor on the body: that point, and the way one faces.
    expect(aimPoint(at, 'left', [0, 0])).toEqual({ x: 10, y: 5, dx: -1, dy: 0 });
    for (const odd of ['', 'constructor', '__proto__']) expect(aimPoint(at, odd)).toEqual({ x: 10, y: 8, dx: 0, dy: 1 });
  });

  it('a code that reads it is known by its words', () => {
    expect(readsAim('local a = input.aim(user)')).toBe(true);
    expect(readsAim('local a = input . aim ( user )')).toBe(true);
    expect(readsAim('local aim = my_input.aiming(user)')).toBe(false);
  });
});

describe('alone', () => {
  it('a press is one tick, held is as long as it is; two presses are two', async () => {
    const k = await bootArmed();
    k.tick(DT);
    k.input.setHeld('use', true);
    for (let i = 0; i < 10; i++) k.tick(DT);
    expect(seenOf(k, 'me')).toMatchObject({ use: 1, held: 'use;' });
    k.input.setHeld('use', false);
    k.tick(DT);
    expect(seenOf(k, 'me')).toMatchObject({ use: 1, held: '' });
    // Two within a frame, and a third: each has its tick.
    for (let i = 0; i < 3; i++) k.input.setHeld('alt', true), k.input.setHeld('alt', false);
    k.tick(DT);
    expect(seenOf(k, 'me').alt).toBe(1);
    for (let i = 0; i < 5; i++) k.tick(DT);
    expect(seenOf(k, 'me').alt).toBe(3);
  });

  it('F with a tool that aims reads where the cursor is; one that does not say it, and one without a cursor, where one faces', async () => {
    const k = await bootArmed();
    k.tick(DT);
    k.wandererComp().facing = 'left';
    let cursor: { x: number; y: number } | undefined = { x: 5, y: -5 };
    k.pointer = () => cursor && { x: k.wandererPos().x + cursor.x, y: k.wandererPos().y + cursor.y };
    wield(k, 'me', RIFLE);
    k.action();
    const at = k.wandererCarpet();
    expect(shotOf(k, 'me')).toMatchObject({ n: 1, x: at.x + 5, y: at.y - 5 });
    expect(shotOf(k, 'me')!.dx).toBeCloseTo(Math.SQRT1_2, 9);
    expect(shotOf(k, 'me')!.dy).toBeCloseTo(-Math.SQRT1_2, 9);
    // Far away it is cut to the reach, on the same line.
    cursor = { x: 300, y: 0 };
    k.action();
    expect(shotOf(k, 'me')).toMatchObject({ x: at.x + LUA_LIMITS.input.reach.value, dx: 1, dy: 0 });
    cursor = undefined;
    k.action();
    expect(shotOf(k, 'me')).toMatchObject({ x: at.x - LUA_LIMITS.input.ahead.value, y: at.y, dx: -1, dy: 0 });
    cursor = { x: 5, y: -5 };
    wield(k, 'me', BLIND);
    expect(k.aiming()).toBe(false);
    k.action();
    expect(shotOf(k, 'me')).toMatchObject({ n: 4, dx: -1, dy: 0 });
    // Nothing in front is `nil`: the scissors of the seed cut the air, without a fault.
    for (const id of k.ecs.query('module', 'pos')) if (!k.ecs.has(id, 'player') && !k.ecs.has(id, 'carpet')) k.ecs.destroy(id);
    const said: string[] = [];
    k.bus.on('ui:message', (m: { text: string }) => said.push(m.text));
    wield(k, 'me', 'item.scissors');
    k.action();
    expect(said.at(-1)).toBe("Tagli l'aria.");
    expect(k.faults.list().filter((f) => f.key.startsWith('module:'))).toEqual([]);
  });

  it('a panel of a module that aims, and the helm of a vehicle that does, are as a tool in hand', async () => {
    const turret = (kind: string, more: object) => JSON.stringify({ id: `t.${kind}`, name: 'Torretta', kind, aim: true, ...more });
    const files = {
      ...armed(),
      'modules/t.system/manifest.json': turret('system', { logic: 'logic.lua', order: 60, ui: { id: 'torretta', title: 'Torretta', elements: [{ type: 'button', id: 'fire', label: 'Fuoco' }] } }),
      'modules/t.system/logic.lua': 'return { on_ui = function() end }',
      'modules/t.entity/manifest.json': turret('entity', { appearance: { glyph: 't', color: '#888888' }, physics: { solid: false, radius: 0.4 }, vehicle: { medium: 'land', speed: 3 } }),
    };
    const k = await Kernel.boot({ files, store: memoryStore(), ai: new MockAiModels() });
    k.tick(DT);
    k.pointer = () => ({ x: k.wandererPos().x + 4, y: k.wandererPos().y });
    expect(k.pointed()).toBeUndefined();
    expect(k.openPanel('torretta')).toBe(true);
    expect(k.pointed()).toEqual([4, 0]);
    k.closePanel();
    expect(k.pointed()).toBeUndefined();
    const at = k.wandererCarpet();
    const cart = k.spawnModuleEntity(k.modules.get('t.entity')!, at.x, at.y);
    k.tick(DT);
    k.ecs.get(cart, 'vehicle').helm = k.wanderer().id;
    expect(k.atHelm()).toBe(cart);
    expect(k.pointed()).toEqual([4, 0]);
  });

  it('the field is true or false, the kernel writes it when the code reads the aim, and who writes such a code without it hears why', async () => {
    const k = await bootArmed();
    const manifest = JSON.parse(k.files[`modules/${BLIND}/manifest.json`]), code = k.files[`modules/${BLIND}/logic.lua`];
    const errors = (m: object) => k.validator.validateForged({ ...manifest, id: 'item.new', ...m }, code, new Set());
    expect(errors({}).join()).toContain('"aim": true');
    expect(errors({ aim: true })).toEqual([]);
    expect(errors({ aim: 'yes' }).join()).toContain('aim deve essere true o false');
    // A client has the field, not the code.
    const shown = playerFiles(k.files);
    expect(JSON.parse(shown[`modules/${RIFLE}/manifest.json`])).toMatchObject({ aim: true });
    expect(shown[`modules/${RIFLE}/logic.lua`]).toBeUndefined();
  });

  it('the Forge writes the field of a tool whose code reads the aim', async () => {
    class Gunsmith extends MockAiModels {
      async text(call: Parameters<MockAiModels['text']>[0]): Promise<string> {
        if (call.task !== 'forge.code') return super.text(call);
        return JSON.stringify({ logic: 'local M = {}\nfunction M.on_action(user, target, item)\n  local a = input.aim(user)\n  local p = world.player_pos()\n  local hit = world.cast(p.x, p.y, a.dx, a.dy, 12, { tag = "animale" })\n  return hit.id and "Colpito." or "A vuoto."\nend\nreturn M', note: '' });
      }
    }
    const ai = new Gunsmith();
    ai.corruptRate = 0;
    const k = await Kernel.boot({ files: armed(), store: memoryStore(), ai });
    const made = await k.forgeModule('un arco lungo', 'agente', 'item');
    expect(made.ok, made.summary).toBe(true);
    const id = Object.keys(k.files).find((f) => f.endsWith('/logic.lua') && k.files[f].includes('input.aim') && !f.includes(RIFLE) && !f.includes(BLIND) && !f.includes('sys.notes'))!;
    expect(JSON.parse(k.files[id.replace('logic.lua', 'manifest.json')])).toMatchObject({ aim: true });
  }, 60_000);
});

describe('in a game of many', () => {
  it('a press shorter than a frame reaches the server, once; what is held as long as it is', async () => {
    const k = await bootArmed(true);
    const server = new SessionServer(k);
    const anna = await browser(server, 'anna'), bruno = await browser(server, 'bruno');
    frames(server, [anna, bruno], 6);
    // Down and up between two frames: a client that said only what is held would say nothing.
    anna.thin.k.input.setHeld('use', true);
    anna.thin.k.input.setHeld('use', false);
    frames(server, [anna, bruno], 6);
    expect(seenOf(k, 'anna')).toMatchObject({ use: 1, held: '' });
    expect(keysOf(anna)).toEqual([{ t: 'keys', held: [], pressed: ['use'] }]);
    anna.thin.k.input.setHeld('alt', true);
    frames(server, [anna, bruno], 6);
    expect(seenOf(k, 'anna')).toMatchObject({ use: 1, alt: 1, held: 'alt;' });
    anna.thin.k.input.setHeld('alt', false);
    frames(server, [anna, bruno], 6);
    expect(seenOf(k, 'anna')).toMatchObject({ alt: 1, held: '' });
    expect(keysOf(anna)).toHaveLength(3);
    // Nothing of it is Bruno's, and he has said nothing.
    expect(seenOf(k, 'bruno')).toMatchObject({ use: 0, alt: 0, held: '' });
    expect(keysOf(bruno)).toEqual([]);
  });

  it('F with nothing in front reaches the tool on the server, which finds where they point at that moment', async () => {
    const k = await bootArmed(true);
    const server = new SessionServer(k);
    const anna = await browser(server, 'anna');
    frames(server, [anna], 6);
    // Nothing at all around: what is in front is nothing here and there.
    for (const id of k.ecs.query('module', 'pos')) if (!k.ecs.has(id, 'player') && !k.ecs.has(id, 'carpet')) k.ecs.destroy(id);
    frames(server, [anna], 12);
    const said: string[] = [];
    anna.thin.k.bus.on('ui:message', (m: { text: string }) => said.push(m.text));
    // Empty-handed one is told here, and nothing goes.
    anna.thin.k.action();
    expect(said).toEqual([EMPTY_HANDED]);
    expect(anna.sent.some((m) => m.t === 'action')).toBe(false);
    wield(k, 'anna', RIFLE);
    frames(server, [anna], 12);
    expect(anna.thin.k.aiming()).toBe(true);
    anna.cursor = { x: 6, y: 2 };
    anna.thin.k.action();
    frames(server, [anna], 2);
    await Promise.resolve();
    expect(anna.sent.filter((m) => m.t === 'action')).toEqual([expect.objectContaining({ t: 'action', action: 'strumento' })]);
    expect(anna.sent.find((m) => m.t === 'action')).not.toHaveProperty('entity');
    const at = k.wandererAt('anna')!;
    expect(shotOf(k, 'anna')).toMatchObject({ n: 1, x: at.x + 6, y: at.y + 2, at: -1 });
    await new Promise((r) => setTimeout(r, 5));
    expect(said).toContain('Bang!');
  });

  it('the aim goes only while a tool that aims is in hand, when it changes, ten times a second at most and once more with a press', async () => {
    const k = await bootArmed(true);
    const server = new SessionServer(k);
    const anna = await browser(server, 'anna');
    frames(server, [anna], 6);
    const aims = () => keysOf(anna).filter((m) => m.aim !== undefined);
    // A cursor that never stops, with nothing that asks where it is: not a word.
    let t = 0;
    const moves = () => (anna.cursor = { x: 6 * Math.cos((t += 0.2)), y: 6 * Math.sin(t) });
    frames(server, [anna], 60, moves);
    expect(aims()).toEqual([]);
    wield(k, 'anna', BLIND);
    frames(server, [anna], 60, moves);
    expect(aims()).toEqual([]);
    wield(k, 'anna', RIFLE);
    frames(server, [anna], 12);
    const from = aims().length;
    frames(server, [anna], 60, moves);
    const said = aims().length - from;
    expect(said).toBeGreaterThanOrEqual(8);
    expect(said).toBeLessThanOrEqual(LUA_LIMITS.input.aims.value + 1);
    // Still: once, however long; the way the server has it is the cursor's.
    anna.cursor = { x: -3, y: 4 };
    frames(server, [anna], 12);
    const still = aims().length;
    frames(server, [anna], 120);
    expect(aims()).toHaveLength(still);
    expect(aims().at(-1)!.aim).toEqual([-3, 4]);
    expect(seenOf(k, 'anna')).toMatchObject({ dx: -0.6, dy: 0.8 });
    // A press says it at once, whatever was said a moment ago: the shot goes where one points.
    anna.cursor = { x: 4, y: 3 };
    frames(server, [anna], 7);
    anna.cursor = { x: 3, y: -4 };
    anna.thin.k.input.setHeld('use', true);
    frames(server, [anna], 1);
    expect(keysOf(anna).at(-1)).toMatchObject({ pressed: ['use'], aim: [3, -4] });
    anna.thin.k.input.setHeld('use', false);
    // Out of the scene, and then put away: nowhere, once.
    anna.cursor = undefined;
    frames(server, [anna], 12);
    expect(keysOf(anna).at(-1)!.aim).toBeNull();
    const facing = k.wandererAt('anna')!.facing;
    expect(seenOf(k, 'anna')).toMatchObject(facing === 'left' ? { dx: -1, dy: 0 } : facing === 'right' ? { dx: 1, dy: 0 } : facing === 'up' ? { dx: 0, dy: -1 } : { dx: 0, dy: 1 });
    const last = aims().length;
    frames(server, [anna], 60);
    expect(aims()).toHaveLength(last);
  });

  it('who walks with a still hand says nothing new: the aim is from the body', async () => {
    const k = await bootArmed(true);
    const server = new SessionServer(k);
    const anna = await browser(server, 'anna');
    frames(server, [anna], 6);
    wield(k, 'anna', RIFLE);
    anna.cursor = { x: 5, y: 0 };
    frames(server, [anna], 12);
    const before = keysOf(anna).filter((m) => m.aim !== undefined).length;
    const from = k.wandererAt('anna')!;
    anna.thin.k.input.setHeld('down', true);
    frames(server, [anna], 60);
    anna.thin.k.input.setHeld('down', false);
    frames(server, [anna], 12);
    const to = k.wandererAt('anna')!;
    expect(keysOf(anna).filter((m) => m.aim !== undefined)).toHaveLength(before);
    if (Math.hypot(to.x - from.x, to.y - from.y) > 1) expect(seenOf(k, 'anna').x).toBeCloseTo(to.x + 5, 6);
  });
});
