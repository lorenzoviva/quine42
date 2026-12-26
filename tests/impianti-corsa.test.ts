// T806: regression tests for the three T781 hippodrome race defects reported by T803 (docs/catture/T803/README.md):
//   1. Unloading any far place outside the track leaves the 4 runners alone (`checks` as userdata or table); unloading a track place
//      removes them, reloading restores 4 (never 8), and `day:phase` recovers them if the track is loaded with no runners.
//   2. Loading the track places in any order (all 24 permutations for a small 2x2 ring, 50 random orders for the 3x3 hippodrome)
//      never produces a backtracking/repeated-tile ring, and always starts the race once the full track is loaded.
//   3. Two full laps across 8 seeds (and mid-race reload): every runner on sand at every sample, never two closer than 0.5 tiles,
//      never reversing along the track, starting staggered along the track and spaced evenly across lanes.
//   4. Multiplayer with two ThinClients: when one wanderer leaves far away and unloads remote places, the other still sees all 4 runners.
//   5. The same checks on a read-only copy of `aurora` in `lab/out/aurora-t806/` when present.
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { bundledFiles } from '../src/kernel/bundle';
import { Kernel, type Chunk } from '../src/kernel/kernel';
import { memoryStore } from '../src/kernel/repo';
import { MemoryChunks } from '../src/kernel/chunks';
import { MockAiModels } from '../src/kernel/ai/mock';
import { readBound } from '../src/kernel/precinct';
import { prepareUniverse } from '../src/kernel/universes';
import { fakeLink } from '../src/session/protocol';
import { SessionServer } from '../src/session/server';
import { SessionClient } from '../src/session/client';
import { ThinClient } from '../src/session/thin';
import type { FileMap } from '../src/kernel/types';

const S = 18;
const AURORA_COPY = path.resolve(__dirname, '..', 'lab', 'out', 'aurora-t806');

function worldOf(setting: string, seed = 4242, more: FileMap = {}): FileMap {
  const cfg = JSON.parse(bundledFiles['universe.json']);
  return {
    ...bundledFiles,
    'universe.json': JSON.stringify({ ...cfg, seed, setting, complexes: true, ai: { ...cfg.ai, maxModels: 0 } }, null, 2) + '\n',
    ...more,
  };
}

const boot = (files: FileMap, chunks = new MemoryChunks(), seed?: FileMap) =>
  Kernel.boot({ files, seed, store: memoryStore(), ai: new MockAiModels(), chunks });

const placesOf = (b: { x: number; y: number; w: number; h: number }): Array<[number, number]> => {
  const out: Array<[number, number]> = [];
  for (let j = 0; j < b.h; j++) for (let i = 0; i < b.w; i++) out.push([b.x + i, b.y + j]);
  return out;
};

const runnersIn = (k: Kernel) => k.ecs.query('module', 'pos').filter((e) => k.ecs.get(e, 'module')?.id === 'npc.cavallo');

/** Whether a runner is on its race: when it is run it walks back to its stall, off the sand (T831). */
const racing = (k: Kernel, e: number): boolean => k.ecs.get(e, 'track_runner')?.running === true;

const keepNear = (k: Kernel, x: number, y: number) => {
  const c = k.carpet()!;
  c.active = false;
  const p = k.wandererPos();
  Object.assign(c, { ox: x - p.x, oy: y - p.y });
};

const unloadOf = (k: Kernel) => (k as unknown as { unloadChunk(ch: Chunk): void }).unloadChunk.bind(k);

const happenedOf = (k: Kernel) => (k as unknown as { happened(name: string, data: Record<string, unknown>): void }).happened.bind(k);

const ridesOf = (k: Kernel) =>
  (k as unknown as { rides: Map<number, { path: Array<[number, number]>; lane: number; speed: number; laps: number }> }).rides;

const tileCodeAt = (k: Kernel, x: number, y: number): string => {
  const cx = Math.floor(x / S), cy = Math.floor(y / S);
  const ch = k.chunks.get(`${cx},${cy}`) as Chunk | undefined;
  if (!ch) return '';
  return ch.tiles[(Math.floor(y) - cy * S) * S + (Math.floor(x) - cx * S)] ?? '';
};

