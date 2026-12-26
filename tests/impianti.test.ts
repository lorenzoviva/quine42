// T742 (ADR-0402, C20 of the chain of docs/design/catena-delle-scale.md § 4.7): the precincts. A voice of the library with its footprint in
// places, its program on the sheet of its places, its inner seat laid with the primitive of the nets, its lots with their roles, its
// premises and its service:
//   - the seed's two voices hold (the validator, the proof of their program), and a voice written badly is sent back with its reasons;
//   - in an aurora the hippodrome is laid on the free land as a promise (a region of its own on the atlas, the registry), its nine places
//     composed together from whichever is asked, the same plans in any order; its track is a ring of sand flat at one level, continuous
//     across the borders of its places, and a body walks a whole round of it (rule 10); the grandstand and the stables on their lots;
//   - in a neapolis the shopping centre takes the region of the atlas that says it, its block of 2 × 2 places with the complex of the gallery
//     and the yard where one parks;
//   - what runs on a seat (the horses) is where the time of the world says, on the seat.
import { describe, expect, it } from 'vitest';
import { bundledFiles } from '../src/kernel/bundle';
import { Kernel, type Chunk } from '../src/kernel/kernel';
import { memoryStore } from '../src/kernel/repo';
import { MemoryChunks } from '../src/kernel/chunks';
import { MockAiModels } from '../src/kernel/ai/mock';
import { Validator } from '../src/kernel/validator';
import { PRECINCTS_FILE, footprintIn, lotOf, pathLength, pointAt, precinctErrors, precinctPlaces, provePrecinct, readBound, readPlanPrecinct, readPrecincts, regionSays, ringPath, runPrecinct, seatArms } from '../src/kernel/precinct';
import { readAtlas } from '../src/kernel/atlas';
import { prepareUniverse, SEED_FILE, seedHashes } from '../src/kernel/universes';
import { ENTITY_PARTS, fakeLink } from '../src/session/protocol';
import { SessionServer } from '../src/session/server';
import { SessionClient } from '../src/session/client';
import { ThinClient } from '../src/session/thin';
import type { Host } from '../src/kernel/sandbox';
import type { FileMap } from '../src/kernel/types';
import { borderPlaces, type Border } from '../src/kernel/worldnet';

const S = 18;
const hostOf = (k: Kernel): Host => (k as unknown as { sandbox: { host: Host } }).sandbox.host;

/** The seed as a universe of a setting: what the Genesis writes (`setting`, `complexes`), no model asked. */
function worldOf(setting: string, more: FileMap = {}): FileMap {
  const cfg = JSON.parse(bundledFiles['universe.json']);
  return { ...bundledFiles, 'universe.json': JSON.stringify({ ...cfg, setting, complexes: true, ai: { ...cfg.ai, maxModels: 0 } }, null, 2) + '\n', ...more };
}

const boot = (files: FileMap, chunks = new MemoryChunks(), seed?: FileMap) => Kernel.boot({ files, seed, store: memoryStore(), ai: new MockAiModels(), chunks });

const seedVoices = () => readPrecincts(bundledFiles);
const sideOf = (m: string) => (m === 'galleria' ? 2 : undefined);
const runnersIn = (k: Kernel) => k.ecs.query('module', 'pos').filter((e) => k.ecs.get(e, 'module')?.id === 'npc.cavallo');
const keepNear = (k: Kernel, x: number, y: number) => {
  const c = k.carpet()!;
  c.active = false;
  const p = k.wandererPos();
  Object.assign(c, { ox: x - p.x, oy: y - p.y });
};

