// T738 (ADR-0411): what the tests of the trains and of the runs of a line share (tests/treno.test.ts, tests/corsa.test.ts,
// tests/treno-molti.test.ts): the first car and the carriage of the tests (`fixtures/motrice-prova.xml`, `fixtures/carrozza-prova.xml`, two
// modules whose `vehicle` says `rail`), the universe of the tram of T737 with them, and the same whose railway says a service.
import { readFileSync } from 'node:fs';
import { bundledFiles } from '../src/kernel/bundle';
import { Kernel } from '../src/kernel/kernel';
import { MemoryChunks } from '../src/kernel/chunks';
import { MockAiModels } from '../src/kernel/ai/mock';
import { memoryStore } from '../src/kernel/repo';
import { pointAt, type TrackIndex } from '../src/kernel/track';
import { turnBetween } from '../src/kernel/vehicle';
import { SessionServer } from '../src/session/server';
import type { ThinClient } from '../src/session/thin';
import { DT, thin } from './fleet';
import { planAll } from './reti-luoghi-criteri';
import { railFiles, run } from './tram-criteri';

export const MOTRICE = 'veicolo.motrice';
export const CARROZZA = 'veicolo.carrozza';
/** How long each of the two is (64 voxels, twenty a tile), and how far apart their middles are in a train (`COUPLING`). */
export const CAR = 3.2;
export const TRAIL = 3.7;

const xmlOf = (name: string) => readFileSync(new URL(`./fixtures/${name}.xml`, import.meta.url), 'utf8').replace(/\r\n/g, '\n');

const manifest = (id: string, name: string, model: string, color: string): string =>
  JSON.stringify({ id, name, kind: 'entity', description: `${name} per le prove.`, appearance: { glyph: 'T', color, model, class: 'object' }, physics: { solid: true, radius: 0.6 }, vehicle: { medium: 'rail', speed: 4, accel: 2 } }, null, 1);

/** The files of a universe with the first car and the carriage of the tests. */
export function withTrain(files: Record<string, string>): Record<string, string> {
  const index = JSON.parse(files['models/index.json'] ?? bundledFiles['models/index.json']);
  index['motrice-prova'] = { class: 'object', name: 'Motrice di prova' };
  index['carrozza-prova'] = { class: 'object', name: 'Carrozza di prova' };
  return {
    ...files,
    'models/index.json': JSON.stringify(index, null, 1),
    'models/motrice-prova.xml': xmlOf('motrice-prova'),
    'models/carrozza-prova.xml': xmlOf('carrozza-prova'),
    [`modules/${MOTRICE}/manifest.json`]: manifest(MOTRICE, 'Motrice', 'motrice-prova', '#b3262a'),
    [`modules/${CARROZZA}/manifest.json`]: manifest(CARROZZA, 'Carrozza', 'carrozza-prova', '#2f6b4a'),
  };
}

/** The files of a world of hills with the railway of reference and the train of the tests; `service`: what its railway says of its runs. */
export function trainFiles(seed: number, service?: Record<string, unknown>): Record<string, string> {
  const files = withTrain(railFiles(seed));
  if (!service) return files;
  const path = 'modules/net.rail/manifest.json';
  const net = JSON.parse(files[path]);
  net.net.service = service;
  return { ...files, [path]: JSON.stringify(net, null, 2) };
}

/** The service of the tests: three cars, a run every so many seconds, ten seconds at a stop. */
export const SERVICE = { vehicle: MOTRICE, coach: CARROZZA, cars: 3, every: 160, stop: 10 };
/** How long the train of the tests is, in tiles. */
export const LONG = 3 * CAR + 2 * 0.5;

/** The ticks of a world, its places loaded as the wanderer goes, the middle of the carpet kept on the wanderer. */
export const settler = (k: Kernel) => async (n: number, each?: () => void) => {
  for (let i = 0; i < n; i++) {
    k.tick(1 / 60);
    if (i % 10 === 0) await new Promise((r) => setTimeout(r, 0));
    const w = k.wandererPos(), c = k.carpet()!;
    (c.ox += w.x), (c.oy += w.y), (w.x = 0), (w.y = 0);
    each?.();
  }
};

