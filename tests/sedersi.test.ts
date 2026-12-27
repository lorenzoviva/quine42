// Sitting, lying, getting up (T832, ADR-0451). In the fifth run of the beta the author asked to sit in a carriage of the train of `orichalcum` and stood on its roof; at
// a wheel one stood through the roof of the car; who slept lay beside their bed. Here the kernel on the furniture and the vehicles of those worlds: the menu, one body a
// seat, the wall between, getting up where a body stands, a carriage in motion, the ground, the words of the actions there were.

import { describe, expect, it } from 'vitest';
import { MockAiModels } from '../src/kernel/ai/mock';
import { Kernel } from '../src/kernel/kernel';
import { POSTURE_SAYS } from '../src/kernel/posture';
import { memoryStore } from '../src/kernel/repo';
import { field } from './carriers';
import { DT } from './fleet';
import { moduleOf, withSeats } from './posti';

const CHAIR = moduleOf('obj-sedia-da-cucina-di-formi'), HEARTH = moduleOf('obj-panca-da-focolare-di-cas'), TABLE = moduleOf('obj-tavolo-da-pranzo-di-form'), BUNK = moduleOf('obj-letto-a-castello-dei-fra');

/** The field with the things of the three worlds: `put` stands one there, turned, its form ready. */
async function room(more: Parameters<typeof withSeats>[1] = {}) {
  const f = await field(withSeats(undefined, more));
  const { k } = f;
  const put = async (module: string, x: number, y: number, yaw = 0) => {
    const id = f.spawn(module, x, y);
    const fc = k.ecs.get(id, 'form');
    fc.yaw = yaw;
    const v = k.ecs.get(id, 'vehicle');
    if (v) v.heading = yaw;
    await k.forms.wait(fc.model, fc.seed, fc.tint);
    k.tick(DT);
    k.tick(DT);
    return id;
  };
  const me = () => ({ ...k.wandererCarpet(), how: k.postureOf(k.wandererEntity) });
  const ids = (id: number) => k.actionsFor(id).map((o) => o.id);
  return { ...f, put, me, ids };
}

