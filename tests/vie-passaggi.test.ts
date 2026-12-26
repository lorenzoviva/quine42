// T821: long routes via crossings (bridges, fords, footbridges) when direct A* exhausts ROUTE_NODES around a river bend,
// negative route caching so unreachable goals are not searched again at every step, advancing to the next routine commitment
// when no way exists, storey-aware HouseWays past interior staircases, and no phantom straight track between two different
// rail nets turning whole at the same corner.

import { describe, expect, it } from 'vitest';
import { bundledFiles } from '../src/kernel/bundle';
import { crossingCodes, fordTerrain, isCrossingTerrain } from '../src/kernel/crossings';
import { BODY_R } from '../src/kernel/forms';
import { Kernel } from '../src/kernel/kernel';
import { HouseWays, type Point } from '../src/kernel/npc/houses';
import { findRoute, ROUTE_NEAR, ROUTE_NODES } from '../src/kernel/npc/route';
import { memoryStore } from '../src/kernel/repo';
import { placeTrack } from '../src/kernel/track';
import type { FileMap, Manifest } from '../src/kernel/types';
import type { Border, BorderSeat, NetNode, NetsView, Section } from '../src/kernel/worldnet';
import { DT, steady } from './world';

const STEP_DT = 1 / 20;
const DAY = Kernel.DAY_SECONDS;
const at = (n: number, phase: 'morning' | 'day' | 'evening' | 'night') => (n + { morning: 0, day: 0.12, evening: 0.42, night: 0.58 }[phase] - 0.12) * DAY + 1;

const VILLAGER_MANIFEST: Manifest = {
  id: 'npc.viandante-t821',
  name: 'Tessitrice del ponte',
  kind: 'entity',
  version: '0.1.0',
  origin: 'genesi',
  description: 'Una tessitrice senza programma di mestiere.',
  appearance: { model: 'contadina', glyph: 'T', color: '#e8c07a', class: 'person', look: 'una donna con uno scialle' },
  physics: { solid: false, radius: 0.22, pushable: false, mass: 75, friction: 1, speed: 1.8 },
  components: { wander: { dx: 0, dy: 0, t: 0, speed: 1.8 }, mind: { mode: 'wander', mood: 'tranquillo' } },
  interaction: { type: 'talk' },
  persona: 'Tessitrice del ponte.',
};

function hydroFiles(extra: FileMap = {}): FileMap {
  const cfg = JSON.parse(bundledFiles['universe.json']);
  cfg.nature = { ...cfg.nature, hydro: true };
  cfg.ai = { ...cfg.ai, maxModels: 0 };
  return {
    ...bundledFiles,
    'universe.json': JSON.stringify(cfg, null, 2) + '\n',
    ...extra,
  };
}

/**
 * Sets up a 5×5 loaded world (`cx, cy in -2..2`, tiles `-36..53 × -36..53`) split horizontally by a 3-tile river (`y = 20..22`).
 * The north bank (`y in -35..19`) has 88 × 55 = 4840 walkable tiles (> ROUTE_NODES = 4000), so direct A* from `(-28, 18)` to
 * `(-28, 24)` exhausts `ROUTE_NODES` before ever reaching a crossing placed far east at `x = 48`.
 */
