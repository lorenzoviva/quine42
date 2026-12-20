// T741 (ADR-0401), C19 of the chain of docs/design/catena-delle-scale.md § 8.2 (§§ 6.1, 6.5; docs/design/reti-su-piu-blocchi.md § 6.4): the
// canals.
//   - a canal is level at the surface of the water it starts from (a river, the sea), as far as the land lets it dig: where it would cut
//     deeper than its kind digs it ends at the corner before, in its basin;
//   - a net of the ground that crosses it at a node passes over it on a high bridge (the whole seat of the canal, or its basin, under the deck),
//     if it builds viaducts; else on the ground at its level, as before;
//   - on a place: the basin (its water and its quays around it), the quays a level over the water (rule 10: one climbs out), the bollards;
//   - in a world: a boat sails a canal of four places under two bridges, and who is aboard steps off on the quay.
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { Kernel, type Chunk } from '../src/kernel/kernel';
import { memoryStore } from '../src/kernel/repo';
import { MemoryChunks } from '../src/kernel/chunks';
import { MockAiModels } from '../src/kernel/ai/mock';
import { LEVEL } from '../src/kernel/relief';
import { NO_WORK } from '../src/kernel/seatworks';
import { toWorld } from '../src/kernel/vehicle';
import { placeSeat } from '../src/kernel/netseat';
import { seatSpots } from '../src/kernel/netspots';
import { BASIN_HALF, BASIN_WATER, HIGH_CLEAR, QUAY_RISE, STRIPS, TILE_LAND, TILE_WATER, WORKS, WorldNets, readNet, type Border, type NetSource, type NetSpan } from '../src/kernel/worldnet';
import { wateredFiles } from './idrografia-mondo';
import { netsOf, planAll, withNets } from './reti-luoghi-criteri';
import { standAt } from './cala';

const S = 18;
const CANAL = { rank: 1, route: 'wards', section: 'canal', slope: 0, works: { earth: 4, bridge: 18 } };
const STREET = { rank: 2, route: 'grid', density: 'every', section: 'street', slope: 0.5, works: { earth: 4, bridge: 18, viaduct: 36 } };
const between = (a: readonly number[], b: readonly number[]): Border => (a[1] === b[1] ? { x: Math.min(a[0], b[0]), y: a[1], axis: 0 } : { x: a[0], y: Math.min(a[1], b[1]), axis: 1 });

// A river six tiles wide at level 4 down the column of places 6; the land at 5 west of it, and east of it rising a level every 24 tiles:
// the canal digs four levels at most, so it ends a little more than five places east of the river.
const RIVER = [6 * S + 5, 6 * S + 11];
const landLevel = (x: number) => (x < RIVER[0] ? 5 : 5 + Math.floor(Math.max(0, x - RIVER[1]) / 10));
const source: NetSource = {
  place: S,
  seaLevel: 0,
  level: (x) => (x >= RIVER[0] && x < RIVER[1] ? 4 : landLevel(x)),
  kind: (x) => (x >= RIVER[0] && x < RIVER[1] ? TILE_WATER : TILE_LAND),
  district: () => 'every',
};
const canal = readNet('net.canale', 'il canale', CANAL)!;
const street = readNet('net.via', 'la via', STREET)!;

/** The canal spans made in a rectangle of wards, with the borders of their routes. */
function canals(nets: WorldNets): Array<{ span: NetSpan; borders: Border[] }> {
  return nets
    .spansIn(-2, -2, 4, 4)
    .filter((s) => s.net === 'net.canale' && s.made)
    .map((span) => ({ span, borders: span.corners!.slice(1).map((c, k) => between(span.corners![k], c)) }));
}