describe('il viandante su una sedia (T832)', () => {
  it('«Siediti» dal menu: sul sedile, rivolto dove guarda la sedia, coi piedi sul pavimento; «Alzati» davanti, in piedi e libero', async () => {
    const { k, x0, y0, stand, put, me, ids, said } = await room();
    // Its front toward +y (the author's camera): the wanderer comes from there.
    const chair = await put(CHAIR, x0 + 5.5, y0 + 4.5);
    stand(x0 + 5.5, y0 + 5.7);
    expect(ids(chair)[0]).toBe('sit');
    expect(k.actionsFor(chair)[0]).toMatchObject({ label: 'Siediti', enabled: true });
    await k.perform(chair, 'sit');
    k.tick(DT);
    const seat = k.seatsAt(chair)[0];
    expect(seat).toMatchObject({ n: 1, posture: 'sit', taken: k.wandererEntity });
    const on = me();
    expect(on.x).toBeCloseTo(seat.x, 6);
    expect(on.y).toBeCloseTo(seat.y, 6);
    expect(on.how).toMatchObject({ kind: 'sit', seated: true });
    expect(on.how.up).toBeCloseTo(0.5, 2);
    expect(Math.cos(on.how.yaw!)).toBeCloseTo(1, 6);
    // Their feet on the floor the chair stands on: what is on it is within reach, as for who stands there.
    expect(k.wandererPos().z).toBeCloseTo(k.groundAt(seat.x, seat.y), 3);
    // The menu of the chair says getting up first; the seat is theirs, and is not offered again.
    expect(ids(chair)[0]).toBe('release');
    expect(k.actionsFor(chair)[0].label).toBe('Alzati');
    expect(ids(chair)).not.toContain('sit');
    // Their keys do not walk them while they sit still.
    for (let i = 0; i < 30; i++) k.tick(DT);
    expect(me().how.kind).toBe('sit');
    await k.perform(chair, 'release');
    k.tick(DT);
    const up = me();
    expect(up.how).toEqual({ kind: 'stand', up: 0, seated: false });
    expect(k.carrierOf(k.wandererEntity)).toBeUndefined();
    // Before it, where a body stands.
    expect(up.y).toBeGreaterThan(seat.y + 0.3);
    expect(Math.hypot(up.x - seat.x, up.y - seat.y)).toBeLessThan(1.8);
    expect(k.bodyFree(up.x, up.y, 0.25, k.wandererPos().z)).toBe(true);
    expect(said.filter((s) => /Scendi|tenerti/.test(s))).toEqual([]);
  }, 120_000);

  it('contro un muro ci si alza di lato, in una nicchia davanti; «E» da seduti apre il menu della sedia, con «Alzati» per primo', async () => {
    const { k, x0, y0, wall, ground, stand, put, me } = await room();
    const chair = await put(CHAIR, x0 + 5.5, y0 + 4.5);
    // A wall right before its front: one comes from the side, and goes back there.
    for (const c of [3, 4, 5, 6, 7]) k.setTile(x0 + c, y0 + 5, wall);
    stand(x0 + 6.6, y0 + 4.5);
    await k.perform(chair, 'sit');
    k.tick(DT);
    expect(me().how.kind).toBe('sit');
    const menus: Array<{ id: number; options: Array<{ id: string; label: string }> }> = [];
    k.bus.on('ui:actions', (e) => menus.push(e));
    k.interact();
    expect(menus.at(-1)).toMatchObject({ id: chair });
    expect(menus.at(-1)!.options[0]).toMatchObject({ id: 'e:release', label: 'Alzati' });
    await k.perform(chair, 'release');
    k.tick(DT);
    expect(me().how.kind).toBe('stand');
    expect(k.bodyFree(me().x, me().y, 0.22, k.wandererPos().z)).toBe(true);
    expect(me().y).toBeLessThan(y0 + 5);
    // Walls on three sides, its front open: up before it, whatever side one came from.
    for (const c of [3, 4, 5, 6, 7]) k.setTile(x0 + c, y0 + 5, ground);
    for (const [c, r] of [[4, 4], [6, 4], [4, 3], [5, 3], [6, 3]]) k.setTile(x0 + c, y0 + r, wall);
    for (let i = 0; i < 60; i++) k.tick(DT);
    stand(x0 + 5.5, y0 + 5.8);
    await k.perform(chair, 'sit');
    k.tick(DT);
    expect(me().how.kind).toBe('sit');
    await k.perform(chair, 'release');
    k.tick(DT);
    expect(me().y).toBeGreaterThan(y0 + 4.8);
    expect(k.bodyFree(me().x, me().y, 0.22, k.wandererPos().z)).toBe(true);
    for (const [c, r] of [[4, 4], [6, 4], [4, 3], [5, 3], [6, 3]]) k.setTile(x0 + c, y0 + r, ground);
  }, 120_000);

  it('una direzione premuta alza chi è seduto', async () => {
    const { k, x0, y0, stand, put, me } = await room();
    const chair = await put(CHAIR, x0 + 5.5, y0 + 4.5);
    stand(x0 + 5.5, y0 + 5.7);
    await k.perform(chair, 'sit');
    k.tick(DT);
    expect(me().how.kind).toBe('sit');
    k.input.setHeld('left', true);
    k.tick(DT);
    k.input.setHeld('left', false);
    expect(me().how.kind).toBe('stand');
  }, 120_000);

  it('un posto è di uno solo; da lontano, da un altro piano, attraverso un muro non ci si siede, e si dice perché', async () => {
    const { k, x0, y0, wall, ground, stand, put, me, spawn, said } = await room();
    const chair = await put(CHAIR, x0 + 5.5, y0 + 4.5);
    const someone = spawn(moduleOf('npc-gino-bertolazzi-pensiona'), x0 + 5.5, y0 + 5.6);
    k.tick(DT);
    expect(k.takeSeat(someone, chair, { postures: ['sit'] })).toBeUndefined();
    expect(k.postureOf(someone)).toMatchObject({ kind: 'sit', seated: true });
    stand(x0 + 4.6, y0 + 5.6);
    const offer = k.actionsFor(chair).find((o) => o.id === 'sit')!;
    expect(offer).toMatchObject({ enabled: false, reason: POSTURE_SAYS.taken });
    await k.perform(chair, 'sit');
    expect(me().how.kind).toBe('stand');
    expect(said).toContain(POSTURE_SAYS.taken);
    // They get up: it is free, but not from afar.
    expect(k.standUp(someone)).toBe(true);
    k.ecs.destroy(someone);
    k.tick(DT);
    stand(x0 + 9.5, y0 + 4.5);
    await k.perform(chair, 'sit');
    expect(said.at(-1)).toBe(POSTURE_SAYS.far);
    // Nor with a wall between.
    for (let r = 0; r < 10; r++) k.setTile(x0 + 6, y0 + r, wall);
    stand(x0 + 7.4, y0 + 4.5);
    await k.perform(chair, 'sit');
    expect(said.at(-1)).toBe(POSTURE_SAYS.blocked);
    expect(me().how.kind).toBe('stand');
    for (let r = 0; r < 10; r++) k.setTile(x0 + 6, y0 + r, ground);
  }, 120_000);
});