async function riverBendWorld(crossing: 'none' | 'bridge' | 'ford') {
  const k = await Kernel.boot({ files: hydroFiles(), store: memoryStore(), ai: steady() });
  const S = k.config.chunkSize;
  const riverY0 = 20, riverY1 = 22;
  const crossX = 48;
  const minX = -2 * S, maxX = 3 * S - 1, minY = -2 * S, maxY = 3 * S - 1;
  const fordCode = Object.entries(k.palette).find(([, t]) => isCrossingTerrain(t) && t.id === 'ford')?.[0] ?? crossingCodes(k.palette)!.ford;
  if (!k.palette[fordCode]) (k.palette as Record<string, unknown>)[fordCode] = fordTerrain();

  for (let cy = -2; cy <= 2; cy++) {
    for (let cx = -2; cx <= 2; cx++) {
      await k.planAhead(cx, cy);
      const ch = k.chunks.get(`${cx},${cy}`)!;
      const tiles = new Array<string>(S * S).fill('g');
      const bridges: number[] = [];
      for (let r = 0; r < S; r++) {
        const wy = cy * S + r;
        for (let c = 0; c < S; c++) {
          const wx = cx * S + c;
          const idx = r * S + c;
          // Seal the outer rim of the 5×5 arena so A* cannot slip off into unloaded chunks.
          if (wx === minX || wx === maxX || wy === minY || wy === maxY) {
            tiles[idx] = 'r';
            continue;
          }
          if (wy < riverY0 || wy > riverY1) continue;
          if (crossing === 'bridge' && wx >= crossX && wx <= crossX + 1) {
            tiles[idx] = 'p';
            bridges.push(idx);
          } else if (crossing === 'ford' && wx >= crossX && wx <= crossX + 1) {
            tiles[idx] = fordCode;
          } else {
            tiles[idx] = 'w';
          }
        }
      }
      ch.tiles = tiles.join('');
      ch.lots = [];
      ch.ramps = undefined;
      ch.pins = undefined;
      ch.works = undefined;
      ch.seat = bridges.length
        ? { codes: new Map(), held: new Set(bridges), closed: new Set(), pins: {}, gates: [undefined, undefined, undefined, undefined], fronts: [false, false, false, false], ways: 0, bridges, strips: new Uint8Array(S * S), nodes: new Uint8Array(S * S), net: new Uint8Array(S * S), nets: [] }
        : undefined;
      ch.version++;
    }
  }
  for (const id of k.ecs.query('chunk')) k.ecs.destroy(id);
  (k as any).rebuildSolids();
  k.npc.forgetWays();
  return { k, start: { x: -28.5, y: 18.5 }, goal: { x: -28.5, y: 24.5 }, crossX, riverY0, riverY1, fordCode };
}

/** Walks step-by-step using `k.npc.routeStep` and returns whether it reached `goal`. */
function walkTo(k: Kernel, from: { x: number; y: number }, goal: { x: number; y: number }, maxSteps = 600): { reached: boolean; x: number; y: number; steps: number } {
  let x = from.x, y = from.y;
  for (let i = 0; i < maxSteps; i++) {
    const next = k.npc.routeStep(x, y, goal.x, goal.y, BODY_R);
    if (!next) return { reached: false, x, y, steps: i };
    const d = Math.hypot(next.x - x, next.y - y);
    if (d > 1e-6) {
      const step = Math.min(0.45, d);
      x += ((next.x - x) / d) * step;
      y += ((next.y - y) / d) * step;
    }
    if (Math.hypot(goal.x - x, goal.y - y) < 1.3) return { reached: true, x, y, steps: i + 1 };
  }
  return { reached: false, x, y, steps: maxSteps };
}