describe('la voce degli impianti (T742)', () => {
  it('le due voci del seme reggono al validatore e alla prova del loro programma', () => {
    const v = new Validator({ check: () => undefined } as never);
    expect(v.parseManifest('modules/world.precincts/manifest.json', bundledFiles['modules/world.precincts/manifest.json']).errors).toEqual([]);
    const voices = seedVoices();
    expect(voices.map((x) => x.id).sort()).toEqual(['centro-commerciale', 'ippodromo']);
    for (const voice of voices) expect(provePrecinct(voice, sideOf), voice.id).toEqual([]);
  });

  it('una voce scritta male torna coi suoi motivi', () => {
    expect(precinctErrors([])).not.toEqual([]);
    const bad = precinctErrors([{ id: 'x', name: '', place: 'X', concept: 'c', footprint: [5, 1], program: 'altro/x.xml', places: { P: { part: 'boh' } }, service: { module: 'npc.x', count: 99, speed: 1 } }]);
    expect(bad.join(' ')).toMatch(/name/);
    expect(bad.join(' ')).toMatch(/footprint/);
    expect(bad.join(' ')).toMatch(/program/);
    expect(bad.join(' ')).toMatch(/places\.P/);
    expect(bad.join(' ')).toMatch(/service\.count/);
    expect(bad.join(' ')).toMatch(/sede/);
    // A lot that says neither the model nor the role, a seat that does not read the same from either side.
    const lot = precinctErrors([{ id: 'y', name: 'y', place: 'Y', concept: 'c', footprint: [1, 1], program: 'precincts/y.xml', places: { L: { part: 'lot', concept: 'qualcosa' } }, seat: { letters: 'L', section: [{ strip: 'path', width: 2 }, { strip: 'verge', width: 2 }] } }]);
    expect(lot.join(' ')).toMatch(/modello o il ruolo/);
    expect(lot.join(' ')).toMatch(/uguale dai due lati/);
  });

  it("il programma dell'ippodromo: la pista ad anello per gli otto luoghi attorno al prato, la tribuna a sud e le scuderie a nord", () => {
    const voice = seedVoices().find((v) => v.id === 'ippodromo')!;
    const r = runPrecinct(voice, 4242, [7, -3], sideOf);
    if ('why' in r) throw new Error(r.why);
    const letters = precinctPlaces(r).map((p) => p.letter).join('');
    expect(letters).toBe('TSTTITTGT');
    // Every place of the ring on two arms; the middle on none.
    for (const p of precinctPlaces(r)) expect(seatArms(r, voice, p.i, p.j).filter(Boolean).length).toBe(p.letter === 'I' ? 0 : 2);
    const path = ringPath(r, voice, S, [7, -3]);
    expect(path[0]).toEqual(path[path.length - 1]);
    // A round: the four straights through the middles of the places, the four curves of half a place.
    expect(pathLength(path)).toBeCloseTo(4 * 18 + 2 * Math.PI * 9, 0);
    expect(pathLength(path)).toBeGreaterThanOrEqual(voice.premises!.length!);
  });

  it('una regione che dice il centro commerciale lo prende, il suo impianto sta nella regione', () => {
    const voice = seedVoices().find((v) => v.id === 'centro-commerciale')!;
    expect(regionSays({ name: 'Centro Commerciale Il Girasole' }, voice)).toBe(true);
    expect(regionSays({ name: 'Borgo Fornaci' }, voice)).toBe(false);
    const o = footprintIn({ center: [10, -6], radius: 1 }, voice)!;
    expect(o).toEqual([10, -7]);
    expect(footprintIn({ center: [10, -6], radius: 0 }, voice)).toBeUndefined();
  });

  it('il lotto che la pista lascia sta dalla parte di fuori e guarda la pista', () => {
    const held = new Set<number>();
    // A straight along the middle of the place (rows 6-11), as the track of the grandstand's place.
    for (let r = 6; r <= 11; r++) for (let c = 0; c < S; c++) held.add(r * S + c);
    const south = lotOf(S, held, [0, 1])!;
    expect(south.y0).toBeGreaterThan(11);
    expect(south.facing).toBe(3);
    const north = lotOf(S, held, [0, -1])!;
    expect(north.y1).toBeLessThan(6);
    expect(north.facing).toBe(1);
  });
});

/** The places of a bound precinct. */
const placesOf = (b: { x: number; y: number; w: number; h: number }) => {
  const out: Array<[number, number]> = [];
  for (let j = 0; j < b.h; j++) for (let i = 0; i < b.w; i++) out.push([b.x + i, b.y + j]);
  return out;
};