describe('sdraiarsi, per terra, a tavola (T832)', () => {
  it('sul letto a castello ci si sdraia lungo il materasso, e ci si alza accanto; su una panchina ci si siede o ci si sdraia, e si cambia senza alzarsi', async () => {
    const { k, x0, y0, stand, put, me, ids } = await room();
    const bunk = await put(BUNK, x0 + 5.5, y0 + 4.5);
    stand(x0 + 5.5, y0 + 5.7);
    await k.perform(bunk, 'lie');
    k.tick(DT);
    const beds = () => k.seatsAt(bunk).filter((s) => s.posture === 'lie'), bed = beds().find((s) => s.taken === k.wandererEntity)!;
    expect(beds()).toHaveLength(2);
    expect(me().how).toMatchObject({ kind: 'lie', seated: true, long: bed.long });
    expect(me().how.up).toBeCloseTo(0.35, 2);
    expect(me().x).toBeCloseTo(bed.x, 6);
    expect(ids(bunk)[0]).toBe('release');
    // The other mattress is another's, and there is no third.
    const [up, down] = [0, 1].map((i) => k.spawnModuleEntity(k.modules.get(moduleOf('npc-gino-bertolazzi-pensiona'))!, x0 + 5.2 + 0.6 * i, y0 + 5.7));
    k.tick(DT);
    expect(k.takeSeat(up, bunk, { postures: ['lie'] })).toBeUndefined();
    expect(k.postureOf(up).up).toBeCloseTo(0.75, 2);
    expect(k.takeSeat(down, bunk, { postures: ['lie'] })).toBe('taken');
    for (const id of [up, down]) k.ecs.destroy(id);
    k.tick(DT);
    await k.perform(bunk, 'release');
    k.tick(DT);
    expect(me().how.kind).toBe('stand');
    // Out by the side of it: across the bed, not over its head.
    expect(Math.abs(me().y - bed.y)).toBeGreaterThan(0.4);
    k.ecs.destroy(bunk);
    const bench = await put(HEARTH, x0 + 9.5, y0 + 4.5);
    stand(x0 + 9.5, y0 + 5.7);
    expect(ids(bench)).toEqual(expect.arrayContaining(['sit', 'lie']));
    await k.perform(bench, 'sit');
    k.tick(DT);
    expect(me().how.kind).toBe('sit');
    expect(ids(bench).slice(0, 2)).toEqual(['release', 'lie']);
    await k.perform(bench, 'lie');
    k.tick(DT);
    expect(me().how.kind).toBe('lie');
    expect(k.seatsAt(bench).every((s) => s.taken === k.wandererEntity)).toBe(true);
    await k.perform(bench, 'release');
    k.tick(DT);
    expect(k.bodyFree(me().x, me().y, 0.25, k.wandererPos().z)).toBe(true);
  }, 120_000);

  it('per terra dal menu di una casella: ci si siede e ci si sdraia dove si è, e camminando si è in piedi', async () => {
    const { k, x0, y0, stand, me } = await room();
    stand(x0 + 5.5, y0 + 5.5);
    const at = { col: x0 + 6, row: y0 + 5 };
    const menu = () => k.tileMenu(at.col, at.row).options.map((o) => o.id);
    expect(menu()).toEqual(expect.arrayContaining(['t:sit', 't:lie']));
    await k.performMenu('t:sit', -1, at.col, at.row);
    k.tick(DT);
    expect(me().how).toMatchObject({ kind: 'sit', seated: false, up: 0 });
    expect(menu()[0]).toBe('t:stand');
    expect(menu()).not.toContain('t:sit');
    await k.performMenu('t:lie', -1, at.col, at.row);
    k.tick(DT);
    expect(me().how).toMatchObject({ kind: 'lie', seated: false, up: 0 });
    k.input.setHeld('right', true);
    for (let i = 0; i < 6; i++) k.tick(DT);
    k.input.setHeld('right', false);
    expect(me().how.kind).toBe('stand');
    await k.performMenu('t:sit', -1, at.col, at.row);
    await k.performMenu('t:stand', -1, at.col, at.row);
    expect(me().how.kind).toBe('stand');
  }, 120_000);

  it('le azioni che c’erano: «Siediti» del modulo della sedia siede davvero, «Siediti a tavola» sulla sedia accanto al tavolo, «Dormi» sul letto', async () => {
    const own = { 'obj-sedia-da-cucina-di-formi': { actions: [{ id: 'sit-down', label: 'Siediti' }] }, 'obj-tavolo-da-pranzo-di-form': { actions: [{ id: 'sit-down', label: 'Siediti a tavola' }] }, 'obj-panca-da-focolare-di-cas': { actions: [{ id: 'sit-down', label: 'Siediti al fuoco' }] } };
    const { k, x0, y0, stand, put, me, ids, said } = await room(own);
    const chair = await put(CHAIR, x0 + 5.5, y0 + 4.5);
    stand(x0 + 5.5, y0 + 5.7);
    expect(ids(chair)).toContain('act:sit-down');
    expect(ids(chair)).not.toContain('sit');
    await k.perform(chair, 'act:sit-down');
    expect(me().how).toMatchObject({ kind: 'sit', seated: true });
    await k.perform(chair, 'release');
    // The table beside it: nobody sits on it.
    const table = await put(TABLE, x0 + 5.5, y0 + 3.4);
    expect(ids(table)).not.toContain('sit');
    stand(x0 + 6.6, y0 + 4.6);
    await k.perform(table, 'act:sit-down');
    k.tick(DT);
    expect(k.carrierOf(k.wandererEntity)?.by).toBe(chair);
    await k.perform(chair, 'release');
    // A bench with a «Siediti» of its own: «Sdraiati» comes after it; and it is not offered to who sits there.
    const bench = await put(HEARTH, x0 + 12.5, y0 + 4.5);
    const rests = () => ids(bench).filter((x) => ['sit', 'lie', 'release', 'act:sit-down'].includes(x));
    stand(x0 + 12.5, y0 + 5.7);
    expect(rests()).toEqual(['act:sit-down', 'lie']);
    await k.perform(bench, 'act:sit-down');
    k.tick(DT);
    expect(me().how.kind).toBe('sit');
    expect(rests()).toEqual(['release', 'lie']);
    await k.perform(bench, 'release');
    // What is around a seat is walked a few times a second for a body: nobody sits this often.
    for (let i = 0; i < 60; i++) k.tick(DT);
    // The bed of the seed: its action puts them on the mattress, with its Lua (`world.posture`), and gives back what it gave.
    const bed = await put('obj.bed', x0 + 9.5, y0 + 4.5);
    stand(x0 + 10.6, y0 + 4.5);
    k.needs()!.energy = 10;
    await k.perform(bed, 'act:sleep');
    k.tick(DT);
    expect(me().how).toMatchObject({ kind: 'lie', seated: true });
    expect(k.needs()!.energy).toBeGreaterThan(99);
    expect(said.at(-1)).toContain('Dormi un sonno senza sogni');
    expect([...k.faults.list()].map((f) => f.key).filter((x) => /obj\.bed|posture/.test(x))).toEqual([]);
  }, 120_000);

  it('una partita salvata da seduti si riapre in piedi, dove si stava prima; della posa non resta niente', async () => {
    const { k, x0, y0, stand, put, me } = await room();
    const chair = await put(CHAIR, x0 + 5.5, y0 + 4.5);
    stand(x0 + 5.5, y0 + 5.7);
    const before = me();
    await k.perform(chair, 'sit');
    k.tick(DT);
    k.saveState();
    // Saving gets nobody up.
    expect(me().how.kind).toBe('sit');
    const saved = JSON.parse(k.repo.working['world/players/me.json']);
    expect(saved.pos.x).toBeCloseTo(before.x, 2);
    expect(saved.pos.y).toBeCloseTo(before.y, 2);
    expect(JSON.stringify(saved)).not.toMatch(/posture|carrier/);
    const again = await Kernel.boot({ files: { ...k.repo.working }, store: memoryStore(), ai: new MockAiModels() });
    expect(again.wandererCarpet().x).toBeCloseTo(before.x, 2);
    expect(again.postureOf(again.wandererEntity)).toEqual({ kind: 'stand', up: 0, seated: false });
  }, 120_000);

  it('una cosa presa, rotta o portata via lascia in piedi chi c’era sopra; non si prende la sedia su cui qualcuno siede', async () => {
    const { k, x0, y0, stand, put, me, spawn, said } = await room({ 'obj-sedia-da-cucina-di-formi': { takeable: true } });
    const chair = await put(CHAIR, x0 + 5.5, y0 + 4.5);
    const someone = spawn(moduleOf('npc-gino-bertolazzi-pensiona'), x0 + 5.5, y0 + 5.6);
    k.tick(DT);
    k.takeSeat(someone, chair);
    stand(x0 + 4.6, y0 + 5.6);
    await k.perform(chair, 'prendi');
    expect(k.ecs.alive.has(chair)).toBe(true);
    expect(said.at(-1)).toMatch(/sopra|qualcuno/i);
    k.standUp(someone);
    await k.perform(chair, 'sit');
    expect(me().how.kind).toBe('sit');
    k.ecs.destroy(chair);
    k.tick(DT);
    k.tick(DT);
    expect(me().how.kind).toBe('stand');
    expect(k.carrierOf(k.wandererEntity)).toBeUndefined();
    expect(k.bodyFree(me().x, me().y, 0.25, k.wandererPos().z)).toBe(true);
    // No word of the primitive of who is carried: they got up.
    expect(said.filter((s) => /portava|tenerti/.test(s))).toEqual([]);
  }, 120_000);
});

