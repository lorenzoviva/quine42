// T737 (ADR-0408), C15 of the chain of the scales: the vehicle on rails in a multiplayer game. The server moves the tram along its track;
// the tracks of every place go to the clients with the place (`ChunkView.track`, read without trusting them) and each mirror keeps its
// tram on them, carried on between two words of the server along the track, never off it. Anna drives from her client: her keys go to
// the server, her course turns the switch of the junction and the tram takes the wide arc; Bruno rides on its floor and is carried in his
// mirror without trembling. A switch turned is turned for everyone: the mirrors draw it so, and Bruno turns it by hand from his client.
import { describe, expect, it } from 'vitest';
import { Kernel } from '../src/kernel/kernel';
import { MemoryChunks } from '../src/kernel/chunks';
import { MockAiModels } from '../src/kernel/ai/mock';
import { memoryStore } from '../src/kernel/repo';
import { SWITCH_ACTION, readTrack, trackView } from '../src/kernel/track';
import { onDeck, turnBetween } from '../src/kernel/vehicle';
import { SessionServer } from '../src/session/server';
import type { ThinClient } from '../src/session/thin';
import { DT, ask, thin } from './fleet';
import { planAll } from './reti-luoghi-criteri';
import { TRAM, keyOf, railFiles, rideOf } from './tram-criteri';

/** The frames of the world and of its clients, the places loaded as they go. */
async function run(server: SessionServer, clients: ThinClient[], frames: number, each?: () => void) {
  for (let i = 0; i < frames; i++) {
    for (const c of clients) {
      c.k.tick(DT);
      c.frame(DT);
    }
    server.tick(DT);
    if (i % 10 === 0) await new Promise((r) => setTimeout(r, 0));
    each?.();
  }
}

/** A world born with the railway in a multiplayer game, the places of a ride planned, the tram at its start; Anna and Bruno each from a client of their own, aboard. */
async function tramFleet() {
  const base = railFiles(42);
  const cfg = JSON.parse(base['universe.json']);
  const files = { ...base, 'universe.json': JSON.stringify({ ...cfg, game: { mode: 'multiplayer', death: 3 } }, null, 2) };
  const k = await Kernel.boot({ files, store: memoryStore(), ai: new MockAiModels(), chunks: new MemoryChunks() });
  const ride = rideOf(k, 30, 30);
  if (!ride) throw new Error('nessuna corsa sul grafo');
  await planAll(k, ride.places);
  k.carpet()!.active = false;
  const server = new SessionServer(k);
  const anna = await thin(server, 'anna', 'Anna');
  const bruno = await thin(server, 'bruno', 'Bruno');
  const all = [anna, bruno];
  /** Puts a wanderer somewhere in the world (their carpet under them), as the world would: their client is told. */
  const put = async (id: string, x: number, y: number) => {
    k.as(id, () => {
      const p = k.wandererPos();
      delete p.z;
      Object.assign(k.carpet()!, { ox: x - p.x, oy: y - p.y });
    });
    k.tick(DT);
    k.bus.emit('wanderer:pushed', { id });
    await run(server, all, 6);
  };
  const first = ride.points[0];
  await put('anna', first.x + 0.5, first.y + 2.5);
  await put('bruno', first.x - 0.5, first.y + 2.5);
  for (let i = 0; i < 40 && ride.places.some(([cx, cy]) => Math.hypot(cx * 18 + 9 - first.x, cy * 18 + 9 - first.y) < 30 && k.chunks.get(`${cx},${cy}`)?.stage !== 'planned'); i++) await run(server, all, 10);
  const tram = k.spawnModuleEntity(k.modules.get(TRAM)!, first.x, first.y);
  k.ecs.get(tram, 'vehicle').heading = first.heading;
  const fc = k.ecs.get(tram, 'form');
  fc.yaw = first.heading;
  await k.forms.wait(fc.model, fc.seed, fc.tint);
  await run(server, all, 12);
  const tramIn = (c: ThinClient) => c.k.ecs.query('vehicle')[0];
  for (const t of all) {
    const f = t.k.ecs.get(tramIn(t), 'form');
    await t.k.forms.wait(f.model, f.seed, f.tint);
  }
  await run(server, all, 4);
  /** A wanderer beside the tram climbs aboard from the menu of their own client («Sali»). */
  const board = async (c: ThinClient, id: string, side: number) => {
    const pose = k.vehiclePose(tram)!;
    await put(id, pose.x + Math.cos(pose.heading) * side, pose.y - Math.sin(pose.heading) * side);
    await ask(server, all, c.k.perform(tramIn(c), 'board') as Promise<void>);
    await run(server, all, 6);
  };
  return { k, server, anna, bruno, all, ride, tram, tramIn, put, board };
}