describe("l'ippodromo di aurora nel mondo (T742)", () => {
  it('si posa sulla terra libera come una promessa, i nove luoghi insieme, gli stessi piani in ogni ordine', async () => {
    const k = await boot(worldOf('aurora'));
    expect(await k.planAhead(0, 0)).toBe('nuovo');
    const bound = readBound(k.files);
    expect(bound.map((b) => b.id)).toEqual(['ippodromo']);
    const hip = bound[0];
    expect([hip.w, hip.h]).toEqual([3, 3]);
    // Its region reserved on the atlas, beyond the start.
    const region = readAtlas(k.files).regions.find((r) => r.id === hip.region)!;
    expect(region.name).toBe('L’Ippodromo');
    expect(Math.max(Math.abs(hip.x + 1), Math.abs(hip.y + 1))).toBeGreaterThan(1);
    expect(k.files[PRECINCTS_FILE]).toBeDefined();
    // A place of it asked: all nine written, each with its mark.
    const places = placesOf(hip);
    expect(await k.planAhead(places[4][0], places[4][1])).toBe('nuovo');
    for (const [cx, cy] of places) expect(await k.planAhead(cx, cy)).not.toBe('no');
    const marks = places.map(([cx, cy]) => readPlanPrecinct((k.chunks.get(`${cx},${cy}`) as Chunk).plan!.precinct, S)!);
    expect(marks.map((m) => m.part).join('')).toBe('TSTTITTGT');
    expect(marks.every((m) => m.id === 'ippodromo' && m.at[0] === hip.x && m.at[1] === hip.y)).toBe(true);
    // The grandstand and the stables on their lots, turned toward the track.
    const grand = (k.chunks.get(`${places[7][0]},${places[7][1]}`) as Chunk).plan!;
    expect(grand.structures?.[0]).toMatchObject({ model: 'impianto-tribuna', role: 'civic' });
    expect(readPlanPrecinct(grand.precinct, S)!.turn).toBe(2);
    const stables = (k.chunks.get(`${places[1][0]},${places[1][1]}`) as Chunk).plan!;
    expect(stables.structures?.[0]).toMatchObject({ model: 'impianto-scuderia', role: 'farm' });
    expect(readPlanPrecinct(stables.precinct, S)!.turn).toBe(0);

    // In another order, from another corner, the same plans.
    const k2 = await boot(worldOf('aurora'));
    expect(await k2.planAhead(0, 0)).toBe('nuovo');
    expect(readBound(k2.files)).toEqual(bound);
    for (const [cx, cy] of [...places].reverse()) await k2.planAhead(cx, cy);
    for (const [cx, cy] of places) expect((k2.chunks.get(`${cx},${cy}`) as Chunk).plan!.precinct).toEqual((k.chunks.get(`${cx},${cy}`) as Chunk).plan!.precinct);
  }, 120_000);

  it('la pista: sabbia piana, continua oltre i confini dei luoghi, e un corpo ne fa il giro intero (regola 10)', async () => {
    const k = await boot(worldOf('aurora'));
    await k.planAhead(0, 0);
    const hip = readBound(k.files)[0];
    for (const [cx, cy] of placesOf(hip)) await k.planAhead(cx, cy);
    const voice = k.precinctVoices().find((v) => v.id === 'ippodromo')!;
    const run = runPrecinct(voice, k.config.seed, [hip.x, hip.y], sideOf);
    if ('why' in run) throw new Error(run.why);
    const path = ringPath(run, voice, S, [hip.x, hip.y]);
    expect(path.length).toBeGreaterThan(10);
    const tileAt = (x: number, y: number) => {
      const cx = Math.floor(x / S), cy = Math.floor(y / S);
      const ch = k.chunks.get(`${cx},${cy}`) as Chunk;
      const i = (Math.floor(y) - cy * S) * S + (Math.floor(x) - cx * S);
      return { ch, i, code: ch.tiles[i], pin: ch.pins?.[i] };
    };
    // On the centre line every tile is the sand of the track, held by its seat, at one level.
    const levels = new Set<number>();
    const L = pathLength(path);
    for (let s = 0; s < L; s += 0.5) {
      const p = pointAt(path, s);
      const t = tileAt(p.x, p.y);
      expect(t.code, `${p.x.toFixed(1)},${p.y.toFixed(1)}`).toBe('s');
      expect(t.ch.seat?.held.has(t.i)).toBe(true);
      if (t.pin !== undefined) levels.add(t.pin);
    }
    expect(levels.size).toBe(1);
    // A round on foot: the wanderer walks the centre line with the kernel's collision, and comes back where it started.
    const me = k.wanderer().id;
    const start = pointAt(path, 0);
    const c = k.carpet()!;
    c.active = false;
    const pos = k.wandererPos();
    Object.assign(c, { ox: start.x - pos.x, oy: start.y - pos.y });
    let walked = 0;
    let at = { x: start.x, y: start.y };
    for (let s = 0.5; s <= L + 1e-6; s += 0.5) {
      const goal = pointAt(path, s);
      for (let n = 0; n < 6 && Math.hypot(goal.x - at.x, goal.y - at.y) > 0.05; n++) at = k.stepWanderer(me, goal, 0.25) ?? at;
      expect(Math.hypot(goal.x - at.x, goal.y - at.y), `fermo a ${at.x.toFixed(2)},${at.y.toFixed(2)} verso ${goal.x.toFixed(2)},${goal.y.toFixed(2)}`).toBeLessThan(0.1);
      walked += 0.5;
    }
    expect(walked).toBeGreaterThanOrEqual(Math.floor(L * 2) / 2);
    expect(Math.hypot(at.x - start.x, at.y - start.y)).toBeLessThan(0.6);
  }, 120_000);

  it('dalla pista si arriva al prato in mezzo e al fronte della tribuna e delle scuderie (regola 10)', async () => {
    const k = await boot(worldOf('aurora'));
    await k.planAhead(0, 0);
    const hip = readBound(k.files)[0];
    const places = placesOf(hip);
    for (const [cx, cy] of places) await k.planAhead(cx, cy);
    const voice = k.precinctVoices().find((v) => v.id === 'ippodromo')!;
    const run = runPrecinct(voice, k.config.seed, [hip.x, hip.y], sideOf);
    if ('why' in run) throw new Error(run.why);
    const start = pointAt(ringPath(run, voice, S, [hip.x, hip.y]), 0);
    // A breadth-first walk over the tiles of the precinct with the body of a person, from the track.
    const x0 = hip.x * S, y0 = hip.y * S, W = hip.w * S, H = hip.h * S;
    const seen = new Uint8Array(W * H);
    const sx = Math.floor(start.x) - x0, sy = Math.floor(start.y) - y0;
    const queue: Array<[number, number, number]> = [[sx, sy, k.floorAt(start.x, start.y)]];
    seen[sy * W + sx] = 1;
    while (queue.length) {
      const [x, y, z] = queue.shift()!;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nx = x + dx, ny = y + dy;
        if (nx < 0 || ny < 0 || nx >= W || ny >= H || seen[ny * W + nx]) continue;
        const wx = x0 + nx + 0.5, wy = y0 + ny + 0.5;
        const nz = k.floorAt(wx, wy, z);
        if (!k.bodyFree(wx, wy, 0.3, nz, { x: x0 + x + 0.5, y: y0 + y + 0.5 })) continue;
        seen[ny * W + nx] = 1;
        queue.push([nx, ny, nz]);
      }
    }
    const reached = (wx: number, wy: number) => seen[(Math.floor(wy) - y0) * W + (Math.floor(wx) - x0)] === 1;
    // The middle of the infield.
    expect(reached(x0 + W / 2, y0 + H / 2)).toBe(true);
    // The front of each lot: the row of tiles before it, toward the track.
    for (const k0 of [1, 7]) {
      const [cx, cy] = places[k0];
      const m = readPlanPrecinct((k.chunks.get(`${cx},${cy}`) as Chunk).plan!.precinct, S)!;
      const [lx0, ly0, lx1, ly1] = m.lot!;
      const frontRow = m.turn === 2 ? ly0 - 1 : ly1 + 1;
      const mid = Math.floor((lx0 + lx1) / 2);
      expect(reached(cx * S + mid + 0.5, cy * S + frontRow + 0.5), `il fronte del lotto di ${cx},${cy}`).toBe(true);
    }
    // Every gate of the outer border of the precinct that the draft leaves walkable is reached from the track: the hippodrome is joined to the world.
    let gates = 0;
    for (const [cx, cy] of places) {
      const ch = k.chunks.get(`${cx},${cy}`) as Chunk;
      if (ch.seat?.gates) for (const g of ch.seat.gates) if (g !== undefined) (gates++, expect(reached(cx * S + (g % S) + 0.5, cy * S + Math.floor(g / S) + 0.5)).toBe(true));
    }
    expect(gates).toBeGreaterThanOrEqual(16);
  }, 120_000);

  it('world.net_route legge la pista dell’ippodromo; il modulo del seme fa fare ai quattro corridori un giro intero sulla sabbia (T781)', async () => {
    const k = await boot(worldOf('aurora'));
    await k.planAhead(0, 0);
    const hip = readBound(k.files)[0];
    for (const [cx, cy] of placesOf(hip)) await k.planAhead(cx, cy);
    keepNear(k, (hip.x + 1.5) * S, (hip.y + 1.5) * S);

    // 1. world.net_at / net_near / net_route read the inner seat of a precinct even without world net types.
    const host = hostOf(k);
    const south = host.net_near('precinct.ippodromo.1', (hip.x + 1.5) * S, (hip.y + 2.5) * S, 8) as { x: number; y: number } | undefined;
    const west = host.net_near('precinct.ippodromo.1', (hip.x + 0.5) * S, (hip.y + 1.5) * S, 8) as { x: number; y: number } | undefined;
    expect(south).toBeDefined();
    expect(west).toBeDefined();
    const leg = host.net_route('precinct.ippodromo.1', south!.x, south!.y, west!.x, west!.y) as Array<{ x: number; y: number }> | undefined;
    expect(leg && leg.length).toBeGreaterThan(20);

    // 2. On tick, `place:loaded` delivers to `world.precinct-service`, which spawns 4 runners and launches `world.net_ride`.
    k.tick(0.05);
    const horses = runnersIn(k);
    expect(horses).toHaveLength(4);
    expect(k.ecs.query('service')).toEqual([]);
    expect(ENTITY_PARTS).not.toContain('service' as never);
    const tints = new Set(horses.map((e) => k.ecs.get(e, 'form')?.tint));
    expect(tints.size).toBe(4);
    for (const e of horses) expect(k.ecs.get(e, 'activity')).toEqual({ kind: 'run', still: false });

    // 3. Follow all four runners through a full round and until the 2-lap race ends: always on sand, all 4 corners visited.
    const seenPlaces = horses.map(() => new Set<string>());
    const tileCode = (x: number, y: number) => {
      const cx = Math.floor(x / S), cy = Math.floor(y / S);
      const ch = k.chunks.get(`${cx},${cy}`) as Chunk | undefined;
      if (!ch) return '';
      return ch.tiles[(Math.floor(y) - cy * S) * S + (Math.floor(x) - cx * S)] ?? '';
    };
    let allStopped = false;
    for (let step = 0; step < 1800 && !allStopped; step++) {
      k.tick(0.05);
      for (let i = 0; i < horses.length; i++) {
        const p = k.ecs.get(horses[i], 'pos') as { x: number; y: number };
        // Its race run, it walks back to its stall (T831).
        if (k.ecs.get(horses[i], 'track_runner')?.running) expect(tileCode(p.x, p.y), `corridore ${i} a (${p.x.toFixed(2)},${p.y.toFixed(2)}) passo ${step}`).toBe('s');
        seenPlaces[i].add(`${Math.floor(p.x / S) - hip.x},${Math.floor(p.y / S) - hip.y}`);
      }
      if (step > 40 && horses.every((e) => k.ecs.get(e, 'activity')?.kind === 'stand')) allStopped = true;
    }
    expect(allStopped).toBe(true);
    // Every runner crossed all 8 places of the track ring.
    for (const set of seenPlaces) expect(set.size).toBe(8);
    expect(k.faults.list()).toEqual([]);

    // 4. Next phase (`day:phase` at evening, t = 180s) restarts a new race automatically.
    (k as unknown as { time: number }).time = 180;
    k.tick(0.05);
    k.tick(0.05);
    k.tick(0.05);
    for (const e of runnersIn(k)) expect(k.ecs.get(e, 'activity')).toEqual({ kind: 'run', still: false });
    expect(runnersIn(k)).toHaveLength(4);
  }, 120_000);

  it('una ricarica a metà corsa riprende dal punto dell’ora del mondo senza doppioni e finisce il giro (T781)', async () => {
    const chunks = new MemoryChunks();
    const files = worldOf('aurora');
    const k1 = await boot(files, chunks);
    await k1.planAhead(0, 0);
    const hip = readBound(k1.files)[0];
    for (const [cx, cy] of placesOf(hip)) await k1.planAhead(cx, cy);
    keepNear(k1, (hip.x + 1.5) * S, (hip.y + 1.5) * S);
    // Advance ~16 seconds into the race (well past the start, halfway around lap 1).
    for (let i = 0; i < 320; i++) k1.tick(0.05);
    const midTime = k1.time;
    const before = runnersIn(k1).map((e) => ({ ...(k1.ecs.get(e, 'pos') as { x: number; y: number }) }));
    expect(before).toHaveLength(4);

    // Reload: a fresh kernel on the saved universe & chunk plans, resuming at `midTime`.
    const k2 = await boot({ ...k1.repo.working }, chunks);
    (k2 as unknown as { time: number }).time = midTime;
    for (const [cx, cy] of placesOf(hip)) await k2.planAhead(cx, cy);
    keepNear(k2, (hip.x + 1.5) * S, (hip.y + 1.5) * S);
    k2.tick(0.05);
    const after = runnersIn(k2);
    expect(after).toHaveLength(4);
    for (const e of after) expect(k2.ecs.get(e, 'activity')).toEqual({ kind: 'run', still: false });
    // Spawned mid-track (close to where the race had reached, far from the starting line before the stables).
    const start = { x: (hip.x + 1.5) * S, y: (hip.y + 0.5) * S };
    const distFromStart = after.map((e) => {
      const p = k2.ecs.get(e, 'pos') as { x: number; y: number };
      return Math.hypot(p.x - start.x, p.y - start.y);
    });
    expect(Math.min(...distFromStart)).toBeGreaterThan(8);
    // They finish both the remaining part of lap 1 and lap 2, and stop cleanly at the finish.
    let done = false;
    for (let i = 0; i < 1600 && !done; i++) {
      k2.tick(0.05);
      if (i > 40 && after.every((e) => k2.ecs.get(e, 'activity')?.kind === 'stand')) done = true;
    }
    expect(done).toBe(true);
    expect(runnersIn(k2)).toHaveLength(4);
    expect(k2.faults.list()).toEqual([]);
  }, 120_000);

  it('un universo già nato con la voce service sul disco la tiene letta e riceve il modulo nuovo come modulo di base (T781)', async () => {
    // A universe born before T781: rewrote `world.precincts/manifest.json` with a legacy `service` entry, and had no `world.precinct-service`.
    const oldSeed = Object.fromEntries(Object.entries(bundledFiles).filter(([p]) => !p.startsWith('modules/world.precinct-service/')));
    const precMan = JSON.parse(bundledFiles['modules/world.precincts/manifest.json']);
    const hipSpec = precMan.precincts.find((p: { id: string }) => p.id === 'ippodromo');
    hipSpec.service = { module: 'npc.cavallo', count: 4, speed: 5, every: 120, laps: 2 };
    hipSpec.concept = 'l’ippodromo riscritto dall’universo prima del pilota';
    const customPrecincts = JSON.stringify(precMan, null, 2) + '\n';
    const cfg = JSON.parse(bundledFiles['universe.json']);
    const legacyFiles: FileMap = {
      ...oldSeed,
      'universe.json': JSON.stringify({ ...cfg, setting: 'aurora', complexes: true, ai: { ...cfg.ai, maxModels: 0 } }, null, 2) + '\n',
      'modules/world.precincts/manifest.json': customPrecincts,
      [SEED_FILE]: JSON.stringify({ ...seedHashes(oldSeed), 'modules/world.precincts/manifest.json': 'hash-vecchio' }, null, 1) + '\n',
    };
    const up = prepareUniverse(legacyFiles, bundledFiles);
    // Universe's rewritten precinct manifest (with its legacy `service`) stays intact and readable; new base module arrives.
    expect(up.files['modules/world.precincts/manifest.json']).toBe(customPrecincts);
    expect(up.files['modules/world.precinct-service/manifest.json']).toBe(bundledFiles['modules/world.precinct-service/manifest.json']);
    expect(up.files['modules/world.precinct-service/logic.lua']).toBe(bundledFiles['modules/world.precinct-service/logic.lua']);
    const read = readPrecincts(up.files).find((v) => v.id === 'ippodromo')!;
    expect(read.service).toMatchObject({ module: 'npc.cavallo', count: 4, speed: 5 });

    const k = await boot(up.files, new MemoryChunks(), bundledFiles);
    await k.planAhead(0, 0);
    const hip = readBound(k.files)[0];
    for (const [cx, cy] of placesOf(hip)) await k.planAhead(cx, cy);
    keepNear(k, (hip.x + 1.5) * S, (hip.y + 1.5) * S);
    k.tick(0.05);
    expect(runnersIn(k)).toHaveLength(4);
    expect(k.faults.list()).toEqual([]);
  }, 120_000);

  it('senza il modulo, o col modulo rotto, l’ippodromo resta in piedi senza corridori e senza guasti a raffica (T781)', async () => {
    const withoutMod = Object.fromEntries(Object.entries(worldOf('aurora')).filter(([p]) => !p.startsWith('modules/world.precinct-service/')));
    const kMissing = await boot(withoutMod, new MemoryChunks(), bundledFiles);
    await kMissing.planAhead(0, 0);
    const hip = readBound(kMissing.files)[0];
    for (const [cx, cy] of placesOf(hip)) await kMissing.planAhead(cx, cy);
    keepNear(kMissing, (hip.x + 1.5) * S, (hip.y + 1.5) * S);
    for (let i = 0; i < 30; i++) kMissing.tick(0.05);
    expect(runnersIn(kMissing)).toEqual([]);
    expect(kMissing.faults.list().map((f) => f.key)).toEqual(['seed:world.precinct-service']);
    expect(readPlanPrecinct((kMissing.chunks.get(`${hip.x},${hip.y}`) as Chunk).plan!.precinct, S)?.id).toBe('ippodromo');

    // Broken runtime logic: fails on event once, never floods faults on every tick.
    const brokenFiles = worldOf('aurora', {
      'modules/world.precinct-service/logic.lua': 'local M = {}\nfunction M.on_event() error("pista rotta") end\nreturn M\n',
    });
    const kBroken = await boot(brokenFiles);
    await kBroken.planAhead(0, 0);
    const hip2 = readBound(kBroken.files)[0];
    for (const [cx, cy] of placesOf(hip2)) await kBroken.planAhead(cx, cy);
    keepNear(kBroken, (hip2.x + 1.5) * S, (hip2.y + 1.5) * S);
    for (let i = 0; i < 60; i++) kBroken.tick(0.05);
    expect(runnersIn(kBroken)).toEqual([]);
    expect(kBroken.faults.list().filter((f) => f.key.includes('world.precinct-service'))).toHaveLength(1);
    expect(readPlanPrecinct((kBroken.chunks.get(`${hip2.x},${hip2.y}`) as Chunk).plan!.precinct, S)?.id).toBe('ippodromo');
  }, 120_000);

  it('in molti il server muove i corridori e gli specchi li mostrano: nessun doppione con due viandanti o al ritorno, e si tolgono allo scarico (T781)', async () => {
    const cfg = JSON.parse(bundledFiles['universe.json']);
    const files: FileMap = {
      ...bundledFiles,
      'universe.json': JSON.stringify({ ...cfg, setting: 'aurora', complexes: true, game: { ...cfg.game, mode: 'multiplayer' }, ai: { ...cfg.ai, maxModels: 0 } }, null, 2) + '\n',
    };
    const k = await boot(files);
    await k.planAhead(0, 0);
    const hip = readBound(k.files)[0];
    const places = placesOf(hip);
    for (const [cx, cy] of places) await k.planAhead(cx, cy);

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

    // Both wanderers stand on the hippodrome together: server moves 4 runners, both mirrors show exactly 4, moving, with activity: run and no service/track_runner leaked.
    const hx = (hip.x + 1.5) * S, hy = (hip.y + 0.7) * S;
    const shift = (k as unknown as { shiftWanderer(dx: number, dy: number): void }).shiftWanderer.bind(k);
    for (const id of ['anna', 'bruno']) {
      k.as(id, () => {
        const w = k.wandererPos();
        shift(hx - w.x, hy - w.y);
      });
    }
    step(20);
    expect(runnersIn(k)).toHaveLength(4);
    const snap0 = runnersIn(k).map((e) => ({ ...(k.ecs.get(e, 'pos') as { x: number; y: number }) }));
    for (const c of clients) {
      const seen = runnersIn(c.k);
      expect(seen).toHaveLength(4);
      for (const e of seen) {
        expect(c.k.ecs.get(e, 'activity')).toEqual({ kind: 'run', still: false });
        expect(c.k.ecs.has(e, 'service')).toBe(false);
        expect(c.k.ecs.has(e, 'track_runner')).toBe(false);
      }
    }
    step(30);
    const snap1 = runnersIn(k).map((e) => ({ ...(k.ecs.get(e, 'pos') as { x: number; y: number }) }));
    for (let i = 0; i < 4; i++) expect(Math.hypot(snap1[i].x - snap0[i].x, snap1[i].y - snap0[i].y)).toBeGreaterThan(1);

    // Unload a place of the track: `place:left` removes all 4 runners from server and mirrors.
    const unload = (k as unknown as { unloadChunk(ch: Chunk): void }).unloadChunk.bind(k);
    const firstPlace = k.chunks.get(`${places[0][0]},${places[0][1]}`) as Chunk;
    unload(firstPlace);
    step(10);
    expect(runnersIn(k)).toHaveLength(0);
    for (const c of clients) expect(runnersIn(c.k)).toHaveLength(0);

    // Return: reloading the place brings back exactly 4 runners, no duplicates.
    await k.planAhead(places[0][0], places[0][1]);
    step(15);
    expect(runnersIn(k)).toHaveLength(4);
    for (const c of clients) expect(runnersIn(c.k)).toHaveLength(4);
    expect(k.faults.list()).toEqual([]);
  }, 120_000);
});

