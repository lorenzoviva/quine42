// V-081 (T832, ADR-0450): the postures and the seats. A seat holds a body where the kernel puts it, two tiles from where it stood: asked by the world's code for another
// wanderer it would seize them (ADR-0232), taken through a window or over a hedge it would carry them where nobody walks (rule 10), and what is around a seat is walked, which
// costs milliseconds (rule 8e). So: the component is the kernel's alone; a wanderer sits only by their own doing and gets up whenever they want; one sits only where one walks,
// and gets up where one could have walked; one body a seat, whoever asks at once; the looks around are counted; the wire is read without trusting it.

import { describe, expect, it } from 'vitest';
import { readCarrierView, SEAT_REACH } from '../../src/kernel/carrier';
import { LUA_LIMITS } from '../../src/kernel/contract';
import { POSTURE_SAYS, sanePosture } from '../../src/kernel/posture';
import { SessionServer } from '../../src/session/server';
import type { FileMap } from '../../src/kernel/types';
import { boot, clearField, field } from '../carriers';
import { ask, DT, run, thin } from '../fleet';
import { moduleOf, withSeats } from '../posti';

const CHAIR = moduleOf('obj-sedia-da-cucina-di-formi'), HEDGE = moduleOf('obj-panca-da-focolare-di-cas'), STAGE = 'prova.regista';

/** The code of a thing that tries what the world's code may not do with the postures. */
const STAGE_LUA = [
  'local M = {}',
  'function M.on_act(id, user, action)',
  '  local chair = world.nearest(ecs.get(id, "pos").x, ecs.get(id, "pos").y, 8, "sedia")',
  '  if action == "scrive" then',
  '    local wrote = ecs.set(user, "posture", { kind = "lie", up = 9 })',
  '    local e = ecs.spawn({ pos = { x = 0, y = 0 }, posture = { kind = "sit", up = 2 } })',
  '    world.posture(user, "sit")',
  '    local copy = ecs.get(user, "posture")',
  '    copy.up = 40',
  '    return tostring(wrote) .. "|" .. tostring(ecs.get(e, "posture") == nil) .. "|" .. tostring(ecs.get(user, "posture").up)',
  '  end',
  '  if action == "altrui" then',
  '    for _, w in ipairs(world.wanderers()) do',
  '      if w.id ~= user then',
  '        local a, why = world.posture(w.id, "sit", { on = chair })',
  '        local b, lying = world.posture(w.id, "lie")',
  '        return tostring(a) .. ":" .. tostring(why) .. "|" .. tostring(b) .. ":" .. tostring(lying)',
  '      end',
  '    end',
  '  end',
  '  if action == "raffica" then',
  '    local last',
  '    for i = 1, 40 do local _, why = world.posture(user, i % 2 == 0 and "stand" or "sit"); last = why end',
  '    return tostring(last)',
  '  end',
  'end',
  'return M',
  '',
].join('\n');

const files = (game?: Record<string, unknown>): FileMap => ({
  ...withSeats(game, { 'obj-sedia-da-cucina-di-formi': { tags: ['sedia'] } }),
  [`modules/${STAGE}/manifest.json`]: JSON.stringify({ id: STAGE, name: 'Regista', kind: 'entity', description: 'Un regista.', appearance: { glyph: 'R', color: '#99aabb' }, physics: { solid: false, radius: 0.3 }, logic: 'logic.lua', actions: ['scrive', 'altrui', 'raffica'].map((id) => ({ id, label: id })) }),
  [`modules/${STAGE}/logic.lua`]: STAGE_LUA,
});

/** The field alone, with a chair ready where asked. */
async function room() {
  const f = await field(files());
  const { k } = f;
  const put = async (module: string, x: number, y: number, yaw = 0) => {
    const id = f.spawn(module, x, y), fc = k.ecs.get(id, 'form');
    fc.yaw = yaw;
    await k.forms.wait(fc.model, fc.seed, fc.tint);
    k.tick(DT);
    k.tick(DT);
    return id;
  };
  return { ...f, put };
}