describe('un tram sul binario, in molti (T737)', () => {
  it('i binari di ogni luogo arrivano ai client col luogo, e ciò che il filo porta si legge senza fidarsi', async () => {
    const { k, anna, bruno, ride } = await tramFleet();
    let places = 0, pieces = 0;
    for (const ch of k.chunks.values()) {
      if (!ch.track) continue;
      for (const c of [anna, bruno]) {
        const mine = c.k.chunks.get(ch.key);
        if (!mine) continue;
        expect(JSON.stringify(mine.track), ch.key).toBe(JSON.stringify(ch.track));
        places++;
        pieces += ch.track.pieces.length;
      }
    }
    expect(places).toBeGreaterThan(6);
    expect(pieces).toBeGreaterThan(20);
    // The switch of the ride is one in every mirror, as it lies by itself.
    for (const c of [anna, bruno]) expect(c.k.switchesNear(ride.sw.x, ride.sw.y, 0.5)).toEqual([{ key: ride.sw.key, x: ride.sw.x, y: ride.sw.y, state: 0, branches: ride.sw.branches.length }]);
    // What goes on the wire of a place is the pieces of its own sides and corners, in tiles from its first; read back it is the same.
    const ch = [...k.chunks.values()].find((c) => c.track && c.track.pieces.some((p) => p.arc))!;
    const view = trackView(ch.track, ch.cx, ch.cy, new Map([[ride.sw.key, 1]]))!;
    expect(view.p.every((p) => p.slice(1, 5).every((n) => typeof n === 'number' && n >= -18 && n <= 36))).toBe(true);
    expect(JSON.stringify(readTrack(JSON.parse(JSON.stringify(view)), 18, ch.cx, ch.cy).track)).toBe(JSON.stringify(ch.track));
  }, 900_000);

  it('Anna guida dal suo client per la curva ampia e lo scambio, Bruno viaggia sul pianale: il server muove, ogni specchio tiene il tram sul binario', async () => {
    const { k, server, anna, bruno, all, ride, tram, tramIn, board } = await tramFleet();
    await board(anna, 'anna', 1.4);
    await board(bruno, 'bruno', -1.4);
    expect(k.as('anna', () => k.aboard())).toBe(tram);
    expect(k.as('bruno', () => k.aboard())).toBe(tram);
    expect(anna.k.aboard()).toBe(tramIn(anna));
    expect(bruno.k.aboard()).toBe(tramIn(bruno));
    // The menu of the mirror says the controls and the brake of a tram.
    expect(anna.k.actionsFor(tramIn(anna)).map((o) => o.label)).toEqual(expect.arrayContaining(['Mettiti ai comandi', 'Togli il freno', 'Scendi']));
    await ask(server, all, anna.k.perform(tramIn(anna), 'helm') as Promise<void>);
    expect(k.ecs.get(tram, 'vehicle').helm).toBe('anna');
    await run(server, all, 6);
    expect(anna.k.atHelm()).toBe(tramIn(anna));
    expect(bruno.k.actionsFor(tramIn(bruno)).find((o) => o.id === 'helm')).toMatchObject({ enabled: false, reason: 'Ai comandi c’è già qualcuno.' });
    const corrections = bruno.session.corrections;
    const brunoOn = k.carriedOn(k.wandererAt('bruno')!.entity)!;
    const mine = (t: ThinClient) => {
      const at = t.k.wandererCarpet();
      return onDeck(t.k.vehiclePose(tramIn(t))!, at.x, at.y);
    };
    // What every frame is checked for: the server's tram on the track, each mirror's on it too and near the server's, Bruno on his floor.
    let off = 0, offMirror = 0, farthest = 0, askew = 0, drift = 0, sharpest = 0, onArc = 0, stride = 0;
    let last = bruno.k.vehiclePose(tramIn(bruno))!;
    let worst = '';
    const each = () => {
      const there = k.vehiclePose(tram)!;
      if (!ride.index.locate(there.x, there.y, { heading: there.heading, reach: 0.02, layer: 'ground' })) off++;
      if (k.railAt(tram)?.arc) onArc++;
      for (const c of all) {
        const here = c.k.vehiclePose(tramIn(c))!;
        if (!ride.index.locate(here.x, here.y, { heading: here.heading, reach: 0.02, layer: 'ground' })) offMirror++;
        if (Math.hypot(here.x - there.x, here.y - there.y) > farthest) worst = `${c === anna ? 'anna' : 'bruno'} a ${there.x.toFixed(2)},${there.y.toFixed(2)} v ${k.ecs.get(tram, 'vehicle').speed.toFixed(2)} arco ${!!k.railAt(tram)?.arc} specchio ${here.x.toFixed(2)},${here.y.toFixed(2)}`;
        farthest = Math.max(farthest, Math.hypot(here.x - there.x, here.y - there.y));
        askew = Math.max(askew, Math.abs(turnBetween(here.heading, there.heading)));
      }
      const now = bruno.k.vehiclePose(tramIn(bruno))!;
      sharpest = Math.max(sharpest, Math.abs(turnBetween(last.heading, now.heading)));
      stride = Math.max(stride, Math.hypot(now.x - last.x, now.y - last.y));
      last = now;
      const [lx, ly] = mine(bruno);
      drift = Math.max(drift, Math.hypot(lx - brunoOn.lx, ly - brunoOn.ly));
    };
    const sw = ride.sw;
    const pos = () => k.ecs.get(tram, 'pos') as { x: number; y: number };
    const h0 = ride.points[0].heading;
    const along = keyOf(Math.sin(h0), Math.cos(h0));
    anna.k.input.setHeld(along, true);
    for (let n = 0; n < 40 && Math.hypot(pos().x - sw.x, pos().y - sw.y) > 3; n++) await run(server, all, 30, each);
    anna.k.input.setHeld(along, false);
    expect(Math.hypot(pos().x - sw.x, pos().y - sw.y)).toBeLessThanOrEqual(3.2);
    // The course of the helmsman at the switch: the key of the way the arc leads.
    const [lx, ly] = ride.index.lead(sw, ride.branch);
    const turn = keyOf(lx, ly);
    const end = ride.points[ride.points.length - 1];
    anna.k.input.setHeld(turn, true);
    for (let n = 0; n < 80 && Math.hypot(pos().x - end.x, pos().y - end.y) > 1; n++) await run(server, all, 30, each);
    anna.k.input.setHeld(turn, false);
    expect(Math.hypot(pos().x - end.x, pos().y - end.y)).toBeLessThanOrEqual(1.2);
    await run(server, all, 150, each);
    expect(k.ecs.get(tram, 'vehicle').speed).toBe(0);
    // The server kept it on its track, through the arc; the switch turned to the branch the course asked, in every mirror too.
    expect(off).toBe(0);
    expect(onArc).toBeGreaterThan(100);
    expect(k.switchesNear(sw.x, sw.y, 0.5)[0].state).toBe(ride.branch);
    for (const c of all) expect(c.k.switchesNear(sw.x, sw.y, 0.5)[0].state).toBe(ride.branch);
    // Every mirror kept its tram on the track at every frame, near where the server had it, its bow along the track: never across a corner.
    expect(offMirror).toBe(0);
    expect(farthest, worst).toBeLessThan(0.5);
    expect(askew).toBeLessThan(0.15);
    expect(sharpest).toBeLessThan((4 / 6) * DT * 3);
    expect(stride).toBeLessThan(4 * DT * 2);
    // Bruno stood where he stood on its floor, carried and never thrown, without a correction.
    expect(drift).toBeLessThan(0.05);
    expect(bruno.session.corrections).toBe(corrections);
    const here = bruno.k.vehiclePose(tramIn(bruno))!, there = k.vehiclePose(tram)!;
    expect(Math.hypot(here.x - there.x, here.y - there.y)).toBeLessThan(0.05);
  }, 900_000);

  it('uno scambio si gira a mano da un client: lo gira il server, lo vedono tutti; non sotto le ruote, non da lontano, al ritmo delle porte', async () => {
    const { k, server, anna, bruno, all, ride, tram, put } = await tramFleet();
    const sw = ride.sw;
    const col = Math.floor(sw.x), row = Math.floor(sw.y);
    const stateIn = (kk: Kernel) => kk.switchesNear(sw.x, sw.y, 0.5)[0].state;
    await put('bruno', sw.x + 0.5, sw.y + 1.5);
    const option = () => bruno.k.tileMenu(col, row).options.find((o) => o.id === `t:${SWITCH_ACTION}`);
    expect(option()).toMatchObject({ enabled: true });
    expect(option()!.label).toMatch(/^Gira lo scambio verso /);
    await ask(server, all, bruno.k.performMenu(`t:${SWITCH_ACTION}`, -1, col, row));
    await run(server, all, 6);
    expect(stateIn(k)).toBe(1);
    expect(stateIn(bruno.k)).toBe(1);
    expect(stateIn(anna.k)).toBe(1);
    // Anna is far from it: the server does not let her turn it (the reach of a tile's action), whatever her client sends.
    const far = await ask(server, all, anna.session.act({ t: 'tile', col, row, action: SWITCH_ACTION }));
    expect(far).toMatchObject({ ok: false });
    expect(stateIn(k)).toBe(1);
    // The tram on it: it does not turn under its wheels.
    const before = ride.points[ride.toSwitch - 1];
    Object.assign(k.ecs.get(tram, 'pos'), { x: before.x, y: before.y });
    k.ecs.get(tram, 'vehicle').heading = before.heading;
    k.ecs.get(tram, 'form').yaw = before.heading;
    await run(server, all, 20);
    expect(option()).toMatchObject({ enabled: false, reason: 'Lo scambio è occupato: qualcosa ci sta sopra.' });
    const busy = await ask(server, all, bruno.session.act({ t: 'tile', col, row, action: SWITCH_ACTION }));
    expect(busy).toMatchObject({ ok: false });
    expect(stateIn(k)).toBe(1);
    // As many turns at once as doors (`LIMITS.doorBurst`): beyond, the server says to slow down, and nothing turns.
    Object.assign(k.ecs.get(tram, 'pos'), { x: ride.points[0].x, y: ride.points[0].y });
    k.ecs.get(tram, 'vehicle').heading = ride.points[0].heading;
    await run(server, all, 20);
    const asked = Array.from({ length: 12 }, () => bruno.session.act({ t: 'tile', col, row, action: SWITCH_ACTION }));
    await ask(server, all, Promise.all(asked));
    const answers = await Promise.all(asked);
    expect(answers.filter((a) => a.ok).length).toBeLessThanOrEqual(6);
    expect(answers.some((a) => !a.ok && /troppo in fretta/.test(JSON.stringify(a))), JSON.stringify(answers.slice(-3))).toBe(true);
  }, 900_000);
});