describe('T821 — I passaggi come tappe attorno a un’ansa del fiume', () => {
  it('un’ansa con un ponte: A* diretto finisce i nodi, ma routeStep passa dal ponte e arriva sull’altra riva', async () => {
    const { k, start, goal } = await riverBendWorld('bridge');
    // Direct A* alone genuinely exhausts ROUTE_NODES without reaching the far bank.
    const direct = findRoute(
      [Math.floor(start.x), Math.floor(start.y)],
      [Math.floor(goal.x), Math.floor(goal.y)],
      (c, r) => k.freeAsWay(c + 0.5, r + 0.5, BODY_R),
      undefined,
      ROUTE_NEAR,
      ROUTE_NODES,
    );
    expect(direct).toBeUndefined();

    const first = k.npc.routeStep(start.x, start.y, goal.x, goal.y, BODY_R);
    expect(first).toBeDefined();
    const afterFirst = k.npc.routeStats();
    expect(afterFirst.crossingTries).toBeGreaterThanOrEqual(1);
    expect(afterFirst.crossingWins).toBeGreaterThanOrEqual(1);

    // Querying the exact same route a second time hits the cache with 0 new searches and 0 new nodes.
    const second = k.npc.routeStep(start.x, start.y, goal.x, goal.y, BODY_R);
    expect(second).toEqual(first);
    const afterSecond = k.npc.routeStats();
    expect(afterSecond.searches).toBe(afterFirst.searches);
    expect(afterSecond.nodes).toBe(afterFirst.nodes);
    expect(afterSecond.hits).toBeGreaterThan(afterFirst.hits);

    // Walking all the way across the bridge to the far bank reuses the stitched cached path almost every step.
    const res = walkTo(k, start, goal);
    expect(res.reached).toBe(true);
    const afterWalk = k.npc.routeStats();
    expect(afterWalk.hits).toBeGreaterThan(100);
    expect(afterWalk.searches).toBeLessThanOrEqual(afterFirst.searches + 6);
  }, 60_000);

  it('un’ansa con un guado: routeStep passa dal guado e arriva sull’altra riva', async () => {
    const { k, start, goal } = await riverBendWorld('ford');
    const direct = findRoute(
      [Math.floor(start.x), Math.floor(start.y)],
      [Math.floor(goal.x), Math.floor(goal.y)],
      (c, r) => k.freeAsWay(c + 0.5, r + 0.5, BODY_R),
      undefined,
      ROUTE_NEAR,
      ROUTE_NODES,
    );
    expect(direct).toBeUndefined();

    const res = walkTo(k, start, goal);
    expect(res.reached).toBe(true);
    expect(k.npc.routeStats().crossingWins).toBeGreaterThanOrEqual(1);
  }, 60_000);

  it('un’ansa senza passaggi: fallisce, e la stessa via chiesta due volte (anche da accanto) non ricerca più nodi', async () => {
    const { k, start, goal, crossX, riverY0, riverY1, fordCode } = await riverBendWorld('none');
    expect(k.npc.routeStep(start.x, start.y, goal.x, goal.y, BODY_R)).toBeUndefined();
    const after1 = k.npc.routeStats();
    expect(after1.searches).toBe(1);
    expect(after1.nodes).toBe(ROUTE_NODES);

    // Exact same start tile: negative cache hit, 0 new searches, 0 new nodes.
    expect(k.npc.routeStep(start.x, start.y, goal.x, goal.y, BODY_R)).toBeUndefined();
    const after2 = k.npc.routeStats();
    expect(after2.searches).toBe(after1.searches);
    expect(after2.nodes).toBe(after1.nodes);
    expect(after2.negHits).toBe(after1.negHits + 1);

    // Nearby tile on the same bank (walking while lost): still hits failed-area negative cache, 0 new searches/nodes.
    expect(k.npc.routeStep(start.x + 2, start.y - 1, goal.x, goal.y, BODY_R)).toBeUndefined();
    const after3 = k.npc.routeStats();
    expect(after3.searches).toBe(after1.searches);
    expect(after3.nodes).toBe(after1.nodes);
    expect(after3.negHits).toBe(after2.negHits + 1);

    // Once a ford is laid on the river (`setTile` calls `forgetWays`), the negative cache clears and the way is found.
    for (let y = riverY0; y <= riverY1; y++) k.setTile(crossX, y, fordCode);
    const afterBridge = k.npc.routeStep(start.x, start.y, goal.x, goal.y, BODY_R);
    expect(afterBridge).toBeDefined();
  }, 60_000);
});