describe('il centro commerciale di neapolis nel mondo (T742)', () => {
  it('prende la regione che lo dice: il blocco del complesso della galleria e il piazzale della sosta', async () => {
    const files = worldOf('neapolis');
    // On dry land of the seed's world (its draft at 10,-7 is a lake): the region, as neapolis has it, a little nearer.
    const atlas = { regions: [{ id: 'galleria-commerciale-9', name: 'Centro Commerciale Il Girasole', description: 'una galleria di negozi', environment: 'village', center: [7, -3], radius: 1 }] };
    const k = await boot({ ...files, 'world/atlas.json': JSON.stringify(atlas, null, 1) + '\n' });
    expect(await k.planAhead(0, 0)).toBe('nuovo');
    const bound = readBound(k.files);
    const mall = bound.find((b) => b.id === 'centro-commerciale');
    expect(mall).toMatchObject({ x: 7, y: -4, w: 2, h: 3, region: 'galleria-commerciale-9' });
    // No region of its own: the one that says it.
    expect(readAtlas(k.files).regions.filter((r) => r.id.startsWith('precinct-'))).toEqual([]);
    const massing = k.complexModule()?.massings.find((m) => m.name === 'galleria');
    for (const [cx, cy] of placesOf(mall!)) await k.planAhead(cx, cy);
    const plan = (cx: number, cy: number) => (k.chunks.get(`${cx},${cy}`) as Chunk).plan!;
    expect(readPlanPrecinct(plan(7, -2).precinct, S)!.yard).toBeDefined();
    expect(readPlanPrecinct(plan(8, -2).precinct, S)!.yard).toBeDefined();
    if (!massing) return;
    // The complex of the gallery on the block of the four places at the north: its first place has it.
    expect(plan(7, -4).structures?.[0]).toMatchObject({ complex: 'galleria' });
    for (const [cx, cy] of [[7, -4], [8, -4], [7, -3], [8, -3]]) expect(plan(cx, cy).block).toMatchObject({ x: 7, y: -4, lot: 30 });
  }, 120_000);
});

