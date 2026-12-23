// T737 (ADR-0410), C15 of the chain of the scales: the track of the rails as a path of one dimension, pure (src/kernel/track.ts) on the
// graph of the nets (src/kernel/worldnet.ts). Every piece is a straight along a border or a quarter of a circle of radius six at least
// (never an elbow); at every vertex the track goes on with the same tangent; the pieces lie on the rails the places lay; a made span of
// the railway is one path from node to node; where three or four borders of the railway meet there are the arcs that join them and the
// switches where they leave the track that goes on; what goes to a thin client reads back the same, and what is not a track reads as none.
import { describe, expect, it } from 'vitest';
import { NET_PROOF_SEEDS, proofSource } from '../src/kernel/netproof';
import { placeSeat } from '../src/kernel/netseat';
import { SignedNets, signOf } from '../src/kernel/netsign';
import { NO_LEVEL, TRACK_LIMITS, TrackIndex, arcPiece, centredTrack, headingOf, placeTrack, pointAt, project, readSwitches, readTrack, readVertex, straightPiece, trackView, tracksOf, type TrackPiece } from '../src/kernel/track';
import { NET_LIMITS, SECTIONS, STRIPS, WorldNets, readNet, type NetSpan } from '../src/kernel/worldnet';
import { referenceTypes } from './reti-mondo-criteri';

const R = 5;
const square = (r = R): Array<[number, number]> => {
  const out: Array<[number, number]> = [];
  for (let y = -r * 4; y < (r + 1) * 4; y++) for (let x = -r * 4; x < (r + 1) * 4; x++) out.push([x, y]);
  return out;
};

/** The pieces a piece goes on into through one of its vertices: those on the other side of it. */
function nextOf(index: TrackIndex, p: TrackPiece, forward: boolean): Array<{ p: TrackPiece; forward: boolean }> {
  const vertex = forward ? p.to : p.from, side = forward ? p.toSide : p.fromSide;
  const out: Array<{ p: TrackPiece; forward: boolean }> = [];
  for (const q of index.pieces.values()) {
    if (q.id === p.id) continue;
    if (q.from === vertex && q.fromSide !== side) out.push({ p: q, forward: true });
    if (q.to === vertex && q.toSide !== side) out.push({ p: q, forward: false });
  }
  return out;
}

/** Whether the track leads from a piece to another, going on through the vertices (never back at one). */
function leads(index: TrackIndex, from: TrackPiece, to: TrackPiece): boolean {
  for (const start of [true, false]) {
    const seen = new Set<string>([`${from.id}|${start}`]);
    const queue = [{ p: from, forward: start }];
    for (let q = 0; q < queue.length; q++) {
      if (queue[q].p.id === to.id) return true;
      for (const n of nextOf(index, queue[q].p, queue[q].forward)) {
        const key = `${n.p.id}|${n.forward}`;
        if (!seen.has(key)) (seen.add(key), queue.push(n));
      }
    }
  }
  return false;
}