describe('il canale nel grafo (T741)', () => {
  const alone = new WorldNets({ seed: 11, types: [canal], source });
  const both = new WorldNets({ seed: 11, types: [canal, street], source });

  it('al pelo del fiume finché il terreno lo lascia scavare; dove salirebbe oltre lo scavo finisce nell’angolo prima', () => {
    const made = canals(alone);
    expect(made.length).toBeGreaterThan(0);
    let ended = 0;
    for (const { span, borders } of made) {
      for (const b of borders) {
        const seat = alone.seatsOn(b).find((x) => x.net === 'net.canale')!;
        expect(seat, `${span.id} ${JSON.stringify(b)}`).toBeDefined();
        expect(new Set(seat.levels)).toEqual(new Set([4]));
        for (let t = 0; t < S; t++) {
          const x = b.axis === 0 ? b.x * S + t : b.x * S;
          // Never deeper than its kind digs.
          if (source.kind(x, 0) === TILE_LAND) expect(landLevel(x) - 4).toBeLessThanOrEqual(4);
          expect(['level', 'cutting']).toContain(WORKS[seat.works[t]]);
        }
      }
      // Where its route does not reach the node of its ward, the land beyond its last corner rises over what it digs.
      const last = span.corners![span.corners!.length - 1], first = span.corners![0];
      for (const [end, to] of [[first, span.from!], [last, span.to!]] as const) {
        if (end[0] === to[0] && end[1] === to[1]) continue;
        ended++;
        expect(landLevel(end[0] * S + S) - 4, `${span.id} ${end}`).toBeGreaterThan(4);
      }
    }
    expect(ended).toBeGreaterThan(0);
  });

  it('una via che incrocia il canale in un nodo lo passa su un ponte alto, l’impalcato due caselle sopra l’acqua sopra tutta la sua sede', () => {
    let high = 0;
    for (const { borders } of canals(both)) {
      const corners = new Set<string>();
      for (const b of borders) for (const c of b.axis === 0 ? [[b.x, b.y], [b.x + 1, b.y]] : [[b.x, b.y], [b.x, b.y + 1]]) corners.add(c.join(','));
      for (const key of corners) {
        const [x, y] = key.split(',').map(Number);
        const node = both.node(x, y)!;
        const water = node.arms.filter((a) => a.seat.net === 'net.canale');
        for (const a of node.arms.filter((a) => a.seat.net === 'net.via')) {
          // Along the street from the corner: the canal's seat (its basin where it ends there) under the deck.
          const span = water.length === 1 ? BASIN_HALF : 4;
          const first = a.side === 1 || a.side === 3;
          for (let k = 0; k < span; k++) {
            const t = first ? k : S - 1 - k;
            expect(WORKS[a.seat.works[t]], `${key} ${a.side} ${k}`).toBe('high');
            expect(a.seat.levels[t]).toBeGreaterThanOrEqual(4 + HIGH_CLEAR);
            high++;
          }
        }
      }
    }
    expect(high).toBeGreaterThan(0);
    // The canal is the same with the streets as without.
    expect(canals(both).map((c) => c.span.corners)).toEqual(canals(alone).map((c) => c.span.corners));
  });

  it('sul luogo: la darsena (l’acqua e le banchine attorno), le banchine un livello sopra l’acqua, la via che passa sopra, gli ormeggi', () => {
    let basins = 0, passes = 0, quays = 0, bollards = 0;
    for (const { span } of canals(both)) {
      const ends = [span.corners![0], span.corners![span.corners!.length - 1]];
      for (const [x, y] of ends) {
        const node = both.node(x, y)!;
        if (node.arms.filter((a) => a.seat.net === 'net.canale').length !== 1) continue;
        // The four places around the corner: the basin's square in each.
        for (const [cx, cy, east, south] of [[x - 1, y - 1, false, false], [x, y - 1, true, false], [x - 1, y, false, true], [x, y, true, true]] as const) {
          const seat = placeSeat(both, cx, cy);
          const g = seat.layers.ground!;
          const names = seat.nets;
          for (let v = 0; v < BASIN_HALF; v++)
            for (let u = 0; u < BASIN_HALF; u++) {
              const lx = east ? u : S - 1 - u, ly = south ? v : S - 1 - v, i = ly * S + lx;
              expect(names[g.net[i] - 1], `${cx},${cy} ${lx},${ly}`).toBe('net.canale');
              const wet = Math.max(u, v) < BASIN_WATER;
              expect(STRIPS[g.strip[i] - 1]).toBe(wet ? 'channel' : 'platform');
              expect(g.level[i]).toBe(wet ? 4 : 4 + QUAY_RISE);
            }
          basins++;
          passes += g.passes.filter((p) => WORKS[p.work] === 'high').length;
        }
      }
      // Its quays all along: a level over its water.
      for (let k = 0; k + 1 < span.corners!.length; k++) {
        const [cx, cy] = span.corners![k];
        const seat = placeSeat(both, cx, cy);
        const g = seat.layers.ground!;
        for (let i = 0; i < S * S; i++) {
          if (seat.nets[g.net[i] - 1] !== 'net.canale') continue;
          const strip = STRIPS[g.strip[i] - 1];
          if (strip === 'platform') (expect(g.level[i]).toBe(4 + QUAY_RISE), quays++);
          else expect(g.level[i]).toBe(4);
        }
        const held = new Set<number>(), strips = new Uint8Array(S * S), nodes = new Uint8Array(S * S), net = new Uint8Array(S * S);
        for (let i = 0; i < S * S; i++) if (g.net[i]) (held.add(i), (strips[i] = g.strip[i]), (nodes[i] = g.node[i]), (net[i] = g.net[i]));
        const closed = new Set([...held].filter((i) => STRIPS[strips[i] - 1] === 'channel'));
        const spots = seatSpots({ size: S, cx, cy, seed: 11, ground: { held, closed, strips, nodes, net, nets: seat.nets, bridges: [] }, rules: () => [{ spot: 'bollard', name: 'canal.bollard', every: 6 }], doors: [] });
        for (const s of spots) {
          expect(s.place).toBe('bollard');
          const c = s.tile % S, r = Math.floor(s.tile / S);
          expect(STRIPS[strips[(r + s.dy) * S + c + s.dx] - 1]).toBe('channel');
          bollards++;
        }
      }
    }
    expect(basins).toBeGreaterThan(0);
    expect(passes).toBeGreaterThan(0);
    expect(quays).toBeGreaterThan(0);
    expect(bollards).toBeGreaterThan(0);
  });
});