describe('il centro commerciale a piedi dal piazzale della sosta (T742, regola 10)', () => {
  it('nessuna rete del mondo passa dentro un impianto: i suoi confini di dentro sono tenuti, quelli di fuori no (T743)', async () => {
    const bound = JSON.stringify({ precincts: [{ id: 'centro-commerciale', x: 20, y: 20, w: 2, h: 3, region: 'x' }] });
    const k = await boot(worldOf('neapolis', { [PRECINCTS_FILE]: bound }));
    const held = (b: Border) => (k as unknown as { borderHeld(b: Border): boolean }).borderHeld(b);
    // Every border between two of its places, and none of those around it.
    let inside = 0;
    for (let x = 19; x <= 23; x++)
      for (let y = 19; y <= 24; y++)
        for (const axis of [0, 1] as const) {
          const [p, q] = borderPlaces({ x, y, axis });
          const both = [p, q].every(([a, b]) => a >= 20 && a < 22 && b >= 20 && b < 23);
          expect(held({ x, y, axis }), `${axis} ${x},${y}`).toBe(both);
          if (both) inside++;
        }
    expect(inside).toBe(7);
  }, 60_000);

  it('dal piazzale si entra nella galleria del Girasole e in tre suoi negozi', async () => {
    const files = worldOf('neapolis');
    const atlas = { regions: [{ id: 'galleria-commerciale-9', name: 'Centro Commerciale Il Girasole', description: 'una galleria di negozi', environment: 'village', center: [7, -3], radius: 1 }] };
    const k = await boot({ ...files, 'world/atlas.json': JSON.stringify(atlas, null, 1) + '\n' });
    if (!k.complexModule()?.massings.find((m) => m.name === 'galleria')) return;
    await k.planAhead(0, 0);
    const mall = readBound(k.files).find((b) => b.id === 'centro-commerciale')!;
    for (const [cx, cy] of placesOf(mall)) await k.planAhead(cx, cy);
    const sid = k.ecs.query('structure', 'form').find((id) => String(k.ecs.get(id, 'form').model).startsWith('complex-neapolis-galleria'))!;
    expect(sid).toBeDefined();
    const fc = k.ecs.get(sid, 'form');
    const f = (await k.forms.settled(fc.model, fc.seed, fc.tint, 600_000))!;
    expect(f.status).toBe('ready');
    const info = f.result!.complex as { plan: { units: Array<{ storey: number; kind: string; type?: string; bays: Array<[number, number, number]> }> } };
    const g = f.result!.grid;
    const p = k.ecs.get(sid, 'pos');
    const c = Math.cos(fc.yaw), s = Math.sin(fc.yaw);
    // The unit of the ground storey under a point of the world (the complex's grid turned as it stands), or none.
    const bayUnit = new Map<string, number>();
    info.plan.units.forEach((u, n) => u.storey === 0 && u.bays.forEach((b) => b[2] === 0 && bayUnit.set(`${b[0]},${b[1]}`, n)));
    const unitAt = (x: number, y: number) => {
      const dx = x - p.x, dy = y - p.y;
      const lx = dx * c - dy * s, lz = dx * s + dy * c;
      const vx = Math.floor(lx * f.vpt + g.X / 2), vy = Math.floor(lz * f.vpt + g.Y / 2);
      return bayUnit.get(`${Math.floor(vx / 32)},${Math.floor(vy / 32)}`);
    };
    // A walk of a person's body from the middle of the yard, an eighth of a tile at a step (a door is 14 voxels wide: a body of a person passes
    // it only near its middle), over the precinct, until the gallery and three shops are reached.
    const Q = 8, x0 = mall.x * S, y0 = mall.y * S, W = mall.w * S * Q, H = mall.h * S * Q;
    const seen = new Uint8Array(W * H);
    const start = { x: (mall.x + 1) * S, y: (mall.y + 2) * S + S / 2 };
    const sx = Math.floor((start.x - x0) * Q), sy = Math.floor((start.y - y0) * Q);
    const queue: Array<[number, number, number]> = [[sx, sy, k.floorAt(start.x, start.y)]];
    seen[sy * W + sx] = 1;
    const reached = new Set<number>();
    const units = info.plan.units;
    const isGallery = (n: number) => units[n].kind === 'common' && units[n].type === 'galleria';
    const isShop = (n: number) => units[n].kind === 'shop' && /^negozio/.test(units[n].type ?? '');
    const done = () => [...reached].some(isGallery) && [...reached].filter(isShop).length >= 3;
    for (let h = 0; h < queue.length && !done(); h++) {
      const [x, y, z] = queue[h];
      const wx = x0 + (x + 0.5) / Q, wy = y0 + (y + 0.5) / Q;
      const u = unitAt(wx, wy);
      if (u !== undefined) reached.add(u);
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nx = x + dx, ny = y + dy;
        if (nx < 0 || ny < 0 || nx >= W || ny >= H || seen[ny * W + nx]) continue;
        const ax = x0 + (nx + 0.5) / Q, ay = y0 + (ny + 0.5) / Q;
        const nz = k.floorAt(ax, ay, z);
        if (Math.abs(nz - z) > 0.6 || !k.bodyFree(ax, ay, 0.35, nz, { x: wx, y: wy })) continue;
        seen[ny * W + nx] = 1;
        queue.push([nx, ny, nz]);
      }
    }
    const gallery = [...reached].filter(isGallery);
    const shops = [...reached].filter(isShop);
    expect(gallery.length, 'la galleria').toBeGreaterThan(0);
    expect(shops.length, 'i negozi').toBeGreaterThanOrEqual(3);
  }, 600_000);
});