/** Deterministic Fisher-Yates shuffle (mulberry32). */
function shuffled<T>(items: readonly T[], seed: number): T[] {
  const a = [...items];
  let s = seed >>> 0;
  const next = () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(next() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** All permutations of a small list (Heap's algorithm). */
function permutations<T>(items: readonly T[]): T[][] {
  const a = [...items];
  const out: T[][] = [[...a]];
  const c = new Array<number>(a.length).fill(0);
  let i = 0;
  while (i < a.length) {
    if (c[i] < i) {
      const j = i % 2 === 0 ? 0 : c[i];
      [a[j], a[i]] = [a[i], a[j]];
      out.push([...a]);
      c[i]++;
      i = 0;
    } else {
      c[i] = 0;
      i++;
    }
  }
  return out;
}

/** Asserts that every active ride path in `k` is closed, repeats no tile, and spans all four sides around `(mx, my)`. */
function assertSimpleRingRides(k: Kernel, mx: number, my: number, expectedCount = 4): void {
  const horses = runnersIn(k);
  expect(horses).toHaveLength(expectedCount);
  const rides = ridesOf(k);
  for (const id of horses) {
    const r = rides.get(id);
    expect(r, `ride attiva per corridore ${id}`).toBeDefined();
    const pts = r!.path;
    expect(pts.length).toBeGreaterThanOrEqual(8);
    expect(pts[0]).toEqual(pts[pts.length - 1]);
    // No repeated tile among the open loop vertices; visits all four quadrants and winds once (+2π) around (mx, my).
    const seen = new Set<string>();
    let hasSW = false, hasNW = false, hasNE = false, hasSE = false;
    let sweep = 0;
    for (let i = 0; i < pts.length - 1; i++) {
      const [px, py] = pts[i];
      const key = `${px},${py}`;
      expect(seen.has(key), `casella ripetuta ${key} nell'anello`).toBe(false);
      seen.add(key);
      if (px < mx && py > my) hasSW = true;
      if (px < mx && py < my) hasNW = true;
      if (px > mx && py < my) hasNE = true;
      if (px > mx && py > my) hasSE = true;
      const [nx, ny] = pts[i + 1];
      let da = Math.atan2(ny - my, nx - mx) - Math.atan2(py - my, px - mx);
      if (da > Math.PI) da -= 2 * Math.PI;
      else if (da < -Math.PI) da += 2 * Math.PI;
      sweep += da;
    }
    expect([hasSW, hasNW, hasNE, hasSE], 'tutti e quattro i lati/quadranti toccati').toEqual([true, true, true, true]);
    expect(Math.abs(sweep - 2 * Math.PI), `giro chiuso attorno al centro (sweep=${sweep.toFixed(2)})`).toBeLessThan(0.25);
  }
}

/** Runs two full laps and checks sand, pairwise separation >= 0.5, forward-only angular progress and 2 full turns. */
function runTwoLapsAndCheck(
  k: Kernel,
  hip: { x: number; y: number; w: number; h: number },
  label: string,
): { minPairDist: number; turns: number[] } {
  const horses = runnersIn(k);
  expect(horses, label).toHaveLength(4);
  for (const e of horses) expect(k.ecs.get(e, 'activity'), label).toEqual({ kind: 'run', still: false });

  const mx = (hip.x + hip.w / 2) * S;
  const my = (hip.y + hip.h / 2) * S;
  const prevPos = horses.map((e) => ({ ...(k.ecs.get(e, 'pos') as { x: number; y: number }) }));
  const prevAng = prevPos.map((p) => Math.atan2(p.y - my, p.x - mx));
  const swept = horses.map(() => 0);
  const seenPlaces = horses.map(() => new Set<string>());
  let minPairDist = Infinity;

  const checkFrame = (step: number) => {
    const cur = horses.map((e) => k.ecs.get(e, 'pos') as { x: number; y: number });
    for (let i = 0; i < cur.length; i++) {
      if (!racing(k, horses[i])) continue;
      const p = cur[i];
      expect(tileCodeAt(k, p.x, p.y), `${label} corridore ${i} fuori sabbia a (${p.x.toFixed(2)},${p.y.toFixed(2)}) passo ${step}`).toBe('s');
      seenPlaces[i].add(`${Math.floor(p.x / S) - hip.x},${Math.floor(p.y / S) - hip.y}`);
      if (step > 0) {
        const move = Math.hypot(p.x - prevPos[i].x, p.y - prevPos[i].y);
        const ang = Math.atan2(p.y - my, p.x - mx);
        let da = ang - prevAng[i];
        if (da > Math.PI) da -= 2 * Math.PI;
        else if (da < -Math.PI) da += 2 * Math.PI;
        if (move > 0.02) {
          // Track goes S -> W -> N -> E -> S (+da in screen coords): never turns back.
          expect(da, `${label} corridore ${i} torna indietro al passo ${step} (da=${da.toFixed(4)})`).toBeGreaterThan(-0.02);
        }
        swept[i] += da;
        prevPos[i] = { x: p.x, y: p.y };
        prevAng[i] = ang;
      }
    }
    for (let i = 0; i < cur.length; i++) {
      for (let j = i + 1; j < cur.length; j++) {
        if (!racing(k, horses[i]) || !racing(k, horses[j])) continue;
        const d = Math.hypot(cur[i].x - cur[j].x, cur[i].y - cur[j].y);
        if (d < minPairDist) minPairDist = d;
        expect(d, `${label} corridori ${i} e ${j} troppo vicini (${d.toFixed(3)} caselle) al passo ${step}`).toBeGreaterThanOrEqual(0.5);
      }
    }
  };

  checkFrame(0);
  let allStopped = false;
  for (let step = 1; step <= 2200 && !allStopped; step++) {
    k.tick(0.05);
    checkFrame(step);
    if (step > 40 && horses.every((e) => !racing(k, e))) allStopped = true;
  }
  expect(allStopped, `${label} corsa finita entro i passi`).toBe(true);
  const turns = swept.map((a) => a / (2 * Math.PI));
  for (let i = 0; i < horses.length; i++) {
    expect(seenPlaces[i].size, `${label} corridore ${i} su tutti gli 8 luoghi`).toBe(8);
    expect(turns[i], `${label} corridore ${i} due giri interi (${turns[i].toFixed(2)})`).toBeGreaterThan(1.9);
  }
  expect(k.faults.list(), label).toEqual([]);
  return { minPairDist, turns };
}

/** Reads a universe directory in read-only mode (no `.git`, upgrades from seed via `prepareUniverse`). */
function loadUniverseCopy(dir: string): { files: FileMap; chunks: MemoryChunks } {
  const raw: FileMap = {};
  const walk = (rel: string) => {
    const abs = rel ? path.join(dir, rel) : dir;
    for (const name of readdirSync(abs)) {
      if (name === '.git' || name === 'maps') continue;
      const r = rel ? `${rel}/${name}` : name;
      const st = statSync(path.join(dir, r));
      if (st.isDirectory()) walk(r);
      else raw[r] = readFileSync(path.join(dir, r), 'utf8');
    }
  };
  walk('');
  const prepared = prepareUniverse(raw, bundledFiles);
  const chunks = new MemoryChunks();
  const mapsDir = path.join(dir, 'maps');
  if (existsSync(mapsDir)) {
    for (const f of readdirSync(mapsDir)) {
      const m = /^(.+)_(-?\d+)_(-?\d+)\.json$/.exec(f);
      if (!m) continue;
      const head = m[1].split('_');
      const key = `${head.slice(0, -2).join('_')}:${head[head.length - 2]}:${head[head.length - 1]}:${m[2]},${m[3]}`;
      const rec = JSON.parse(readFileSync(path.join(mapsDir, f), 'utf8'));
      chunks.save(key, rec.plan ? rec : { plan: rec });
    }
  }
  return { files: prepared.files, chunks };
}

describe("la corsa dell'ippodromo (T806)", () => {
  it('un luogo lontano che si scarica lascia i quattro corridori; uno della pista li toglie, e al ritorno o a day:phase ripartono quattro e non otto', async () => {
    const chunks = new MemoryChunks();
    const k = await boot(worldOf('aurora', 1337), chunks);
    await k.planAhead(0, 0);
    const hip = readBound(k.files)[0];
    const places = placesOf(hip);
    for (const [cx, cy] of places) await k.planAhead(cx, cy);
    keepNear(k, (hip.x + 1.5) * S, (hip.y + 1.5) * S);
    k.tick(0.05);
    const initialIds = runnersIn(k);
    expect(initialIds).toHaveLength(4);

    // 1. Far place unloaded (direct event, exact T803 repro): all 4 runners stay untouched.
    happenedOf(k)('place:left', { place: '50,50', x: 900, y: 900 });
    k.tick(0.05);
    expect(runnersIn(k)).toEqual(initialIds);
    for (const e of initialIds) expect(k.ecs.get(e, 'activity')).toEqual({ kind: 'run', still: false });

    // 2. Real loaded place outside the track unloaded: all 4 runners still stay untouched.
    await k.planAhead(hip.x - 1, hip.y);
    k.tick(0.05);
    const farChunk = k.chunks.get(`${hip.x - 1},${hip.y}`) as Chunk;
    expect(farChunk).toBeDefined();
    unloadOf(k)(farChunk);
    k.tick(0.05);
    expect(runnersIn(k)).toEqual(initialIds);

    // 3. A place of the track itself unloads: all 4 runners are removed.
    const trackPlace = places[0];
    unloadOf(k)(k.chunks.get(`${trackPlace[0]},${trackPlace[1]}`) as Chunk);
    k.tick(0.05);
    expect(runnersIn(k)).toHaveLength(0);

    // 4. Reloading that track place restores exactly 4 runners, never 8.
    await k.planAhead(trackPlace[0], trackPlace[1]);
    k.tick(0.05);
    expect(runnersIn(k)).toHaveLength(4);
    for (const e of runnersIn(k)) expect(k.ecs.get(e, 'activity')).toEqual({ kind: 'run', still: false });

    // 5. Even if runners are gone while the track stays loaded (no further `place:loaded`), `day:phase` restores 4 runners
    //    — both from the saved hint and when no hint exists (probing around `world.wanderers()`).
    for (const e of runnersIn(k)) k.ecs.destroy(e);
    expect(runnersIn(k)).toHaveLength(0);
    (k as unknown as { time: number }).time = 180;
    k.tick(0.05);
    k.tick(0.05);
    expect(runnersIn(k)).toHaveLength(4);
    for (const e of runnersIn(k)) expect(k.ecs.get(e, 'activity')).toEqual({ kind: 'run', still: false });

    // Without saved hint either: clearing the module store still lets `day:phase` find the track around the wanderer.
    for (const e of runnersIn(k)) k.ecs.destroy(e);
    k.stores.set('world.precinct-service', 'hint:ippodromo', undefined);
    (k as unknown as { time: number }).time = 276; // night phase starts at f = 0.58 -> t = 0.46 * 600 = 276s
    k.tick(0.05);
    k.tick(0.05);
    expect(runnersIn(k)).toHaveLength(4);
    // At night they stand in the stables (T831).
    for (const e of runnersIn(k)) expect(k.ecs.get(e, 'activity')).toEqual({ kind: 'stand', still: true });
    expect(k.faults.list()).toEqual([]);
  }, 120_000);

  it('i luoghi della pista caricati in ogni ordine: tutti i 24 giri su una pista 2×2 e 50 ordini a caso su quella vera 3×3', async () => {
    // Part A: small 2x2 ring (4 places -> all 4! = 24 permutations).
    const smallXml = [
      '<sequence values="APBCEXTR" symmetry="()">',
      '  <all in="P" out="T"/>',
      '  <all in="TBT" out="*R*" symmetry="(xy)"/>',
      '</sequence>',
    ].join('\n');
    const man = JSON.parse(bundledFiles['modules/world.precincts/manifest.json']);
    const hipSpec = man.precincts.find((p: { id: string }) => p.id === 'ippodromo');
    hipSpec.footprint = [2, 2];
    hipSpec.places = { T: { part: 'yard', tile: 'g' } };
    hipSpec.seat.letters = 'TR';
    hipSpec.premises = { ring: true, length: 40, lots: 0 };
    const smallFiles = worldOf('aurora', 4242, {
      'modules/world.precincts/manifest.json': JSON.stringify(man, null, 2) + '\n',
      'modules/world.precincts/precincts/ippodromo.xml': smallXml,
    });
    const smallChunks = new MemoryChunks();
    const kSmall = await boot(smallFiles, smallChunks);
    await kSmall.planAhead(0, 0);
    const smallHip = readBound(kSmall.files).find((b) => b.id === 'ippodromo')!;
    expect([smallHip.w, smallHip.h]).toEqual([2, 2]);
    const smallPlaces = placesOf(smallHip);
    for (const [cx, cy] of smallPlaces) await kSmall.planAhead(cx, cy);
    // Keep wanderer far from the track during controlled chunk-by-chunk loading so `updateChunks` never auto-loads or evicts track places.
    kSmall.carpet()!.active = false;
    kSmall.wandererPos().x = 1e6;
    const unloadSmall = unloadOf(kSmall);
    const smx = (smallHip.x + 1) * S;
    const smy = (smallHip.y + 1) * S;

    const all24 = permutations(smallPlaces);
    expect(all24).toHaveLength(24);
    for (let pi = 0; pi < all24.length; pi++) {
      const order = all24[pi];
      for (const [cx, cy] of smallPlaces) {
        const ch = kSmall.chunks.get(`${cx},${cy}`) as Chunk | undefined;
        if (ch) unloadSmall(ch);
      }
      (kSmall as unknown as { time: number }).time = 0;
      kSmall.tick(0.05);
      expect(runnersIn(kSmall), `2x2 perm ${pi} dopo scarico`).toHaveLength(0);

      for (let i = 0; i < order.length; i++) {
        (kSmall as unknown as { time: number }).time = 0;
        await kSmall.planAhead(order[i][0], order[i][1]);
        kSmall.tick(0.05);
        if (i < order.length - 1) {
          expect(runnersIn(kSmall), `2x2 perm ${pi} passo ${i + 1}/4 incompleto`).toHaveLength(0);
        } else {
          assertSimpleRingRides(kSmall, smx, smy, 4);
        }
      }
    }
    expect(kSmall.faults.list()).toEqual([]);

    // Part B: real 3x3 hippodrome (8 track places -> 50 random permutations).
    const chunks = new MemoryChunks();
    const k = await boot(worldOf('aurora', 1337), chunks);
    await k.planAhead(0, 0);
    const hip = readBound(k.files)[0];
    const all9 = placesOf(hip);
    for (const [cx, cy] of all9) await k.planAhead(cx, cy);
    const track8 = all9.filter((_, idx) => idx !== 4);
    k.carpet()!.active = false;
    k.wandererPos().x = 1e6;
    const unload = unloadOf(k);
    const mx = Math.floor(((hip.x + hip.x + hip.w) * S) / 2);
    const my = Math.floor(((hip.y + hip.y + hip.h) * S) / 2);

    for (let trial = 1; trial <= 50; trial++) {
      const order = shuffled(track8, 80600 + trial);
      for (const [cx, cy] of track8) {
        const ch = k.chunks.get(`${cx},${cy}`) as Chunk | undefined;
        if (ch) unload(ch);
      }
      (k as unknown as { time: number }).time = 0;
      k.tick(0.05);
      expect(runnersIn(k), `3x3 prova ${trial} dopo scarico`).toHaveLength(0);

      for (let i = 0; i < order.length; i++) {
        (k as unknown as { time: number }).time = 0;
        await k.planAhead(order[i][0], order[i][1]);
        k.tick(0.05);
        if (i < order.length - 1) {
          expect(runnersIn(k), `3x3 prova ${trial} passo ${i + 1}/8 incompleto`).toHaveLength(0);
        } else {
          assertSimpleRingRides(k, mx, my, 4);
        }
      }
    }
    expect(k.faults.list()).toEqual([]);
  }, 180_000);

  it('due giri interi su 8 semi: tutti sulla sabbia, mai due a meno di 0,5 caselle, mai indietro; vale anche dopo una ricarica', async () => {
    const seeds = [4242, 1, 7, 99, 1337, 2026, 7777, 99999];
    for (const seed of seeds) {
      const chunks = new MemoryChunks();
      const k = await boot(worldOf('aurora', seed), chunks);
      await k.planAhead(0, 0);
      const hip = readBound(k.files)[0];
      for (const [cx, cy] of placesOf(hip)) await k.planAhead(cx, cy);
      keepNear(k, (hip.x + 1.5) * S, (hip.y + 1.5) * S);
      k.tick(0.05);

      // Check initial lanes are distinct and evenly spaced, and runners start staggered (~0.6 tiles apart along the north straight, before the stables: T831).
      const byK = [...runnersIn(k)].sort((a, b) => Number(k.ecs.get(a, 'track_runner')?.k) - Number(k.ecs.get(b, 'track_runner')?.k));
      const lanes = byK.map((e) => Number(k.ecs.get(e, 'track_runner')?.lane));
      expect(lanes).toHaveLength(4);
      const gaps = [lanes[1] - lanes[0], lanes[2] - lanes[1], lanes[3] - lanes[2]];
      for (const g of gaps) expect(g, `seed ${seed} distanza tra corsie`).toBeGreaterThanOrEqual(0.6);
      expect(Math.max(...gaps) - Math.min(...gaps), `seed ${seed} corsie equidistanti`).toBeLessThan(0.05);
      // North straight runs east (+x): each runner k starts ~0.6 tiles west (-x) of k - 1.
      const xs = byK.map((e) => (k.ecs.get(e, 'pos') as { x: number }).x);
      for (let i = 1; i < xs.length; i++) {
        expect(xs[i - 1] - xs[i], `seed ${seed} sfalsamento partenza ${i - 1}..${i}`).toBeGreaterThan(0.35);
        expect(xs[i - 1] - xs[i], `seed ${seed} sfalsamento partenza ${i - 1}..${i}`).toBeLessThan(0.85);
      }

      runTwoLapsAndCheck(k, hip, `seed=${seed}`);

      // For seed 1337 (aurora's seed), also verify mid-race reload stays separated >= 0.5 and on sand to the finish.
      if (seed === 1337) {
        const kMid = await boot({ ...k.repo.working }, chunks);
        (kMid as unknown as { time: number }).time = 16;
        for (const [cx, cy] of placesOf(hip)) await kMid.planAhead(cx, cy);
        keepNear(kMid, (hip.x + 1.5) * S, (hip.y + 1.5) * S);
        kMid.tick(0.05);
        const midHorses = runnersIn(kMid);
        expect(midHorses).toHaveLength(4);
        let done = false;
        for (let step = 0; step < 1800 && !done; step++) {
          const cur = midHorses.map((e) => kMid.ecs.get(e, 'pos') as { x: number; y: number });
          for (let i = 0; i < cur.length; i++) {
            if (racing(kMid, midHorses[i])) expect(tileCodeAt(kMid, cur[i].x, cur[i].y), `ricarica corridore ${i} passo ${step}`).toBe('s');
            for (let j = i + 1; j < cur.length; j++) {
              if (racing(kMid, midHorses[i]) && racing(kMid, midHorses[j])) expect(Math.hypot(cur[i].x - cur[j].x, cur[i].y - cur[j].y), `ricarica coppia ${i},${j} passo ${step}`).toBeGreaterThanOrEqual(0.5);
            }
          }
          kMid.tick(0.05);
          if (step > 40 && midHorses.every((e) => kMid.ecs.get(e, 'activity')?.kind === 'stand')) done = true;
        }
        expect(done).toBe(true);
        expect(kMid.faults.list()).toEqual([]);
      }
    }
  }, 300_000);

  it('in molti con due ThinClient: uno si allontana e scarica luoghi lontani, l’altro vede ancora i quattro corridori', async () => {
    const cfg = JSON.parse(bundledFiles['universe.json']);
    const files: FileMap = {
      ...bundledFiles,
      'universe.json': JSON.stringify({ ...cfg, seed: 1337, setting: 'aurora', complexes: true, game: { ...cfg.game, mode: 'multiplayer' }, ai: { ...cfg.ai, maxModels: 0 } }, null, 2) + '\n',
    };
    const k = await boot(files);
    await k.planAhead(0, 0);
    const hip = readBound(k.files)[0];
    for (const [cx, cy] of placesOf(hip)) await k.planAhead(cx, cy);

    const server = new SessionServer(k);
    const connect = async (id: string, name: string) => {
      const { server: s, client: c } = fakeLink();
      server.connect(s);
      const session = new SessionClient(c, { id, name });
      await session.ready;
      const mirror = await Kernel.boot({ files: session.files, store: memoryStore(), ai: new MockAiModels(), mirror: true });
      return new ThinClient(mirror, session);
    };
    const anna = await connect('anna', 'Anna');
    const bruno = await connect('bruno', 'Bruno');
    const clients = [anna, bruno];
    const step = (frames: number) => {
      for (let i = 0; i < frames; i++) {
        for (const c of clients) {
          c.k.tick(1 / 30);
          c.frame(1 / 30);
        }
        server.tick(1 / 30);
      }
    };

    const hx = (hip.x + 1.5) * S, hy = (hip.y + 0.7) * S;
    const shift = (k as unknown as { shiftWanderer(dx: number, dy: number): void }).shiftWanderer.bind(k);
    const moveTo = (id: string, x: number, y: number) =>
      k.as(id, () => {
        const w = k.wandererPos();
        shift(x - w.x, y - w.y);
      });

    // Both start at the hippodrome: both see 4 runners.
    moveTo('anna', hx, hy);
    moveTo('bruno', hx, hy);
    step(20);
    expect(runnersIn(k)).toHaveLength(4);
    expect(runnersIn(anna.k)).toHaveLength(4);
    expect(runnersIn(bruno.k)).toHaveLength(4);

    // Bruno moves far away through two stops so remote places load and then evict naturally (`place:left` on server).
    moveTo('bruno', hx + 180, hy);
    const rcx = Math.floor((hx + 180) / S), rcy = Math.floor(hy / S);
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) await k.planAhead(rcx + dx, rcy + dy);
    step(15);
    const remoteKey = `${rcx},${rcy}`;
    expect(k.chunks.has(remoteKey)).toBe(true);

    moveTo('bruno', hx + 360, hy);
    const r2cx = Math.floor((hx + 360) / S);
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) await k.planAhead(r2cx + dx, rcy + dy);
    step(15);

    moveTo('bruno', hx + 540, hy);
    step(30);
    expect(k.chunks.has(remoteKey)).toBe(false);

    // Anna, still at the hippodrome, still sees all 4 runners moving smoothly.
    expect(runnersIn(k)).toHaveLength(4);
    const annaBefore = runnersIn(anna.k);
    expect(annaBefore).toHaveLength(4);
    const pos0 = annaBefore.map((e) => ({ ...(anna.k.ecs.get(e, 'pos') as { x: number; y: number }) }));
    step(20);
    const annaAfter = runnersIn(anna.k);
    expect(annaAfter).toHaveLength(4);
    const pos1 = annaAfter.map((e) => ({ ...(anna.k.ecs.get(e, 'pos') as { x: number; y: number }) }));
    for (let i = 0; i < 4; i++) expect(Math.hypot(pos1[i].x - pos0[i].x, pos1[i].y - pos0[i].y)).toBeGreaterThan(0.5);
    expect(k.faults.list()).toEqual([]);
  }, 120_000);

  it.runIf(existsSync(AURORA_COPY))('sulla copia di aurora (run 4): luogo lontano, ordini di caricamento e due giri completi senza sovrapposizioni', async () => {
    const { files, chunks } = loadUniverseCopy(AURORA_COPY);
    const k = await boot(files, chunks, bundledFiles);
    await k.planAhead(0, 0);
    const hip = readBound(k.files).find((b) => b.id === 'ippodromo')!;
    expect(hip).toBeDefined();
    const all9 = placesOf(hip);
    for (const [cx, cy] of all9) await k.planAhead(cx, cy);
    keepNear(k, (hip.x + 1.5) * S, (hip.y + 1.5) * S);
    k.tick(0.05);
    expect(runnersIn(k)).toHaveLength(4);

    // Far place:left keeps all 4.
    happenedOf(k)('place:left', { place: '50,50', x: 900, y: 900 });
    k.tick(0.05);
    expect(runnersIn(k)).toHaveLength(4);

    // Full two-lap check on aurora (seed 1337, where green & gold previously overlapped at 0.07 tiles).
    runTwoLapsAndCheck(k, hip, 'aurora-copy');

    // Missing corner check: unload SE corner -> 0 runners; reload SE corner -> 4 runners with simple ring.
    const unload = unloadOf(k);
    const se = all9[8];
    unload(k.chunks.get(`${se[0]},${se[1]}`) as Chunk);
    (k as unknown as { time: number }).time = 0;
    k.tick(0.05);
    expect(runnersIn(k)).toHaveLength(0);
    (k as unknown as { time: number }).time = 0;
    await k.planAhead(se[0], se[1]);
    k.tick(0.05);
    const mx = Math.floor(((hip.x + hip.x + hip.w) * S) / 2);
    const my = Math.floor(((hip.y + hip.y + hip.h) * S) / 2);
    assertSimpleRingRides(k, mx, my, 4);
  }, 180_000);
});