describe('in un mezzo coi pavimenti si sta dentro (T832)', () => {
  const COACH = moduleOf('obj-carrozza-verde-del-treno');

  it('«Altro…: mi siedo» sulla carrozza: su una panca, mai sul tetto, e con lei mentre va; ci si alza sul pianale', async () => {
    // On wheels here, without a track: what counts is its deck.
    const { k, x0, y0, stand, put, me, ids } = await room({ 'obj-carrozza-verde-del-treno': { vehicle: { medium: 'land', speed: 4, accel: 3, turn: 1.5 } } });
    const coach = await put(COACH, x0 + 7.5, y0 + 5);
    stand(x0 + 5.6, y0 + 5);
    const roof = Math.max(...k.seatsAt(coach).map((s) => s.z)) + 0.8;
    // What the judge of the run 5 answered (carried, on it), and what it answers now.
    for (const effects of [[{ type: 'carry' as const, height: 2.4 }], [{ type: 'posture' as const, posture: 'sit' as const }]]) {
      k.applyEffects(effects, coach);
      k.tick(DT);
      const how = me().how;
      expect(how).toMatchObject({ kind: 'sit', seated: true });
      expect(k.aboard()).toBe(coach);
      expect(k.wandererPos().z! + how.up).toBeLessThan(roof);
      expect(k.seatsAt(coach).some((s) => s.taken === k.wandererEntity)).toBe(true);
      // The carriage goes: they go with it, on their seat.
      const c0 = { ...k.ecs.get(coach, 'pos') }, m0 = me();
      const off = { x: m0.x - c0.x, y: m0.y - c0.y };
      const v = k.ecs.get(coach, 'vehicle');
      Object.assign(v, { anchored: false, thrust: 1 });
      for (let i = 0; i < 90; i++) k.tick(DT);
      const c1 = { ...k.ecs.get(coach, 'pos') }, m1 = me();
      expect(Math.hypot(c1.x - c0.x, c1.y - c0.y)).toBeGreaterThan(0.8);
      expect(m1.how.kind).toBe('sit');
      expect(m1.x - c1.x).toBeCloseTo(off.x, 3);
      expect(m1.y - c1.y).toBeCloseTo(off.y, 3);
      // Up again with it on its way: on its deck, inside.
      expect(ids(coach)).toContain('release');
      await k.perform(coach, 'release');
      k.tick(DT);
      expect(me().how.kind).toBe('stand');
      expect(k.aboard()).toBe(coach);
      expect(k.carrierOf(k.wandererEntity)).toBeUndefined();
      Object.assign(v, { thrust: 0, speed: 0, anchored: true });
      k.tick(DT);
    }
    // The roof only for who asks for the roof.
    k.applyEffects([{ type: 'carry', top: true }], coach);
    k.tick(DT);
    expect(k.carrierOf(k.wandererEntity)).toMatchObject({ by: coach });
    expect(k.carrierOf(k.wandererEntity)?.seat).toBeUndefined();
    expect(k.wandererPos().z! - k.groundAt(me().x, me().y)).toBeGreaterThan(0.9);
  }, 120_000);

  it('le parole di «Altro…» arrivano dal giudice alla posa: «mi siedo», «mi sdraio», «mi alzo», su una carrozza, un masso, il prato', async () => {
    const { k, x0, y0, stand, put, me } = await room({ 'obj-carrozza-verde-del-treno': { vehicle: { medium: 'land', speed: 4, accel: 3, turn: 1.5 } } });
    const coach = await put(COACH, x0 + 7.5, y0 + 5);
    stand(x0 + 5.6, y0 + 5);
    await k.freeAction(coach, 'mi siedo sulla panca');
    k.tick(DT);
    expect(me().how).toMatchObject({ kind: 'sit', seated: true });
    expect(k.seatsAt(coach).some((s) => s.taken === k.wandererEntity)).toBe(true);
    await k.freeAction(coach, 'mi alzo');
    k.tick(DT);
    expect(me().how.kind).toBe('stand');
    expect(k.aboard()).toBe(coach);
    // On the grass: where one stands.
    stand(x0 + 2.5, y0 + 8.5);
    const { x, y } = me();
    await k.freeTileAction(Math.floor(x), Math.floor(y), 'mi sdraio sul prato');
    k.tick(DT);
    expect(me().how).toMatchObject({ kind: 'lie', seated: false, up: 0 });
  }, 120_000);

  it('ogni panca è di uno; piena, ci si siede sul pianale; ci si sdraia dove c’è posto', async () => {
    const { k, x0, y0, stand, put, me, spawn } = await room({ 'obj-carrozza-verde-del-treno': { vehicle: { medium: 'land', speed: 4, accel: 3, turn: 1.5 } } });
    const coach = await put(COACH, x0 + 7.5, y0 + 5);
    stand(x0 + 5.6, y0 + 5);
    await k.perform(coach, 'board');
    k.tick(DT);
    expect(k.aboard()).toBe(coach);
    const benches = k.seatsAt(coach).filter((s) => s.posture === 'sit');
    expect(benches).toHaveLength(4);
    for (const s of benches) {
      const p = spawn(moduleOf('npc-agata-mollica-lavandaia'), me().x, me().y);
      k.tick(DT);
      expect(k.takeSeat(p, coach, { n: s.n, reach: 4 })).toBeUndefined();
    }
    expect(k.seatsAt(coach).filter((s) => s.posture === 'sit' && s.taken !== undefined)).toHaveLength(4);
    await k.perform(coach, 'sit');
    k.tick(DT);
    // On its floor, between them.
    expect(me().how).toMatchObject({ kind: 'sit', seated: true });
    expect(me().how.up).toBeCloseTo(0, 2);
    expect(k.aboard()).toBe(coach);
    await k.perform(coach, 'release');
    k.tick(DT);
    expect(me().how.kind).toBe('stand');
    expect(k.aboard()).toBe(coach);
  }, 120_000);

  it('alla guida: sulla vespa a cavalcioni, nell’utilitaria e nella carrozza a cassetta seduti; mai in piedi, e si scende accanto', async () => {
    const { k, x0, y0, stand, put, me, ids } = await room();
    for (const [model, kind, up] of [['obj-vespa-125-sul-cavalletto', 'straddle', 0.7], ['obj-utilitaria-parcheggiata', 'drive', 0.3], ['obj-carrozza-di-citta-con-le', 'drive', 1.1]] as const) {
      const v = await put(moduleOf(model), x0 + 7.5, y0 + 5);
      stand(x0 + 5.6, y0 + 5);
      expect(ids(v)[0], model).toBe('board');
      await k.perform(v, 'board');
      k.tick(DT);
      expect(k.atHelm(), model).toBe(v);
      expect(me().how, model).toMatchObject({ kind, seated: true });
      expect(me().how.up, model).toBeCloseTo(up, 1);
      expect(ids(v), model).toEqual(expect.arrayContaining(['unhelm', 'over']));
      await k.perform(v, 'over');
      k.tick(DT);
      expect(me().how.kind, model).toBe('stand');
      expect(k.bodyFree(me().x, me().y, 0.25, k.wandererPos().z), model).toBe(true);
      k.ecs.destroy(v);
      k.tick(DT);
    }
  }, 120_000);
});