describe('un universo di prima riceve il centro commerciale dal seme (T742)', () => {
  it('le masse di peso 0 che gli mancano e le tipologie che le vestono; le sue masse e i suoi sorteggi restano', async () => {
    const { prepareUniverse } = await import('../src/kernel/universes');
    const path = 'modules/bricks.neapolis/manifest.json';
    const seed = JSON.parse(bundledFiles[path]);
    if (!seed.massings.some((m: { name: string }) => m.name === 'galleria')) return;
    // A module the universe rewrote (an Architect's massing), from before the precincts: no galleria, no typology of the shopping centre.
    const old = { ...seed, massings: [...seed.massings.filter((m: { name: string; weight?: number }) => m.weight !== 0), { ...seed.massings[0], name: 'una-sua', weight: 1 }], typologies: seed.typologies.filter((t: { id: string }) => t.id !== 'centro-commerciale') };
    const cfg = JSON.parse(bundledFiles['universe.json']);
    const files: FileMap = { ...bundledFiles, 'universe.json': JSON.stringify({ ...cfg, setting: 'neapolis' }), [path]: JSON.stringify(old, null, 2) + '\n', 'seed.json': JSON.stringify({ [path]: 'qualcosa' }) };
    const got = JSON.parse(prepareUniverse(files, bundledFiles).files[path]);
    const names = got.massings.map((m: { name: string }) => m.name);
    expect(names).toContain('galleria');
    expect(names).toContain('una-sua');
    // Its own come first, in their order: the draws of before do not move (the new massing weighs 0).
    expect(names.slice(0, old.massings.length)).toEqual(old.massings.map((m: { name: string }) => m.name));
    expect(got.massings.find((m: { name: string }) => m.name === 'galleria').weight).toBe(0);
    expect(got.typologies.map((t: { id: string }) => t.id)).toContain('centro-commerciale');
    expect(got.typologies.slice(0, old.typologies.length).map((t: { id: string }) => t.id)).toEqual(old.typologies.map((t: { id: string }) => t.id));
  });
});