const BOAT = 'test.barca';
const mod = (id: string, name: string, net: object): Record<string, string> => ({ [`modules/${id}/manifest.json`]: JSON.stringify({ id, name, kind: 'data', version: '0.1.0', description: name, net }, null, 2) + '\n' });

describe('il canale in un mondo delle colline (T741)', () => {
  it('seme 1337: un canale di quattro luoghi dal fiume, una barca lo naviga sotto due ponti alti; chi è a bordo scende sulla banchina, chi nuota vi risale', async () => {
    // A hills world born with its rivers: the canal before the highroad, so the highroad crosses it on its high bridges; the test boat.
    const files = { ...withNets(wateredFiles('hills', 1337), ['net.road']), ...mod('net.canale', 'il canale', CANAL) };
    const index = JSON.parse(files['models/index.json']);
    index['barca-prova'] = { class: 'object', name: 'Barca di prova' };
    Object.assign(files, {
      'models/index.json': JSON.stringify(index, null, 1),
      'models/barca-prova.xml': readFileSync(new URL('./fixtures/barca-prova.xml', import.meta.url), 'utf8').split('\r').join(''),
      [`modules/${BOAT}/manifest.json`]: JSON.stringify({ id: BOAT, name: 'Barca', kind: 'entity', appearance: { glyph: 'B', color: '#8a5a2b', model: 'barca-prova', class: 'object' }, physics: { solid: true, radius: 0.5 }, vehicle: { medium: 'water', speed: 1.5, accel: 4, turn: 1, draught: 'shallow' } }),
    });
    const k = await Kernel.boot({ files, store: memoryStore(), ai: new MockAiModels(), chunks: new MemoryChunks() });
    // The span from the ward (0, -3) eastward: from its basin at (0, -10) along the row of borders y = -11, five places straight, to the river.
    const span = netsOf(k).span('net.canale', 0, -3, 0)!;
    expect(span.made).toBe(true);
    const straight = span.corners!.filter((c) => c[1] === -11);
    expect(straight.length - 1).toBeGreaterThanOrEqual(4);
    const places: Array<[number, number]> = [];
    for (let cy = -13; cy <= -9; cy++) for (let cx = -2; cx <= 7; cx++) places.push([cx, cy]);
    await planAll(k, places);
    expect(k.faults.list()).toEqual([]);
    const chunkAt = (x: number, y: number) => k.chunks.get(`${Math.floor(x / S)},${Math.floor(y / S)}`) as Chunk | undefined;
    const tileIn = (x: number, y: number) => (Math.floor(y) - Math.floor(y / S) * S) * S + (Math.floor(x) - Math.floor(x / S) * S);
    const deckAt = (x: number, y: number) => {
      const w = chunkAt(x, y)?.works;
      return w && w.deck[tileIn(x, y)] !== NO_WORK ? w.deck[tileIn(x, y)] : undefined;
    };
    const stripAt = (x: number, y: number) => {
      const ch = chunkAt(x, y), i = tileIn(x, y);
      return ch?.seat?.held.has(i) && ch.seat.strips[i] ? STRIPS[ch.seat.strips[i] - 1] : undefined;
    };
    // The canal on its places: its water four tiles wide along the border, its quays a level over it; the decks of the highroad over it.
    const y0 = -11 * S, water = Math.round(k.groundAt(8.5, y0 + 0.5) / LEVEL);
    // Away from the squares of its two turns.
    for (let x = straight[0][0] * S + BASIN_HALF; x < straight[straight.length - 1][0] * S - BASIN_HALF; x++) {
      for (const y of [y0 - 2, y0 - 1, y0, y0 + 1]) expect(stripAt(x, y), `${x},${y}`).toBe('channel');
      for (const y of [y0 - 4, y0 - 3, y0 + 2, y0 + 3]) {
        expect(stripAt(x, y), `${x},${y}`).toBe('platform');
        if (deckAt(x, y) === undefined) expect(Math.round(k.groundAt(x + 0.5, y + 0.5) / LEVEL), `${x},${y}`).toBe(water + QUAY_RISE);
      }
    }
    const bridges = new Set<number>();
    for (let x = straight[0][0] * S; x < straight[straight.length - 1][0] * S; x++) {
      const d = deckAt(x, y0);
      if (d === undefined) continue;
      expect(d).toBeGreaterThanOrEqual(water + HIGH_CLEAR);
      bridges.add(Math.round(x / S));
    }
    expect(bridges.size).toBeGreaterThanOrEqual(2);

    // The boat on the canal, the wanderer at its helm; the carpet off, its middle kept on the wanderer, the places loaded as it goes.
    k.carpet()!.active = false;
    const x0 = straight[0][0] * S + 8;
    standAt(k, x0 + 0.5, y0 - 3.5);
    const settle = async (n: number, each?: () => void) => {
      for (let i = 0; i < n; i++) {
        k.tick(1 / 60);
        if (i % 10 === 0) await new Promise((r) => setTimeout(r, 0));
        const w = k.wandererPos(), c = k.carpet()!;
        (c.ox += w.x), (c.oy += w.y), (w.x = 0), (w.y = 0);
        each?.();
      }
    };
    await settle(1);
    const boat = k.spawnModuleEntity(k.modules.get(BOAT)!, x0, y0);
    k.ecs.get(boat, 'vehicle').heading = Math.PI / 2;
    const fc = k.ecs.get(boat, 'form');
    fc.yaw = Math.PI / 2;
    await k.forms.wait(fc.model, fc.seed, fc.tint);
    await settle(1);
    const b = k.ecs.get(boat, 'pos');
    const [wx, wy] = toWorld(0, -0.75, Math.PI / 2);
    const { ox, oy } = k.offset();
    const p = k.wandererPos();
    delete p.z;
    Object.assign(p, { x: b.x + wx - ox, y: b.y + wy - oy });
    await settle(1);
    expect(k.aboard()).toBe(boat);
    await k.perform(boat, 'helm');
    expect(k.atHelm()).toBe(boat);
    // Eastward along the canal: under every bridge, never stopped, the wanderer aboard all along and never on a deck.
    const passed = new Set<number>(), end = straight[straight.length - 1][0] * S - 6;
    k.input.setHeld('right', true);
    for (let n = 0; n < 120 && k.ecs.get(boat, 'pos').x < end; n++)
      await settle(30, () => {
        const q = k.ecs.get(boat, 'pos');
        if (deckAt(q.x, q.y) !== undefined) passed.add(Math.round(Math.floor(q.x) / S));
        expect(k.ecs.get(boat, 'vehicle').bumped).toBeFalsy();
        expect(k.aboard()).toBe(boat);
        expect(k.wandererPos().z ?? 0).toBeLessThan((water + 4) * LEVEL);
      });
    k.input.setHeld('right', false);
    expect(k.ecs.get(boat, 'pos').x).toBeGreaterThanOrEqual(end);
    expect([...passed].sort()).toEqual([...bridges].sort());
    // Over the side: on the quay, a level over the water (rule 10), not swimming.
    k.leaveHelm(boat);
    await k.perform(boat, 'over');
    await settle(10);
    const off = k.wandererCarpet();
    expect(k.aboard()).toBeUndefined();
    expect(k.swimming()).toBe(false);
    expect(stripAt(off.x, off.y)).toBe('platform');
    expect(Math.round(k.groundAt(off.x, off.y) / LEVEL)).toBe(water + QUAY_RISE);
    // Who swims in the canal climbs out on the quay.
    standAt(k, x0 + 20.5, y0 + 0.5);
    await settle(5);
    expect(k.swimming()).toBe(true);
    k.input.setHeld('up', true);
    let climbed = false;
    for (let n = 0; n < 20 && !climbed; n++)
      await settle(10, () => {
        const c = k.wandererCarpet();
        if (stripAt(c.x, c.y) === 'platform' && !k.swimming()) climbed = true;
      });
    k.input.setHeld('up', false);
    expect(climbed).toBe(true);
  }, 600_000);
});