describe('T821 — Chi non ha una via passa al prossimo impegno della giornata', () => {
  it('con una meta irraggiungibile l’abitante salta all’impegno successivo invece di restare fermo sulla riva', async () => {
    const { k, start, goal } = await riverBendWorld('none');
    k.time = at(2, 'day');
    const chKey = k.chunkAt(start.x, start.y)!.key;
    const id = k.spawnModuleEntity(k.modules.get('npc.villager')!, start.x, start.y, chKey)!;
    const reachable = { x: start.x + 4, y: start.y };
    k.ecs.set(id, 'identity', {
      name: 'Bice',
      persona: '',
      look: '',
      carrying: [],
      wearing: [],
      job: 'tessitrice',
      routine: [
        { when: 'day', does: 'va al mulino oltre il fiume', where: 'work', activity: 'work' },
        { when: 'evening', does: 'chiacchiera in piazza', where: 'square', activity: 'chat' },
      ],
    });
    const places = (k.npc as any).places;
    places.placeFor = (_id: number, _who: unknown, where: string) => (where === 'work' ? goal : where === 'square' ? reachable : undefined);

    let arrived = false;
    for (let t = 0; t < 40; t += STEP_DT) {
      k.tick(STEP_DT);
      const act = k.ecs.get(id, 'activity');
      if (act?.kind === 'chat' && act.still === true) {
        arrived = true;
        break;
      }
    }
    expect(arrived).toBe(true);
    const p = k.ecs.get(id, 'pos');
    expect(Math.hypot(p.x - reachable.x, p.y - reachable.y)).toBeLessThan(2);
    // And did not re-search the unreachable goal endlessly.
    expect(k.npc.routeStats().searches).toBeLessThanOrEqual(4);
  }, 60_000);
});

describe('T821 — HouseWays su più piani (scala interna che non taglia il piano terra)', () => {
  it('una scala al secondo piano sopra il corridoio non impedisce di raggiungere la stanza a piano terra', () => {
    // 6×6 house centered at (10, 10), south door at x=10, y=13.
    // A staircase climbs east→west from y=11.5 to y=10.0 along x=10.5 (z: 0.88 → 2.88), reaching the upper floor over x=9.5..10.5, y=10.0
    // where an upper wall blocks x=11.0, while on the ground floor (z=0.88) a flat corridor goes through x=9.0..12.0 at y=10.0 into the east room!
    const box = { key: 'fucina-due-piani', x: 10, y: 10, half: 3 };
    const wall = (x: number, y: number, z: number) => {
      if (x < 7.2 || x > 12.8 || y < 7.2 || y > 12.8) return false;
      const outer = x < 7.6 || x > 12.4 || y < 7.6 || y > 12.4;
      if (outer) return !(y > 12.2 && Math.abs(x - 10) <= 0.4 && z < 1.5);
      // Ground-floor partition at x=11 with doorway at y=10.0
      if (Math.abs(x - 11) < 0.25) {
        if (z < 1.5) return Math.abs(y - 10) > 0.35;
        return true; // Solid wall on upper floor!
      }
      // Interior pillar on ground floor at y=11, x=9.7..10.3 forcing ground path left around x=9.0 while stair climbs directly up at x=10.5
      if (z < 1.5 && Math.abs(y - 11) < 0.35 && x > 9.4 && x < 10.8) return true;
      return false;
    };
    const floor = (x: number, y: number, z: number | undefined): number => {
      if (x < 7.2 || x > 12.8 || y < 7.2 || y > 12.8) return 0.75;
      // Stair column at x=10.5, y=10.25..11.5 climbs from 0.88 to 2.88
      if (Math.abs(x - 10.5) < 0.2 && y >= 10.1 && y <= 11.6) {
        const stairZ = 0.88 + Math.max(0, Math.min(4, Math.round((11.5 - y) / 0.25))) * 0.5;
        if (z !== undefined && Math.abs(stairZ - z) <= 0.55) return stairZ;
      }
      // Upper floor slab at z=2.88 over central hallway y=9.75..10.25, x=9.5..10.75
      if (z !== undefined && z >= 2.3 && y >= 9.6 && y <= 10.4 && x >= 9.4 && x <= 10.8) return 2.88;
      return 0.88;
    };
    const free = (x: number, y: number, z: number | undefined): boolean => {
      const fz = floor(x, y, z);
      if (z !== undefined && Math.abs(fz - z) > 0.55) return false;
      return !wall(x, y, fz);
    };
    const clear = (a: Point, b: Point) => {
      const n = Math.max(1, Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) / 0.1));
      let z = a.z;
      for (let i = 0; i <= n; i++) {
        const px = a.x + ((b.x - a.x) * i) / n, py = a.y + ((b.y - a.y) * i) / n;
        if (!free(px, py, z)) return false;
        z = floor(px, py, z);
      }
      return true;
    };
    const ways = new HouseWays(box, { free, floor });
    // East room ground-floor point (11.75, 10.0) MUST find a way out on the ground floor!
    const out = ways.out(11.75, 10.0, clear, 0.88);
    expect(out).toBeDefined();
    expect(out!.length).toBeGreaterThan(5);
    expect(ways.holds(out!.at(-1)!.x, out!.at(-1)!.y)).toBe(false);
  });
});