/** Puts the wanderer at a point of the world, on the floor there. */
export const stander = (k: Kernel, settle: (n: number) => Promise<void>) => async (x: number, y: number) => {
  const p = k.wandererPos();
  Object.assign(k.carpet()!, { ox: x - p.x, oy: y - p.y });
  delete p.z;
  await settle(1);
};

/**
 * What a train is checked for at a step: every car's middle on the track, its bow along it (never across: a car off the rails), each at its
 * distance from the one before along the track (none parts). The worst of each, in tiles and radians.
 */
export function trainCheck(k: Kernel, index: TrackIndex, cars: readonly number[], trail = TRAIL): { off: number; askew: number; apart: number } {
  let off = 0, askew = 0, apart = 0;
  const at = cars.map((id) => {
    const p = k.ecs.get(id, 'pos') as { x: number; y: number }, heading = k.ecs.get(id, 'vehicle').heading as number;
    const got = index.locate(p.x, p.y, { heading, layer: 'ground' });
    if (!got) {
      off = Infinity;
      return undefined;
    }
    off = Math.max(off, got.d);
    const t = pointAt(index.pieces.get(got.piece)!, got.s), sense = got.fwd ? 1 : -1;
    askew = Math.max(askew, Math.abs(turnBetween(heading, Math.atan2(t.tx * sense, t.ty * sense))));
    return got;
  });
  for (let i = 1; i < at.length; i++) {
    const a = at[i - 1], b = at[i];
    const way = a && b ? index.between(a, b, trail + 2) : undefined;
    apart = Math.max(apart, way ? Math.abs(Math.abs(way.d) - trail) : Infinity);
  }
  return { off, askew, apart };
}

// --- In a multiplayer game --------------------------------------------------------------------------------------------------------

/** A world of many with the railway of the tests, some places of it planned; Anna and Bruno each from a client of their own, put at a point. */
export async function trainGame(places: (k: Kernel) => Array<[number, number]>, service?: Record<string, unknown>) {
  const base = trainFiles(42, service);
  const cfg = JSON.parse(base['universe.json']);
  const files = { ...base, 'universe.json': JSON.stringify({ ...cfg, game: { mode: 'multiplayer', death: 3 } }, null, 2) };
  const k = await Kernel.boot({ files, store: memoryStore(), ai: new MockAiModels(), chunks: new MemoryChunks() });
  const list = places(k);
  await planAll(k, list);
  k.carpet()!.active = false;
  const server = new SessionServer(k);
  const anna = await thin(server, 'anna', 'Anna'), bruno = await thin(server, 'bruno', 'Bruno');
  const all = [anna, bruno];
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
  const loaded = async (x: number, y: number) => {
    for (let i = 0; i < 40 && list.some(([cx, cy]) => Math.hypot(cx * 18 + 9 - x, cy * 18 + 9 - y) < 30 && k.chunks.get(`${cx},${cy}`)?.stage !== 'planned'); i++) await run(server, all, 10);
  };
  /** The forms of the vehicles in the world, ready on the server and in every mirror. */
  const forms = async () => {
    for (const kk of [k, anna.k, bruno.k])
      for (const id of kk.ecs.query('vehicle', 'form')) {
        const f = kk.ecs.get(id, 'form');
        await kk.forms.wait(f.model, f.seed, f.tint);
      }
    await run(server, all, 6);
  };
  return { k, server, anna, bruno, all, put, loaded, forms };
}

/** The car of the server in a mirror: the vehicle of that module nearest to where the server has it. */
export const carIn = (k: Kernel, c: ThinClient, id: number): number => {
  const p = k.ecs.get(id, 'pos'), module = k.ecs.get(id, 'module').id;
  return c.k.ecs.query('vehicle', 'pos').filter((e) => c.k.ecs.get(e, 'module')?.id === module).sort((a, b) => Math.hypot(c.k.ecs.get(a, 'pos').x - p.x, c.k.ecs.get(a, 'pos').y - p.y) - Math.hypot(c.k.ecs.get(b, 'pos').x - p.x, c.k.ecs.get(b, 'pos').y - p.y))[0];
};