describe('il binario come percorso a una dimensione', () => {
  it('una sezione porta il binario se le due caselle accanto al confine sono rotaie', () => {
    expect(centredTrack(SECTIONS.railway)).toBe(true);
    expect(centredTrack(SECTIONS.tramway)).toBe(true);
    expect(centredTrack(SECTIONS.station)).toBe(true);
    expect(centredTrack(SECTIONS.subway)).toBe(true);
    expect(centredTrack(SECTIONS.street)).toBe(false);
    expect(centredTrack(SECTIONS.canal)).toBe(false);
    // Two tracks beside a platform: no rail on the border, no path (the double track comes later).
    expect(centredTrack([{ strip: 'track', width: 2 }, { strip: 'platform', width: 2 }, { strip: 'track', width: 2 }])).toBe(false);
  });

  it('un rettilineo e un arco: i punti, la tangente, la proiezione', () => {
    const s = straightPiece('ground', 30, 18, 12, 18, [7])!;
    expect([s.x0, s.x1, s.len]).toEqual([12, 30, 18]);
    expect(pointAt(s, 4)).toMatchObject({ x: 16, y: 18, tx: 1, ty: 0, level: 7 });
    expect(project(s, 20.3, 18.9)).toMatchObject({ s: expect.closeTo(8.3, 6), d: expect.closeTo(0.9, 6) });
    expect(straightPiece('ground', 0, 0, 3, 3, [1])).toBeUndefined();
    expect(straightPiece('ground', 0, 0, 0, 0, [1])).toBeUndefined();
    expect(straightPiece('ground', 0, 0, 4, 0, [1, 2])).toBeUndefined();
    // From the west arm of the corner (36, 36) to its south arm, radius 6: tangent to the border along x at (30, 36), along y at (36, 42).
    const a = arcPiece('ground', 30, 36, 36, 42, 30, 42, 3)!;
    expect(a.len).toBeCloseTo(3 * Math.PI, 9);
    const p0 = pointAt(a, 0), p1 = pointAt(a, a.len), mid = pointAt(a, a.len / 2);
    expect([p0.x, p0.y, p0.tx, p0.ty].map((v) => Math.round(v * 1e6) / 1e6)).toEqual([30, 36, 1, 0]);
    expect([p1.x, p1.y, p1.tx, p1.ty].map((v) => Math.round(v * 1e6) / 1e6 + 0)).toEqual([36, 42, 0, 1]);
    expect(Math.hypot(mid.x - 30, mid.y - 42)).toBeCloseTo(6, 9);
    expect(project(a, mid.x + 0.2, mid.y - 0.2).s).toBeCloseTo(a.len / 2, 6);
    expect(headingOf(p0.tx, p0.ty)).toBeCloseTo(Math.PI / 2, 9);
    // It lies east of the point it leaves and north of the point it reaches: the track goes on on the other side of each.
    expect([a.fromSide, a.toSide]).toEqual([1, 0]);
    expect(arcPiece('ground', 30, 36, 36, 42, 31, 42, 3)).toBeUndefined();
  });

  for (const relief of ['hills', 'terraces'] as const)
    it(`sul rilievo «${relief}»: nessun gomito, tangente continua, i pezzi sulle rotaie posate, ogni tratta un percorso, gli scambi nei nodi`, () => {
      let arcs = 0, switches = 0, walked = 0, threeWay = 0;
      for (const seed of NET_PROOF_SEEDS.slice(0, relief === 'hills' ? 3 : 2)) {
        const nets = new WorldNets({ seed, types: referenceTypes(['net.rail', 'net.road', 'net.street']), source: proofSource(relief, seed) });
        const places = square();
        const index = tracksOf(nets, places);
        expect(index.size).toBeGreaterThan(0);
        const S = nets.S;
        const seats = new Map<string, ReturnType<typeof placeSeat>>();
        const seatAt = (x: number, y: number) => {
          const cx = Math.floor(x / S), cy = Math.floor(y / S), key = `${cx},${cy}`;
          let seat = seats.get(key);
          if (!seat) seats.set(key, (seat = placeSeat(nets, cx, cy)));
          const g = seat.layers.ground;
          const i = (Math.floor(y) - cy * S) * S + (Math.floor(x) - cx * S);
          // The seat that holds the tile, and one that passes over it or under it there (a railway in its tunnel under a street).
          const out = g?.net[i] ? [{ strip: STRIPS[g.strip[i] - 1] as string, level: g.level[i] }] : [];
          for (const p of g?.passes ?? []) if (p.i === i) out.push({ strip: p.strip, level: p.level });
          return out;
        };
        for (const p of index.pieces.values()) {
          if (p.layer !== 'ground') continue;
          // A straight along a line of the lattice, or a quarter of a circle of the radius of a rail at least.
          if (p.arc) {
            arcs++;
            expect(p.arc.r).toBeGreaterThanOrEqual(NET_LIMITS.rail);
            expect(Math.abs(p.arc.da)).toBeCloseTo(Math.PI / 2, 9);
          } else expect(p.x0 === p.x1 || p.y0 === p.y1).toBe(true);
          // On the rails the places lay: beside every point of a straight, on either hand, a tile of track at its level; under every point
          // of an arc (its rails are the tiles whose middle lies within a tile of its line).
          for (let s = 0.25; s < p.len; s += 0.5) {
            const t = pointAt(p, s);
            for (const hand of p.arc ? [0] : [-0.45, 0.45]) {
              const tiles = seatAt(t.x - t.ty * hand, t.y + t.tx * hand).filter((c) => c.strip === 'track');
              expect(tiles.length, `${p.id} a ${s}: ${t.x.toFixed(2)},${t.y.toFixed(2)}`).toBeGreaterThan(0);
              if (t.level !== NO_LEVEL) expect(tiles.map((c) => c.level)).toContain(t.level);
            }
          }
          // Where it goes on, it goes on with the same tangent.
          for (const forward of [true, false]) {
            const here = pointAt(p, forward ? p.len : 0);
            const out = forward ? [here.tx, here.ty] : [-here.tx, -here.ty];
            for (const n of nextOf(index, p, forward)) {
              const there = pointAt(n.p, n.forward ? 0 : n.p.len);
              expect([there.x, there.y].map((v) => Math.round(v * 1e6))).toEqual([here.x, here.y].map((v) => Math.round(v * 1e6)));
              const into = n.forward ? [there.tx, there.ty] : [-there.tx, -there.ty];
              expect(out[0] * into[0] + out[1] * into[1], `${p.id} → ${n.p.id}`).toBeCloseTo(1, 6);
            }
          }
        }
        // A made span of the railway whose route lies in the square: one path from its first border to its last.
        const inside = (s: NetSpan) => s.corners!.every(([x, y]) => x > -R * 4 && y > -R * 4 && x < (R + 1) * 4 - 1 && y < (R + 1) * 4 - 1);
        for (const span of nets.spansIn(-R, -R, R, R).filter((s) => s.net === 'net.rail' && s.made && inside(s))) {
          const c = span.corners!, n = c.length - 1;
          const pieceOn = (a: readonly [number, number], b: readonly [number, number]) => {
            const mx = ((a[0] + b[0]) / 2) * S, my = ((a[1] + b[1]) / 2) * S;
            return index.pieces.get(index.locate(mx, my, { layer: 'ground', reach: 0.01 })?.piece ?? '');
          };
          const first = pieceOn(c[0], c[1]), last = pieceOn(c[n - 1], c[n]);
          expect(first, `${span.id}: nessun binario sul primo confine`).toBeDefined();
          expect(last, `${span.id}: nessun binario sull'ultimo confine`).toBeDefined();
          expect(leads(index, first!, last!), `${span.id}: il binario non porta da un nodo all'altro`).toBe(true);
          walked++;
        }
        // The switches: at a vertex of a node where three or four borders of the railway meet, two or three ways that lead apart.
        for (const sw of index.switches()) {
          switches++;
          expect(sw.branches.length).toBeGreaterThanOrEqual(2);
          expect(sw.branches.length).toBeLessThanOrEqual(3);
          if (sw.branches.length === 3) threeWay++;
          const ways = sw.branches.map((_, k) => index.lead(sw, k));
          for (let a = 0; a < ways.length; a++) for (let b = a + 1; b < ways.length; b++) expect(ways[a][0] * ways[b][0] + ways[a][1] * ways[b][1]).toBeLessThan(0.5);
          // The straight comes first, when the track goes on through the node.
          expect(sw.branches.slice(1).every((p) => !!p.arc)).toBe(true);
          const node = nets.node(Math.round(sw.x / S), Math.round(sw.y / S))!;
          expect(node.arms.filter((a) => a.seat.level === 'ground' && centredTrack(a.seat.section)).length).toBeGreaterThanOrEqual(3);
        }
      }
      expect(arcs).toBeGreaterThan(6);
      expect(walked).toBeGreaterThan(4);
      expect(switches).toBeGreaterThan(2);
      void threeWay;
    });

  it('un luogo riletto dalla sua firma ha gli stessi pezzi del grafo, e ciò che va sul filo si rilegge uguale', () => {
    const seed = NET_PROOF_SEEDS[0];
    const nets = new WorldNets({ seed, types: referenceTypes(['net.rail', 'net.road', 'net.street']), source: proofSource('hills', seed) });
    let seen = 0, withSwitch = 0;
    const all = tracksOf(nets, square(3));
    const states = new Map(all.switches().map((sw, k) => [sw.key, 1 + (k % (sw.branches.length - 1 || 1))]));
    for (const [cx, cy] of square(3)) {
      const fresh = placeTrack(nets, cx, cy);
      const signed = placeTrack(new SignedNets(nets.S, cx, cy, signOf(nets, cx, cy)), cx, cy);
      expect(JSON.stringify(signed)).toBe(JSON.stringify(fresh));
      if (!fresh) continue;
      seen++;
      const wire = JSON.parse(JSON.stringify(trackView(fresh, cx, cy, states)));
      const back = readTrack(wire, nets.S, cx, cy);
      expect(JSON.stringify(back.track)).toBe(JSON.stringify(fresh));
      for (const [key, state] of back.states) (withSwitch++, expect(states.get(key)).toBe(state));
    }
    expect(seen).toBeGreaterThan(10);
    expect(withSwitch).toBeGreaterThan(0);
  });

  it('ciò che non è un binario si legge come niente (regola 7)', () => {
    const S = 18;
    for (const bad of [undefined, null, 7, 'binario', [], {}, { p: 'x' }, { p: [[0, 0, 0, 0, 0, '1']] }, { p: [[0, 0, 0, 5, 5, '1']] }, { p: [[9, 0, 0, 18, 0, '1']] }, { p: [[1, 0, 0, 1e9, 0, '1']] }, { p: [[1, 0, 0, 18, 0, '1*7']] }, { p: [[1, 0, 0, 18, 0, '99999']] }, { p: [[1, 0, 0, 6, 6, '1', 1, 6]] }, { p: [[1, 0, 0, 18, 0, {}]] }])
      expect(readTrack(bad, S, 0, 0).track, JSON.stringify(bad)).toBeUndefined();
    const ok = readTrack({ p: [[1, 0, 0, 18, 0, '4*18'], [1, 0, 0, 0, 18, '4'], 'x', [1, 12, 0, 18, 6, '4', 12, 6]], s: [[12, 0, 0, 1, 1], [12, 0, 0, 1, 9], [3, 3, 0, 1, 1], 'y'] }, S, 2, -1);
    expect(ok.track!.pieces.map((p) => p.id)).toEqual(['s1:36,-18:54,-18', 's1:36,-18:36,0', 'a1:48,-18:54,-12']);
    // Only a vertex of its own pieces, and a small index.
    expect(ok.states).toEqual([['1:48,-18:0', 1]]);
    expect(readTrack({ p: Array.from({ length: 5000 }, (_, k) => [1, 0, k % 18, 18, k % 18, '4']) }, S, 0, 0).track!.pieces.length).toBeLessThanOrEqual(TRACK_LIMITS.pieces);
    expect([...readSwitches({ '1:48,-18:0': 2, '1:48,-18:1': 0, 'x': 1, '1:1,1:0': 9, '9:1,1:0': 1 })]).toEqual([['1:48,-18:0', 2]]);
    expect(readSwitches('niente').size).toBe(0);
    expect(readVertex('1:48,-18:0')).toEqual({ layer: 'ground', x: 48, y: -18, axis: 0 });
    expect(readVertex('1:48,-18:2')).toBeUndefined();
  });

  it('un passo lungo il binario: per i vertici, lo scambio decide il ramo, dove il binario finisce ci si ferma', () => {
    // A node at (36, 36) with the west, the east and the south arm, radius 6: the straight through it and the two arcs to the south.
    const pieces = [
      straightPiece('ground', 18, 36, 30, 36, [5])!,
      straightPiece('ground', 30, 36, 36, 36, [5])!,
      straightPiece('ground', 36, 36, 42, 36, [5])!,
      straightPiece('ground', 42, 36, 54, 36, [5])!,
      straightPiece('ground', 36, 42, 36, 54, [5])!,
      arcPiece('ground', 30, 36, 36, 42, 30, 42, 5)!,
      arcPiece('ground', 42, 36, 36, 42, 42, 42, 5)!,
    ];
    const index = new TrackIndex([{ size: 18, pieces }]);
    const sws = index.switches();
    expect(sws.map((s) => [s.key, s.branches.length])).toEqual(expect.arrayContaining([['1:30,36:0', 2], ['1:42,36:0', 2], ['1:36,42:1', 2]]));
    expect(sws.length).toBe(3);
    const west = index.switchAt('1:30,36:0')!;
    expect(west.branches.map((p) => !!p.arc)).toEqual([false, true]);
    expect(index.lead(west, 0).map((v) => Math.round(v) + 0)).toEqual([1, 0]);
    expect(index.lead(west, 1).map((v) => Math.round(v) + 0)).toEqual([0, 1]);
    const at = index.locate(20, 36.2, { heading: Math.PI / 2 })!;
    expect(at).toMatchObject({ piece: 's1:18,36:30,36', fwd: true });
    // Straight on: through the node to the east arm.
    const straight = index.move(at, 30, () => 0);
    expect(straight.passed).toEqual(['1:30,36:0']);
    expect(index.pose(straight.at)).toMatchObject({ x: expect.closeTo(50, 6), y: 36, heading: expect.closeTo(Math.PI / 2, 9) });
    // Onto the arc: tangent all the way, then down the south arm, the bow where it goes.
    const turned = index.move(at, 10 + 3 * Math.PI + 4, () => 1);
    const pose = index.pose(turned.at)!;
    expect([pose.x, pose.y].map((v) => Math.round(v * 1e6) / 1e6)).toEqual([36, 46]);
    expect(Math.abs(pose.heading)).toBeCloseTo(0, 9);
    const half = index.pose(index.move(at, 10 + 1.5 * Math.PI, () => 1).at)!;
    expect(Math.hypot(half.x - 30, half.y - 42)).toBeCloseTo(6, 9);
    expect(half.heading).toBeCloseTo(Math.PI / 4, 9);
    // Back from the south: the switch of the south arm decides west or east; coming out of a branch one passes whatever the other is set to.
    const south = index.locate(36, 50, { heading: Math.PI })!;
    const toWest = index.move(south, 8 + 3 * Math.PI + 5, () => 0);
    expect(toWest.passed).toEqual(['1:36,42:1']);
    expect(index.pose(toWest.at)).toMatchObject({ x: expect.closeTo(25, 6), y: expect.closeTo(36, 6) });
    const toEast = index.move(south, 8 + 3 * Math.PI + 5, () => 1);
    expect(index.pose(toEast.at)).toMatchObject({ x: expect.closeTo(47, 6), y: expect.closeTo(36, 6) });
    // Astern the bow keeps looking where it looked.
    const back = index.move(at, -1.5, () => 0);
    expect(index.pose(back.at)).toMatchObject({ x: expect.closeTo(18.5, 6), heading: expect.closeTo(Math.PI / 2, 9) });
    // The track ends: the step ends there.
    const end = index.move(at, -50, () => 0);
    expect(end.end).toBe(true);
    expect(index.pose(end.at)).toMatchObject({ x: 18, y: 36 });
    // The ways a look ahead finds: the straight and the arc from the west, nothing but the track behind.
    const ways = index.leads(at, true, 14 + 3 * Math.PI).map((w) => w.map((v) => Math.round(v) + 0));
    expect(ways).toEqual(expect.arrayContaining([[1, 0], [0, 1]]));
    expect(index.leads(at, false, 4).map((w) => w.map((v) => Math.round(v) + 0))).toEqual([[-1, 0]]);
    // At the crossing of two tracks the one that runs the vehicle's way is its own.
    const cross = new TrackIndex([{ size: 18, pieces: [straightPiece('ground', 18, 36, 54, 36, [5])!, straightPiece('ground', 36, 18, 36, 54, [5])!] }]);
    expect(cross.locate(36.02, 36.01, { heading: 0 })!.piece).toBe('s1:36,18:36,54');
    expect(cross.locate(36.02, 36.01, { heading: Math.PI / 2 })!.piece).toBe('s1:18,36:54,36');
    expect(cross.switches()).toEqual([]);
    expect(cross.locate(80, 80)).toBeUndefined();
  });

  it('un tipo coi binari dice il suo raggio, e solo a terra i suoi nodi si raccordano', () => {
    expect(readNet('net.tram', 'tram', { rank: 3, route: 'grid', section: 'tramway', slope: 0.5 })!.radius).toBe(NET_LIMITS.rail);
  });
});