describe('T821 — Nessun rettilineo fantasma fra due reti su rotaia diverse che svoltano allo stesso angolo', () => {
  it('due reti diverse (tram e ferrovia) che svoltano ciascuna intera sul proprio arco non producono un rettilineo attraverso l’angolo', () => {
    const S = 18;
    const railSec: Section = [{ strip: 'track', width: 2 }];
    const seat = (net: string, b: Border, lv: number): BorderSeat => ({
      net,
      level: 'ground',
      line: `${net}:0`,
      border: b,
      section: railSec,
      half: 1,
      levels: new Int16Array(S).fill(lv),
      works: new Uint8Array(S),
      pinned: [true, true],
    });
    const west = seat('net.tram', { x: -1, y: 0, axis: 0 }, 3);
    const north = seat('net.tram', { x: 0, y: -1, axis: 1 }, 3);
    const east = seat('net.rail', { x: 0, y: 0, axis: 0 }, 4);
    const south = seat('net.rail', { x: 0, y: 0, axis: 1 }, 4);
    const corner: NetNode = {
      x: 0,
      y: 0,
      arms: [
        { side: 0, seat: west },
        { side: 1, seat: east },
        { side: 2, seat: north },
        { side: 3, seat: south },
      ],
      curves: [
        { net: 'net.tram', radius: 6, cx: -1, cy: -1, ox: -6, oy: -6, arms: [0, 2] },
        { net: 'net.rail', radius: 6, cx: 0, cy: 0, ox: 6, oy: 6, arms: [1, 3] },
      ],
    };
    const nets: NetsView = {
      S,
      seatsOn: (b) => {
        if (b.axis === 0 && b.x === -1 && b.y === 0) return [west];
        if (b.axis === 1 && b.x === 0 && b.y === -1) return [north];
        if (b.axis === 0 && b.x === 0 && b.y === 0) return [east];
        if (b.axis === 1 && b.x === 0 && b.y === 0) return [south];
        return [];
      },
      node: (nx, ny) => (nx === 0 && ny === 0 ? corner : undefined),
    };
    const track = placeTrack(nets, -1, -1);
    expect(track).toBeDefined();
    // Should contain the tram arc (-6,0)↔(0,-6), NOT a phantom straight from (-6,0) to (0,0) connecting tram to rail!
    expect(track!.pieces.some((p) => p.arc && p.x0 === -6 && p.y0 === 0 && p.x1 === 0 && p.y1 === -6)).toBe(true);
    expect(track!.pieces.some((p) => !p.arc && ((p.x0 === -6 && p.y0 === 0 && p.x1 === 0 && p.y1 === 0) || (p.x0 === 0 && p.y0 === -6 && p.x1 === 0 && p.y1 === 0)))).toBe(false);
  });
});
