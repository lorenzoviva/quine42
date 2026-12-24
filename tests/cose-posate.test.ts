// T775 (ADR-0428): what a module puts in the world to stay (`world.place`, `world.unplace`, `world.origin`) and the forms it changes
// (`world.form_do`, `world.form_actions`, `world.form_reset`). A thing put down is written in the plan of its place and comes back with it, at
// every return and at every opening of the world, with its container, its form, its state; and nobody is left inside a form that changed,
// whoever changed it. The ceilings, the closed places and what must not be believed are in `sicurezza/cose-posate.test.ts`.

import { describe, expect, it } from 'vitest';
import type { Container } from '../src/kernel/kernel';
import type { FormComp } from '../src/kernel/forms';
import type { Kernel } from '../src/kernel/kernel';
import { Lately, Made, nextPlaced, placedAt, placedOrigin, readPlacedThings, TickShare } from '../src/kernel/placedthings';
import { apiErrors } from '../src/kernel/validator';
import { fakeLink, type ServerMsg } from '../src/session/protocol';
import { SessionClient } from '../src/session/client';
import { SessionServer } from '../src/session/server';
import { alone, byOrigin, formsReady, freeSpots, HAND, placedOf, run, world } from './cose-posate';
import { closeWorld, manyPlayers, newLasting, open, pause, play, type Lasting } from './espressivita/banco';

const DT = 1 / 60;

const opened = async (w: Lasting = newLasting(world())): Promise<{ k: Kernel; w: Lasting }> => {
  const k = await open(w);
  await formsReady(k, 'obj.chest', 'prova.cancello', 'prova.masso', 'prova.scrigno');
  k.carpet()!.active = false;
  alone(k);
  return { k, w };
};
const form = (k: Kernel, id: number): FormComp => k.ecs.get(id, 'form');
const pos = (k: Kernel, id: number): { x: number; y: number; z?: number } => k.ecs.get(id, 'pos');
/** Puts a thing down where it goes, in a tick of its own. */
const put = (k: Kernel, module: string, at: { x: number; y: number }, yaw?: number, state?: unknown): number => {
  k.tick(DT);
  const r = run(k, 'put', module, at.x, at.y, yaw, state);
  expect(r.id, `${module} a ${at.x},${at.y}: ${r.why}`).toBeTypeOf('number');
  return r.id;
};
/** The wanderer stands at a point of the world. */
const stand = (k: Kernel, at: { x: number; y: number }): void => {
  const c = k.wandererCarpet();
  Object.assign(k.carpet()!, { ox: k.carpet()!.ox + at.x - c.x, oy: k.carpet()!.oy + at.y - c.y });
  k.tick(DT);
};
/** Whether a body is in something solid where it is. */
const walled = (k: Kernel): boolean => {
  const c = k.wandererCarpet();
  return !k.bodyFree(c.x, c.y, Number(k.ecs.get(k.wandererEntity, 'body').r), k.wandererPos().z);
};