describe('la gente si siede e dorme nel letto (T832)', () => {
  const step = (when: string, does: string, where: string, activity: string) => ({ when, does, where, activity });
  const at = (n: number, phase: 'morning' | 'day' | 'evening' | 'night') => (n + { morning: 0, day: 0.12, evening: 0.42, night: 0.58 }[phase] - 0.12) * Kernel.DAY_SECONDS + 1;

  it('chi legge si siede sulla sedia che ha accanto, la notte va a letto e ci si sdraia, la mattina si alza', async () => {
    const { k, x0, y0, stand, put, spawn } = await room();
    stand(x0 + 1.5, y0 + 8.5);
    const chair = await put(CHAIR, x0 + 5.5, y0 + 4.5);
    const bunk = await put(BUNK, x0 + 11.5, y0 + 4.5);
    k.time = at(3, 'morning');
    const ada = spawn(moduleOf('npc-gino-bertolazzi-pensiona'), x0 + 5.5, y0 + 5.6);
    k.ecs.set(ada, 'identity', { name: 'Gino', persona: '', look: '', carrying: [], wearing: [], job: '', routine: [step('morning', 'legge il giornale', 'about', 'read'), step('day', 'gira', 'about', 'stroll'), step('evening', 'gira', 'about', 'stroll'), step('night', 'dorme', 'home', 'sleep')] });
    // Until the first beat they would stroll away from the chair.
    const pace = k.ecs.get(ada, 'wander').speed;
    k.ecs.get(ada, 'wander').speed = 0;
    const play = (seconds: number, until: () => boolean) => {
      for (let t = 0; t < seconds && !until(); t += 1 / 20) k.tick(1 / 20);
      return until();
    };
    expect(play(20, () => k.postureOf(ada).kind === 'sit')).toBe(true);
    expect(k.carrierOf(ada)?.by).toBe(chair);
    // Seated they are at it, not «aboard».
    expect(k.npc.doing(ada)).toMatchObject({ activity: 'read', still: true });
    const seat = k.seatsAt(chair)[0];
    expect(k.ecs.get(ada, 'pos').x).toBeCloseTo(seat.x, 6);
    // Night: up, to the bed, on its mattress.
    k.ecs.get(ada, 'wander').speed = pace;
    k.time = at(3, 'night');
    expect(play(12, () => k.postureOf(ada).kind === 'stand')).toBe(true);
    expect(play(120, () => k.postureOf(ada).kind === 'lie')).toBe(true);
    expect(k.carrierOf(ada)?.by).toBe(bunk);
    const bed = k.seatsAt(bunk).find((s) => s.posture === 'lie')!;
    expect(bed.taken).toBe(ada);
    expect(k.postureOf(ada)).toMatchObject({ seated: true, long: bed.long });
    expect(k.ecs.get(ada, 'pos').x).toBeCloseTo(bed.x, 6);
    // They stay there, and wake.
    for (let i = 0; i < 100; i++) k.tick(1 / 20);
    expect(k.postureOf(ada).kind).toBe('lie');
    k.time = at(4, 'morning');
    expect(play(12, () => k.postureOf(ada).kind !== 'lie')).toBe(true);
    const p = k.ecs.get(ada, 'pos');
    expect(k.free(p.x, p.y, 0.2, p.z)).toBe(true);
  }, 120_000);

  it('chi non ha un letto dorme per terra, sdraiato dove c’è posto; una bestia si accuccia', async () => {
    const { k, x0, y0, stand, spawn } = await room();
    stand(x0 + 1.5, y0 + 8.5);
    const spots = [[moduleOf('npc-agata-mollica-lavandaia'), 5.5], ['npc.cat', 8.5]] as const;
    for (const [module, dx] of spots) {
      const id = spawn(module, x0 + dx, y0 + 4.5);
      k.ecs.set(id, 'activity', { kind: 'sleep', still: true });
      expect(k.restHere(id, 'lie')).toBeUndefined();
      const how = k.postureOf(id);
      expect(how).toMatchObject({ kind: 'lie', seated: false, up: 0 });
      expect(Number.isFinite(how.yaw)).toBe(true);
      // Pushed (or walked by the world's code), they are up.
      k.ecs.get(id, 'pos').x += 0.3;
      k.tick(DT);
      expect(k.postureOf(id).kind).toBe('stand');
    }
  }, 120_000);
});
