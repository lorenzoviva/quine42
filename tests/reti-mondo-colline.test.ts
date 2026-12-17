// T729 (ADR-0387): the nets of the world on the rolling hills of the game, eight seeds (the criterion of docs/design/reti-su-piu-blocchi.md
// § 10.1, point 2, that lets the next task of the chain start): a world of nine by nine places composed in three orders is the same world,
// every tile of a seat goes on beyond its border, a body walks every span from the node of a ward to the next, no railway turns at an
// elbow. The ground is read through `Kernel.netSource`, as the game will read it; nothing of the universe changes. And on a world born with
// its hydrography: a seat crosses a river on a bridge, where the water fronts of its border are.
import { describe, expect, it } from 'vitest';
import { gates } from '../src/kernel/layout';
import { waterCrossings } from '../src/kernel/netseat';
import { WORKS, netTypes, type Border } from '../src/kernel/worldnet';
import { SEEDS, world } from './idrografia-criteri';
import { firstSheet, wateredWorld } from './idrografia-mondo';
import { worldCriteria } from './reti-mondo-criteri';

const KINDS = ['net.rail', 'net.road', 'net.street'];

describe('le reti del mondo sulle colline, otto semi', () => {
  it.each(SEEDS)('seme %i: tre ordini lo stesso mondo, le sedi continuano oltre i bordi, un corpo percorre ogni tratta, nessun gomito', async (seed) => {
    const k = await world('hills', seed);
    const before = JSON.stringify(k.repo.working);
    const places = k.chunks.size;
    const got = worldCriteria(k, seed, KINDS);
    expect(got.same).toBe(true);
    expect(got.edges.breaks).toEqual([]);
    expect(got.unwalked).toEqual([]);
    expect(got.unjoined).toEqual([]);
    expect(got.elbows).toEqual([]);
    expect(got.disagree).toEqual([]);
    // In the hills most of what is wanted is built: the spans whose wards have a node, three in four at least.
    const wanted = got.spans.filter((s) => s.from && s.to && s.net === 'net.road');
    expect(wanted.length).toBeGreaterThan(8);
    expect(wanted.filter((s) => s.made).length / wanted.length).toBeGreaterThanOrEqual(0.6);
    expect(got.edges.held).toBeGreaterThan(100);
    // Pure: the universe is as it was, no place was made, no fault raised.
    expect(JSON.stringify(k.repo.working)).toBe(before);
    expect(k.chunks.size).toBe(places);
    expect(k.faults.list()).toEqual([]);
    expect(netTypes(k.files)).toEqual([]);
  }, 240_000);

  it('in un mondo nato con l’idrografia una sede passa un fiume su un ponte, dove sono i fronti d’acqua del suo confine', async () => {
    const seed = 1337;
    const k = await wateredWorld('hills', seed);
    // The sheet of its waters first, as the world makes it before it lays a place: the nets read the ground with its rivers on it.
    expect(k.ensureHydroSheet(0, 0, 0)).toBeDefined();
    const got = worldCriteria(k, seed, ['net.road', 'net.street']);
    expect(got.same).toBe(true);
    expect(got.edges.breaks).toEqual([]);
    expect(got.unjoined).toEqual([]);
    const sheet = firstSheet(k);
    const S = got.nets.S;
    let fronts = 0, bridged = 0;
    for (let y = -4; y <= 5; y++)
      for (let x = -4; x <= 5; x++)
        for (const axis of [0, 1] as const) {
          const b: Border = { x, y, axis };
          const seat = got.nets.seatsOn(b).find((s) => s.level === 'ground');
          for (const front of waterCrossings(sheet, b, (cx, cy) => gates(cx, cy, S, seed))) {
            fronts++;
            if (!seat) continue;
            // The tiles of the front, as the kernel lays the river on the two places of the border: under the seat, a bridge over its water.
            for (let t = front.at; t < front.at + front.width; t++) {
              expect(WORKS[seat.works[t]], `${axis}:${x},${y} casella ${t}`).toBe('bridge');
              expect(seat.levels[t]).toBeGreaterThanOrEqual(front.level);
              bridged++;
            }
          }
        }
    expect(fronts).toBeGreaterThan(3);
    expect(bridged).toBeGreaterThan(0);
  }, 240_000);
});