describe('una cosa posata da un modulo resta', () => {
  it('è scritta nel piano col modulo, il punto, il verso, chi l’ha posata e il viandante che agiva; torna uguale a una riapertura, e la sua chiave è la stessa', async () => {
    const { k, w } = await opened();
    const [a, b] = freeSpots(k, 'obj.chest', 2);
    const chest = put(k, 'obj.chest', a, Math.PI / 2);
    expect(placedOf(k)).toEqual([{ n: 0, module: 'obj.chest', x: a.x, y: a.y, yaw: 1.5708, by: HAND }]);
    expect(run(k, 'who', chest)).toBe('0,0#p0');
    expect(k.ecs.get(chest, 'chunk')).toEqual({ key: '0,0' });
    // By the doing of a wanderer (a button of the panel): the plan says whose.
    stand(k, { x: b.x - 2, y: b.y });
    expect(k.runModule(HAND, 'on_ui', k.wandererEntity, 'posa').value ?? undefined).toBeUndefined();
    expect(placedOf(k)[1]).toMatchObject({ n: 1, module: 'obj.chest', x: b.x, y: b.y, by: HAND, who: 'me' });

    // What its container holds, the form it was given: by its origin, as those of any thing of a place.
    const box = k.ecs.get(chest, 'container') as Container;
    box.filled = true;
    box.inv.slots[0] = { item: 'item.pane', count: 3 };
    await closeWorld(k, w);

    const { k: again } = await opened(w);
    const back = byOrigin(again, '0,0#p0')!;
    expect(back).toBeDefined();
    expect(pos(again, back)).toMatchObject({ x: a.x, y: a.y });
    expect(form(again, back).yaw).toBeCloseTo(1.5708, 4);
    expect((again.ecs.get(back, 'container') as Container).inv.slots[0]).toMatchObject({ item: 'item.pane', count: 3 });
    expect(placedOf(again)).toHaveLength(2);
    // It is solid there from the first tick: rule 10 holds for it as for what the place was made with.
    expect(again.free(a.x, a.y, 0.3)).toBe(false);
    // The module that put it there still knows it is its own.
    expect(run(again, 'away', back)).toBe(true);
  }, 120_000);

  it('va e torna col suo luogo', async () => {
    const { k } = await opened();
    const [at] = freeSpots(k, 'prova.masso', 1);
    put(k, 'prova.masso', at);
    const home = { ox: k.carpet()!.ox, oy: k.carpet()!.oy };
    const S = k.config.chunkSize;
    for (let jump = 0; jump < 4 && k.chunks.has('0,0'); jump++) {
      k.carpet()!.ox += 40 * S;
      for (let i = 0; i < 300 && k.chunks.has('0,0'); i++) {
        k.tick(DT);
        await pause(2);
      }
    }
    expect(k.chunks.has('0,0')).toBe(false);
    expect(byOrigin(k, '0,0#p0')).toBeUndefined();
    Object.assign(k.carpet()!, home);
    for (let i = 0; i < 400 && byOrigin(k, '0,0#p0') === undefined; i++) {
      k.tick(DT);
      await pause(5);
    }
    expect(pos(k, byOrigin(k, '0,0#p0')!)).toMatchObject(at);
  }, 120_000);

  it('lo stato con cui è posata lo legge il suo codice dal suo magazzino, da quando nasce e a ogni apertura; se ne va con lei', async () => {
    const { k, w } = await opened();
    const [a, b] = freeSpots(k, 'prova.scrigno', 2);
    const box = put(k, 'prova.scrigno', a, 0, { di: 'Berta' });
    expect(k.ecs.get(box, 'scritta')).toEqual({ di: 'Berta' });
    expect(k.stores.get('prova.scrigno', '0,0#p0')).toEqual({ di: 'Berta' });
    const other = put(k, 'prova.scrigno', b, 0, { di: 'Ugo' });
    // What the module that put it there wants to know of it is under the same key in its own store, which is another one.
    expect(run(k, 'keep', run(k, 'who', other), { prezzo: 4 })).toBe(true);
    await closeWorld(k, w);

    const { k: again } = await opened(w);
    expect(again.ecs.get(byOrigin(again, '0,0#p0')!, 'scritta')).toEqual({ di: 'Berta' });
    expect(run(again, 'kept', '0,0#p1')).toEqual({ prezzo: 4 });
    expect(run(again, 'away', byOrigin(again, '0,0#p0'))).toBe(true);
    (again as unknown as { breakEntity(id: number): void }).breakEntity(byOrigin(again, '0,0#p1')!);
    expect(again.stores.get('prova.scrigno', '0,0#p0')).toBeUndefined();
    expect(again.stores.get('prova.scrigno', '0,0#p1')).toBeUndefined();
    expect(placedOf(again)).toEqual([]);
  }, 120_000);

  it('tolta da chi l’ha posata, rotta o portata via da un viandante non torna più; il suo numero non si ridà', async () => {
    const { k, w } = await opened();
    const spots = freeSpots(k, 'obj.chest', 4);
    const [a, b, c] = spots.map((s) => put(k, 'obj.chest', s));
    // Another module does not take away what is not its own.
    expect(k.runModule('prova.altra', 'away', a).value).toBe(false);
    // What its container held stays on the ground, for whoever it was of.
    const box = k.ecs.get(a, 'container') as Container;
    box.filled = true;
    box.inv.slots[0] = { item: 'item.pane', count: 2 };
    expect(run(k, 'away', a)).toBe(true);
    expect(run(k, 'away', a)).toBe(false);
    expect(k.free(spots[0].x, spots[0].y, 0.3)).toBe(true);
    expect(k.ecs.query('pickup', 'pos').some((id) => k.ecs.get(id, 'pickup').item === 'item.pane' && Math.hypot(pos(k, id).x - spots[0].x, pos(k, id).y - spots[0].y) < 1)).toBe(true);
    (k as unknown as { breakEntity(id: number): void }).breakEntity(b);
    // Emptied first, as anything one carries (T292).
    const taken = k.ecs.get(c, 'container') as Container;
    taken.filled = true;
    taken.inv.slots.fill(null);
    stand(k, { x: spots[2].x + 1, y: spots[2].y });
    expect(k.takeThing(c)).toBeTruthy();
    expect(placedOf(k)).toEqual([expect.objectContaining({ n: 3 })]);
    // The number of what is gone is never given again: whatever is kept under an origin is of one thing only.
    const last = byOrigin(k, '0,0#p3')!;
    expect(run(k, 'away', last)).toBe(true);
    expect(placedOf(k)).toEqual([]);
    expect(run(k, 'who', put(k, 'obj.chest', spots[3]))).toBe('0,0#p4');
    await closeWorld(k, w);
    const { k: again } = await opened(w);
    expect(['0,0#p0', '0,0#p1', '0,0#p2', '0,0#p3'].map((o) => byOrigin(again, o))).toEqual([undefined, undefined, undefined, undefined]);
    expect(byOrigin(again, '0,0#p4')).toBeDefined();
    // Carried off, it is the wanderer's: where they put it, it stays (the save, T292), and the module does not take it away any more.
    const slot = again.inventory().slots.findIndex((s) => s?.item === 'thing:obj.chest');
    expect(slot).toBeGreaterThanOrEqual(0);
    again.carpet()!.active = false;
    let there: string | false = false;
    for (const s of freeSpots(again, 'obj.chest', 6)) {
      stand(again, { x: s.x + 1, y: s.y });
      if ((there = await again.placeCarried(slot, { col: Math.floor(s.x), row: Math.floor(s.y) }))) break;
    }
    expect(there).toBeTruthy();
    const moved = byOrigin(again, '0,0#p2')!;
    expect(moved).toBeDefined();
    expect(run(again, 'away', moved)).toBe(false);
  }, 180_000);

  it('si posa solo dove sta, e il perché è un elenco chiuso', async () => {
    const { k } = await opened();
    const [at] = freeSpots(k, 'obj.chest', 1);
    const why = (fn: string, ...args: unknown[]): unknown => (k.tick(DT), run(k, fn, ...args).why);
    for (const module of ['non.esiste', 'npc.villager', 'vehicle.capsule', 'item.scissors', 'sys.needs', 'world.terrain']) expect(why('put', module, at.x, at.y), module).toBe('thing');
    expect(why('put', 7, at.x, at.y)).toBe('thing');
    expect(why('put', 'obj.chest', NaN, at.y)).toBe('nowhere');
    expect(why('put', 'obj.chest', 1e15, at.y)).toBe('nowhere');
    expect(why('put', 'obj.chest', 90_000.5, at.y)).toBe('nowhere');
    expect(why('raw', 'obj.chest', at.x, at.y, 'girata')).toBe('state');
    // On the wanderer, and on what is there already.
    stand(k, at);
    expect(why('put', 'obj.chest', at.x, at.y)).toBe('someone');
    stand(k, { x: at.x + 3, y: at.y });
    put(k, 'obj.chest', at);
    expect(why('put', 'obj.chest', at.x + 0.2, at.y)).toBe('taken');
    // On what the tile is: a wall of the terrain, the water.
    const S = k.config.chunkSize;
    const tile = (test: (code: string) => boolean): { x: number; y: number } | undefined => {
      for (const ch of k.chunks.values()) if (ch.stage === 'planned') for (let i = 0; i < S * S; i++) if (test(ch.tiles[i])) return { x: ch.cx * S + (i % S) + 0.5, y: ch.cy * S + Math.floor(i / S) + 0.5 };
      return undefined;
    };
    const wall = tile((c) => !!k.palette[c]?.solid && k.palette[c].layer !== 'liquid')!;
    expect(why('put', 'obj.chest', wall.x, wall.y)).toBe('taken');
    const water = tile((c) => !!k.palette[c]?.solid && k.palette[c].layer === 'liquid');
    if (water) expect(why('put', 'obj.chest', water.x, water.y)).toBe('ground');
    const door = tile((c) => k.palette[c]?.layer === 'door');
    if (door) expect(why('put', 'obj.chest', door.x, door.y)).toBe('door');
    // A state nobody would read (its module has no code), one that is not data, one too long.
    const [free] = freeSpots(k, 'prova.scrigno', 1);
    expect(why('put', 'obj.chest', free.x, free.y, 0, { di: 'x' })).toBe('state');
    expect(why('put', 'prova.scrigno', free.x, free.y, 0, { di: 'x'.repeat(1100) })).toBe('state');
    expect(k.stores.size('prova.scrigno')).toBe(0);
    // Without its fields it goes as it falls.
    expect(run(k, 'bare', 'prova.scrigno', free.x, free.y).id).toBeTypeOf('number');
    expect(k.faults.list().filter((f) => f.key.startsWith('module:prova.'))).toEqual([]);
  }, 120_000);

  it('finché il suo modello non è pronto vale tutta la sua scatola: una cosa larga non finisce dentro un muro', async () => {
    const wall = {
      'models/prova-muro.xml': `<sequence values="BM" size="48 16 32" origin="bottom">
  <color symbol="M" value="888888" name="mattoni"/>
  <box at="24 8 0" size="48 16 32" color="M"/>
</sequence>
`,
      'modules/prova.muro/manifest.json': JSON.stringify({ id: 'prova.muro', name: 'prova.muro', kind: 'entity', version: '0.1.0', description: 'un muro di prova', appearance: { model: 'prova-muro', glyph: '#', color: '#888888' }, physics: { solid: true, radius: 0.45 } }),
    };
    const files = world(wall);
    files['models/index.json'] = JSON.stringify({ ...JSON.parse(files['models/index.json']), 'prova-muro': { class: 'furniture', size: 'large', name: 'Muro di prova' } });
    const { k } = await opened(newLasting(files));
    // A tile beside something solid of the terrain: a thing of one tile stands there, one of 2.4 tiles does not.
    const S = k.config.chunkSize;
    const spot = k as unknown as { spotFailure(m: unknown, fc: FormComp, x: number, y: number): string | undefined; formFor(m: unknown, who: string): FormComp };
    const man = k.modules.get('prova.muro')!.manifest;
    const fc = { ...spot.formFor(man, 'prova'), yaw: 0 };
    let at: { x: number; y: number } | undefined;
    for (const ch of k.chunks.values()) if (ch.stage === 'planned' && !at) for (let i = 0; i < S * S && !at; i++) {
      const c = ch.cx * S + (i % S), r = ch.cy * S + Math.floor(i / S);
      if (k.free(c + 0.5, r + 0.5, 0.45) && k.palette[k.tileAt(c + 1, r) ?? '']?.layer === 'wall' && !spot.spotFailure(man, fc, c + 0.5, r + 0.5)) at = { x: c + 0.5, y: r + 0.5 };
    }
    expect(at).toBeDefined();
    expect(k.forms.ready(fc.model, fc.seed)).toBeUndefined();
    expect(run(k, 'put', 'prova.muro', at!.x, at!.y, 0).why).toBe('taken');
    await formsReady(k, 'prova.muro');
    k.tick(DT);
    expect(run(k, 'put', 'prova.muro', at!.x, at!.y, 0).why).toBe('taken');
  }, 60_000);

  it('una scala si appoggia alla parete più vicina, o non si posa', async () => {
    const { k } = await opened();
    // The seed's first places are flat enough: nothing to lean on.
    const [at] = freeSpots(k, 'object.ladder', 1);
    expect(run(k, 'put', 'object.ladder', at.x, at.y).why).toBe('nowhere');
    expect(placedOf(k)).toEqual([]);
  }, 60_000);

  it('ciò che non resta non ha chiave: un’entità di world.spawn, il viandante', async () => {
    const { k } = await opened();
    const p = k.wandererCarpet();
    expect(run(k, 'spawn', 'prova.masso', p.x + 5, p.y, 1)).toBe(1);
    const loose = k.ecs.query('module').find((id) => k.ecs.get(id, 'module').id === 'prova.masso')!;
    expect(run(k, 'who', loose) ?? undefined).toBeUndefined();
    expect(run(k, 'who', k.wandererEntity) ?? undefined).toBeUndefined();
    expect(run(k, 'away', loose)).toBe(false);
    // And a thing the place was made with has one, by which a module may keep what it knows of it.
    const native = k.ecs.query('origin', 'module').find((id) => /^0,0#o\d+$/.test(k.ecs.get(id, 'origin').key))!;
    expect(run(k, 'keep', run(k, 'who', native), { visto: true })).toBe(true);
    expect(run(k, 'away', native)).toBe(false);
  }, 60_000);

  it('l’API è quella del Contratto', () => {
    expect(apiErrors('local id = world.place("obj.chest", 1, 2, { yaw = 0 }) world.unplace(id) world.origin(id) world.form_do(id, "open") world.form_actions(id) world.form_reset(id)')).toEqual([]);
  });
});

describe('le azioni di forma da Lua', () => {
  it('fa ciò che fa il menu, dice che cosa cambierebbe oggi, rimette com’era; e dura a una riapertura', async () => {
    const { k, w } = await opened();
    const [a, b] = freeSpots(k, 'prova.cancello', 2);
    const gate = put(k, 'prova.cancello', a, 0), other = put(k, 'prova.cancello', b, 0);
    expect(run(k, 'acts', gate)).toEqual(['close']);
    expect(k.free(a.x, a.y, 0.3)).toBe(true);
    expect(run(k, 'act', gate, 'open')).toBe(false);
    expect(run(k, 'act', gate, 'bruciare')).toBe(false);
    expect(run(k, 'act', gate, 7)).toBe(false);
    expect(run(k, 'act', gate, 'close')).toBe(true);
    // Its collision is the one of its form now, at once.
    expect(k.free(a.x, a.y, 0.3)).toBe(false);
    expect(run(k, 'acts', gate)).toEqual(['open']);
    expect(run(k, 'act', other, 'close')).toBe(true);
    expect(run(k, 'reset', other)).toBe(true);
    expect(run(k, 'reset', other)).toBe(false);
    expect(form(k, other).done).toEqual([]);
    await closeWorld(k, w);
    const saved = JSON.parse(w.files['world/state.json']);
    expect(saved.forms).toEqual({ '0,0#p0': ['close'] });

    const { k: again } = await opened(w);
    const back = byOrigin(again, '0,0#p0')!;
    expect(form(again, back).done).toEqual(['close']);
    again.tick(DT);
    expect(again.free(a.x, a.y, 0.3)).toBe(false);
    expect(run(again, 'acts', back)).toEqual(['open']);
    // Its form goes with it: nothing is left in the state of the world of what is no more.
    expect(run(again, 'away', back)).toBe(true);
    await closeWorld(again, w);
    expect(JSON.parse(w.files['world/state.json']).forms).toEqual({});
  }, 120_000);

  it('nessun corpo murato: chi sta dove la forma diventa solida va sul pavimento libero più vicino, da Lua e dal menu', async () => {
    const { k } = await opened();
    const [at] = freeSpots(k, 'prova.cancello', 1);
    const gate = put(k, 'prova.cancello', at, 0);
    const pushed: string[] = [];
    k.bus.on('wanderer:pushed', (e: { id: string }) => pushed.push(e.id));
    const inside = (close: () => void): void => {
      stand(k, at);
      expect(walled(k)).toBe(false);
      close();
      const c = k.wandererCarpet();
      expect(walled(k)).toBe(false);
      expect(Math.hypot(c.x - at.x, c.y - at.y)).toBeGreaterThan(0.2);
      expect(Math.hypot(c.x - at.x, c.y - at.y)).toBeLessThan(1.5);
    };
    inside(() => expect(run(k, 'act', gate, 'close')).toBe(true));
    expect(pushed).toEqual(['me']);
    expect(run(k, 'act', gate, 'open')).toBe(true);
    // The same from the menu, which before did not look who was there.
    inside(() => void k.perform(gate, 'modello:close'));
    expect(form(k, gate).done).toEqual(['close']);
    expect(pushed).toEqual(['me', 'me']);
    // Who is beside it stays where they are.
    run(k, 'act', gate, 'open');
    stand(k, { x: at.x, y: at.y + 1.2 });
    const c = k.wandererCarpet();
    run(k, 'act', gate, 'close');
    expect(k.wandererCarpet()).toEqual(c);
    expect(pushed).toHaveLength(2);
  }, 120_000);

  it('né un individuo: la forma che si chiude lo lascia fuori', async () => {
    const { k } = await opened();
    const [at] = freeSpots(k, 'prova.cancello', 1);
    const gate = put(k, 'prova.cancello', at, 0);
    const who = k.spawnModuleEntity(k.modules.get('npc.villager')!, at.x, at.y, '0,0', 'prova#passante');
    expect(run(k, 'act', gate, 'close')).toBe(true);
    const p = pos(k, who);
    expect(Math.hypot(p.x - at.x, p.y - at.y)).toBeGreaterThan(0.2);
    expect(k.free(p.x, p.y, Number(k.ecs.get(who, 'body').r) || 0.3, p.z)).toBe(true);
  }, 60_000);

  it('una cosa che non resta cambia e non dura; un viandante, una cosa senza azioni e ciò che non c’è non cambiano', async () => {
    const { k, w } = await opened();
    const [at] = freeSpots(k, 'prova.cancello', 1);
    const loose = k.spawnModuleEntity(k.modules.get('prova.cancello')!, at.x, at.y);
    k.tick(DT);
    expect(run(k, 'act', loose, 'close')).toBe(true);
    for (const id of [k.wandererEntity, 987_654, 'cancello', NaN]) {
      expect(run(k, 'act', id, 'close'), String(id)).toBe(false);
      expect(run(k, 'reset', id), String(id)).toBe(false);
    }
    const [free] = freeSpots(k, 'obj.chest', 1);
    const chest = put(k, 'obj.chest', free);
    expect(run(k, 'act', chest, 'open')).toBe(false);
    await closeWorld(k, w);
    expect(JSON.parse(w.files['world/state.json']).forms).toEqual({});
  }, 60_000);

  it('in molti la cosa posata e la sua forma arrivano a un client come quelle di ogni altra, e di chi l’ha posata non arriva niente', async () => {
    const w = newLasting(manyPlayers(world()));
    const { k } = await opened(w);
    const server = new SessionServer(k);
    const { server: there, client: here } = fakeLink();
    server.connect(there);
    const heard: ServerMsg[] = [];
    here.onMessage((m) => heard.push(m));
    const bea = new SessionClient(here, { id: 'bea' });
    await bea.ready;
    const [at] = freeSpots(k, 'prova.cancello', 1);
    const gate = k.as('bea', () => {
      const id = put(k, 'prova.cancello', at, 0);
      return id;
    });
    placedOf(k)[0].who = 'bea-che-non-deve-uscire';
    expect(run(k, 'act', gate, 'close')).toBe(true);
    for (let i = 0; i < 40; i++) server.tick(DT);
    const wire = JSON.stringify(heard);
    expect(wire).toContain('"prova.cancello"');
    expect(wire).toMatch(/"done":\["close"\]/);
    expect(wire).not.toContain('bea-che-non-deve-uscire');
    expect(wire).not.toContain('placedNext');
  }, 120_000);
});

describe('le parti pure', () => {
  it('l’origine di una cosa posata, letta e scritta', () => {
    expect(placedOrigin('3,-2', 7)).toBe('3,-2#p7');
    expect(placedAt('3,-2#p7')).toEqual({ place: '3,-2', n: 7 });
    for (const o of ['3,-2#o7', '3,-2#p', '#p7', '3,-2#p-1', 'x3,-2#p7', '3,-2#p7~table', 7, undefined]) expect(placedAt(o), String(o)).toBeUndefined();
    expect(nextPlaced([], undefined)).toBe(0);
    expect(nextPlaced([{ n: 4, module: 'a', x: 0, y: 0, yaw: 0, by: 'b' }], 2)).toBe(5);
    expect(nextPlaced([], 9)).toBe(9);
    expect(nextPlaced([], -3)).toBe(0);
  });

  it('le quote di un tick, di un’ora, di ciò che è vivo', () => {
    const share = new TickShare();
    expect([1, 2, 3, 4].map(() => share.take('a', 1, 3))).toEqual([true, true, true, false]);
    expect(share.take('b', 1, 3)).toBe(true);
    expect(share.take('a', 2, 3)).toBe(true);
    // What costs more than the whole share is done once a tick, never twice.
    expect([share.take('c', 2, 3, 40), share.take('c', 2, 3, 1)]).toEqual([true, false]);
    const hour = new Lately(3600);
    hour.note('a', 10);
    hour.note('a', 20, 4);
    expect([hour.spent('a', 20), hour.spent('b', 20), hour.spent('a', 3610), hour.spent('a', 3620)]).toEqual([5, 0, 4, 0]);
    // A world gone back to before: what had not happened yet does not count.
    hour.note('a', 9000);
    expect(hour.spent('a', 100)).toBe(0);
    const made = new Made();
    const alive = new Set([1, 2, 3]);
    for (const id of alive) made.add('a', id);
    expect(made.room('a', 3, (id) => alive.has(id))).toBe(false);
    expect(made.room('b', 3, (id) => alive.has(id))).toBe(true);
    alive.delete(2);
    expect(made.room('a', 3, (id) => alive.has(id))).toBe(true);
  });

  it('le cose posate di un piano si leggono senza fidarsi', () => {
    const box = { x: -18, y: 0, side: 18 };
    const good = { n: 2, module: 'obj.chest', x: -3.5, y: 4.5, yaw: 1, by: 'mech.a', who: 'me' };
    expect(readPlacedThings([good, { ...good, n: 3, who: 5, yaw: 'su' }], box, 48)).toEqual([good, { n: 3, module: 'obj.chest', x: -3.5, y: 4.5, yaw: 0, by: 'mech.a' }]);
    const bad = [null, 7, [], { ...good, n: -1 }, { ...good, n: 1.5 }, { ...good, module: '../x' }, { ...good, module: '' }, { ...good, by: undefined }, { ...good, x: 0 }, { ...good, x: -18.1 }, { ...good, y: NaN }, { ...good, y: '4' }];
    expect(readPlacedThings(bad, box, 48)).toEqual([]);
    expect(readPlacedThings([good, good], box, 48)).toHaveLength(1);
    expect(readPlacedThings(Array.from({ length: 60 }, (_, n) => ({ ...good, n })), box, 48)).toHaveLength(48);
    for (const v of [undefined, null, {}, 'x', 5]) expect(readPlacedThings(v, box, 48)).toEqual([]);
  });
});

describe('chi impara una forma', () => {
  it('nessuno resta dentro ciò che un’azione appena imparata ha fatto di una cosa, quando la sua forma nuova è pronta', async () => {
    const { k } = await opened();
    const [at] = freeSpots(k, 'prova.cancello', 1);
    const gate = put(k, 'prova.cancello', at, 0);
    stand(k, at);
    // What `learnShape` leaves: the program of the thing with one more action, done on this one, its form still to run.
    const path = 'models/prova-cancello.xml';
    k.repo.write(path, k.files[path].replace('</sequence>', '  <action name="shut" label="Sbarra"><all><rule in="A" out="L"/></all></action>\n</sequence>'));
    k.applyFiles({ ...k.repo.working });
    form(k, gate).done = ['shut'];
    (k as unknown as { reshaped: Set<number> }).reshaped.add(gate);
    k.tick(DT);
    const fc = form(k, gate);
    await k.forms.wait(fc.model, fc.seed, fc.tint, fc.stratum);
    await pause(20);
    play(k, 0.1);
    expect(k.free(at.x, at.y, 0.3)).toBe(false);
    expect(walled(k)).toBe(false);
    expect((k as unknown as { reshaped: Set<number> }).reshaped.size).toBe(0);
  }, 60_000);
});