describe('V-081 · le pose e i posti: il codice del mondo, i viandanti, i muri', () => {
  it('V-081 Lua non scrive né crea la posa, e ciò che ne legge è una copia', async () => {
    const { k, x0, y0, stand, spawn, said } = await room();
    const stage = spawn(STAGE, x0 + 3.5, y0 + 4.5);
    stand(x0 + 2.9, y0 + 4.5);
    await k.perform(stage, 'act:scrive');
    expect(said.at(-1)).toBe('false|true|0');
    expect(k.postureOf(k.wandererEntity)).toMatchObject({ kind: 'sit', up: 0 });
  }, 60_000);

  it('V-081 non ci si siede attraverso una siepe, una finestra, un muro: dove non si arriva a piedi non si arriva sedendosi, e rialzandosi non si passa di là', async () => {
    const { k, x0, y0, wall, stand, put, said } = await room();
    // A row of low benches from wall to wall: one sees over it, one does not walk through it.
    for (let r = 0; r < 10; r++) for (const c of [0, 13]) k.setTile(x0 + c, y0 + r, wall);
    for (let c = 1; c < 13; c++) await put(HEDGE, x0 + c + 0.5, y0 + 4.5);
    const chair = await put(CHAIR, x0 + 6.5, y0 + 3.45, Math.PI);
    stand(x0 + 6.5, y0 + 5.3);
    const me = k.wandererCarpet();
    expect(Math.hypot(me.x - k.seatsAt(chair)[0].x, me.y - k.seatsAt(chair)[0].y)).toBeLessThan(2.2);
    await k.perform(chair, 'sit');
    expect(said.at(-1)).toBe(POSTURE_SAYS.blocked);
    expect(k.postureOf(k.wandererEntity).kind).toBe('stand');
    // On a bench of the hedge itself, from this side: and up again on this side, however one is turned on it.
    for (let i = 0; i < 6; i++) {
      const bench = k.ecs.query('module').filter((e) => k.ecs.get(e, 'module').id === HEDGE)[3 + i];
      const p = k.ecs.get(bench, 'pos');
      k.ecs.get(bench, 'form').yaw = i % 2 ? Math.PI : 0;
      stand(p.x, y0 + 5.5);
      k.tick(DT);
      const why = k.takeSeat(k.wandererEntity, bench, { postures: ['sit'] });
      if (why) continue;
      k.tick(DT);
      expect(k.standUp(k.wandererEntity)).toBe(true);
      k.tick(DT);
      expect(k.wandererCarpet().y).toBeGreaterThan(y0 + 4.9);
    }
  }, 120_000);

  it('V-081 a raffica: oltre il tetto Lua ha un rifiuto e il suo guasto; ciò che sta attorno a un posto si cammina poche volte al secondo', async () => {
    const { k, x0, y0, stand, spawn, put, said } = await room();
    const stage = spawn(STAGE, x0 + 3.5, y0 + 4.5);
    stand(x0 + 2.9, y0 + 4.5);
    await k.perform(stage, 'act:raffica');
    expect(said.at(-1)).toBe('often');
    expect(LUA_LIMITS.posture.calls.value).toBeLessThan(40);
    expect(k.faults.list().some((f) => f.key === `module:${STAGE}:posture`)).toBe(true);
    // A chair one has to go round something to: asked at every tick, it is looked at a few times a second.
    const chair = await put(CHAIR, x0 + 9.5, y0 + 4.5, Math.PI);
    await put(HEDGE, x0 + 9.5, y0 + 5.6);
    stand(x0 + 9.5, y0 + 6.5);
    let looks = 0;
    const inner = k as unknown as { mayLookAround(id: number): boolean };
    const may = inner.mayLookAround.bind(k);
    inner.mayLookAround = (id) => (may(id) ? (looks++, true) : false);
    for (let i = 0; i < 60; i++) {
      k.takeSeat(k.wandererEntity, chair, { postures: ['sit'] });
      k.standUp(k.wandererEntity);
      stand(x0 + 9.5, y0 + 6.5);
    }
    expect(looks).toBeGreaterThan(0);
    expect(looks).toBeLessThanOrEqual(12);
  }, 120_000);

  it('V-081 in molti: il codice del mondo non siede chi non agisce; un posto chiesto in due è di uno; e ci si alza quando si vuole, anche senza spazio', async () => {
    const k = await boot(files({ mode: 'multiplayer', death: 3 }));
    k.carpet()!.active = false;
    const server = new SessionServer(k);
    const anna = await thin(server, 'anna', 'Anna'), bruno = await thin(server, 'bruno', 'Bruno'), all = [anna, bruno];
    const { x0, y0, wall } = clearField(k);
    const place = (id: string, x: number, y: number) => {
      k.as(id, () => {
        const p = k.wandererPos();
        delete p.z;
        Object.assign(k.carpet()!, { ox: x - p.x, oy: y - p.y });
      });
      k.bus.emit('wanderer:pushed', { id });
      run(server, all, 6);
    };
    place('anna', x0 + 5, y0 + 5.7);
    place('bruno', x0 + 6, y0 + 5.7);
    const chair = k.spawnModuleEntity(k.modules.get(CHAIR)!, x0 + 5.5, y0 + 4.5), fc = k.ecs.get(chair, 'form');
    fc.yaw = 0;
    await k.forms.wait(fc.model, fc.seed, fc.tint);
    const stage = k.spawnModuleEntity(k.modules.get(STAGE)!, x0 + 6.5, y0 + 5.5);
    run(server, all, 20);
    const isIn = (c: typeof anna, module: string) => c.k.ecs.query('module').find((e) => c.k.ecs.get(e, 'module').id === module)!;
    const body = (id: string) => k.wandererAt(id)!.entity;
    const said: string[] = [];
    bruno.k.bus.on('ui:dialog', (m: { text: string }) => said.push(m.text));
    await ask(server, all, bruno.k.perform(isIn(bruno, STAGE), 'act:altrui'));
    void stage;
    expect(said.at(-1)).toBe('false:busy|false:busy');
    expect(k.postureOf(body('anna')).kind).toBe('stand');
    // Out of anybody's action (a system, the tick): nobody's body.
    expect(k.takeSeat(body('anna'), chair)).toBe('busy');
    expect(k.restHere(body('bruno'), 'lie')).toBe('busy');
    // The two at once: one has it.
    const [f, g] = await Promise.all([ask(server, all, anna.k.perform(isIn(anna, CHAIR), 'sit')), ask(server, all, bruno.k.perform(isIn(bruno, CHAIR), 'sit'))]);
    void f, void g;
    run(server, all, 6);
    const seated = ['anna', 'bruno'].filter((id) => k.postureOf(body(id)).kind === 'sit');
    expect(seated).toHaveLength(1);
    // Walls all round the chair while they sit: they get up all the same, where a body stands or where they were.
    for (let c = 3; c <= 8; c++) for (let r = 2; r <= 7; r++) if (c !== 5 || r !== 4) k.setTile(x0 + c, y0 + r, wall);
    run(server, all, 4);
    const who = seated[0] === 'anna' ? anna : bruno;
    await ask(server, all, who.k.perform(isIn(who, CHAIR), 'release'));
    run(server, all, 6);
    expect(k.postureOf(body(seated[0])).kind).toBe('stand');
    expect(k.carrierOf(body(seated[0]))).toBeUndefined();
  }, 120_000);

  it('V-081 ciò che il filo dice di un posto e di una posa si legge guardando il tipo; un posto senza una cosa vera non tiene nessuno', async () => {
    expect(readCarrierView({ by: 5, lx: 1e9, ly: 0, lz: -1e9, yaw: 'a', seat: true })).toEqual({ by: 5, lx: SEAT_REACH, ly: 0, lz: -8, yaw: 0, seat: true });
    expect(readCarrierView({ by: 5, lx: 9, ly: 0, lz: -3, yaw: 0, seat: 'yes' })).toEqual({ by: 5, lx: 4, ly: 0, lz: 0, yaw: 0 });
    expect(sanePosture({ kind: 'constructor', up: 1 })).toBeUndefined();
    expect(sanePosture(JSON.parse('{"kind":"sit","up":1e400,"__proto__":{"long":3}}'))).toEqual({ kind: 'sit', up: 0 });
    // A thing broken by the world's code (rule 7): who sat on it is on their feet, with a number for where they are.
    const { k, x0, y0, stand, put } = await room();
    const chair = await put(CHAIR, x0 + 5.5, y0 + 4.5);
    stand(x0 + 5.5, y0 + 5.7);
    expect(k.takeSeat(k.wandererEntity, chair)).toBeUndefined();
    k.ecs.get(chair, 'pos').x = NaN;
    k.tick(DT);
    k.tick(DT);
    expect(k.postureOf(k.wandererEntity).kind).toBe('stand');
    const c = k.wandererCarpet();
    expect(Number.isFinite(c.x) && Number.isFinite(c.y)).toBe(true);
  }, 120_000);
});
