// The water that flows (T483, A1 of T459 § 5.2, ADR-0328, D67 D3): the world's first `flow` automaton is its water. The field steps by
// blocks that sleep when they are still (the same quantity as if every block ran), the springs of the draft keep the water a place draws,
// a shut side (a cascade between two places of the true relief) lets nothing through, the stable step is counted in the load; in the kernel
// the water binds from the plans, a hollow dug beside a pond fills while the pond keeps its level, what one sees goes into the plans and the
// pond's never, the current carries who swims, and a world without a `flow` keeps `water.ts`. No call to the models.

import { describe, expect, it } from 'vitest';
import { composing } from './world';
import {
  automatonLoadMs,
  DEFAULT_SEEP,
  FLOW_BLOCK,
  FlowField,
  flowSubsteps,
  LOAD_BUDGET_MS,
  SHUT,
  validateAutomata,
  validateAutomaton,
  AutomataEngine,
  type AutomataWorld,
  type FlowCell,
} from '../src/kernel/automata';
import { CURRENT, currentHere, tileWater, waterSays, waterSpecOf } from '../src/kernel/currents';
import { Kernel } from '../src/kernel/kernel';
import { bundledFiles } from '../src/kernel/bundle';
import { memoryStore } from '../src/kernel/repo';
import { MockAiModels } from '../src/kernel/ai/mock';
import { DEFAULT_NATURE } from '../src/kernel/nature';
import { LEVEL } from '../src/kernel/relief';
import { standAt } from './cala';
import { fakeLink } from '../src/session/protocol';
import { SessionServer } from '../src/session/server';
import { SessionClient } from '../src/session/client';
import { ThinClient } from '../src/session/thin';
import { readFileSync } from 'node:fs';
import { toWorld } from '../src/kernel/vehicle';

const DT = 1 / 60;

/** A basin of `W × H` cells at two cells a tile side: ground at 3 tiles, a lake (bed 1, surface 2) on the first `lake` columns. */
function basin(W: number, H: number, lake: number, opts: { rest?: boolean; seep?: number } = {}): FlowField {
  const f = new FlowField(0, 0, W, H, 0.5, { level: -10, seep: opts.seep });
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      const i = y * W + x;
      if (x < lake) {
        f.bed[i] = 1;
        f.depth[i] = 1;
        if (opts.rest) {
          f.rest[i] = 2;
          f.hasRest = true;
        }
      } else f.bed[i] = 3;
    }
  return f;
}

const steps = (f: FlowField, n: number) => {
  for (let i = 0; i < n; i++) f.step(DT);
};
const awake = (f: FlowField) => f.awake.reduce((a, b) => a + b, 0);
const bytes = (a: ArrayBufferView) => new Uint8Array(a.buffer, a.byteOffset, a.byteLength);

describe('the field of the water (T483)', () => {
  it('sleeps when it is still, wakes where something changes, and keeps the quantity as if every block ran', () => {
    const f = basin(64, 48, 24);
    expect(awake(f)).toBe(f.bw * f.bh);
    steps(f, 1);
    // A lake at rest beside higher ground: nothing moves, every block sleeps and a step costs nothing.
    expect(awake(f)).toBe(0);
    const still = new Float32Array(f.depth);
    steps(f, 30);
    expect(bytes(f.depth)).toEqual(bytes(still));
    // A hollow dug beside the lake (columns 24-31, rows 8-23, down to 0.5): only the blocks around it wake.
    for (let y = 8; y < 24; y++) for (let x = 24; x < 32; x++) expect(f.moveBed(x, y, -2.5)).toBe(true);
    expect(awake(f)).toBeLessThan(f.bw * f.bh);
    const v0 = f.volume();
    let n = 0;
    for (; n < 20_000 && f.moving; n++) f.step(DT);
    expect(f.moving).toBe(false);
    expect(n).toBeGreaterThan(60);
    // The quantity is kept; the hollow holds water at one surface with the lake, lower than before.
    expect(Math.abs(f.volume() - v0) / v0).toBeLessThan(1e-5);
    const lake = f.sample(10, 20), hollow = f.sample(28, 16);
    expect(hollow.depth).toBeGreaterThan(1);
    expect(Math.abs(lake.surface - hollow.surface)).toBeLessThan(1e-3);
    expect(lake.surface).toBeLessThan(2);
    // The land beyond stays dry, and every pipe of a sleeping block is zero.
    expect(f.sample(40, 16).depth).toBe(0);
    for (const a of [f.fx0, f.fx1, f.fy0, f.fy1]) expect(a.every((v) => v === 0)).toBe(true);
  });

  it('is the same field for the same steps, byte for byte, sleeping or not where it is still', () => {
    const run = () => {
      const f = basin(48, 40, 20);
      for (let y = 4; y < 12; y++) f.moveBed(22, y, -2);
      f.add(5, 5, 1.5);
      steps(f, 400);
      return [f.depth, f.fx0, f.fy1].map((a) => Array.from(bytes(a)));
    };
    expect(run()).toEqual(run());
  });

  it('the springs of the draft give the lake back its level after a hollow drank from it, and take what rain added', () => {
    const f = basin(64, 48, 24, { rest: true });
    expect(DEFAULT_SEEP).toBeGreaterThan(0);
    for (let y = 8; y < 24; y++) for (let x = 24; x < 32; x++) f.moveBed(x, y, -2.5);
    for (let n = 0; n < 40_000 && f.moving; n++) f.step(DT);
    expect(f.moving).toBe(false);
    // The lake is at its level again; the hollow (land: no level to keep) holds the water it got, at the lake's surface.
    expect(f.sample(10, 20).surface).toBeCloseTo(2, 2);
    expect(f.sample(28, 16).surface).toBeCloseTo(2, 2);
    expect(f.sample(28, 16).depth).toBeGreaterThan(1);
    // Rain on the lake: the ground takes it back.
    for (let i = 0; i < 4; i++) f.add(6 + i, 6, 2);
    for (let n = 0; n < 40_000 && f.moving; n++) f.step(DT);
    expect(f.sample(7, 6).surface).toBeCloseTo(2, 2);
  });

  it('a shut side lets nothing through: a cascade between two places keeps each its water', () => {
    const make = (shut: boolean) => {
      const f = new FlowField(0, 0, 32, 16, 0.5, { level: -10 });
      for (let y = 0; y < 16; y++)
        for (let x = 0; x < 32; x++) {
          const i = y * 32 + x;
          // The upper water (surface 4) on columns 0-15, the lower (surface 2) on 16-31, both 1 tile deep.
          f.bed[i] = x < 16 ? 3 : 1;
          f.depth[i] = 1;
          if (shut && x === 15) f.shut[i] = SHUT.e;
          if (shut && x === 16) f.shut[i] = SHUT.w;
        }
      f.hasShut = shut;
      steps(f, 600);
      return f;
    };
    const shut = make(true);
    expect(shut.sample(8, 8).surface).toBeCloseTo(4, 5);
    expect(shut.sample(24, 8).surface).toBeCloseTo(2, 5);
    expect(awake(shut)).toBe(0);
    const open = make(false);
    expect(open.sample(8, 8).surface).toBeLessThan(3.9);
    // One side saying it is enough.
    const half = new FlowField(0, 0, 4, 1, 0.5, { level: -10 });
    half.bed.set([3, 3, 1, 1]);
    half.depth.set([1, 1, 1, 1]);
    half.shut[1] = SHUT.e;
    half.hasShut = true;
    steps(half, 100);
    expect(half.depth[1]).toBeCloseTo(1, 6);
  });

  it('the stable step at two cells a tile side: one substep at the defaults of D3, more where gravity asks, counted in the load', () => {
    expect(flowSubsteps({ family: 'flow' })).toBe(1);
    expect(flowSubsteps({ family: 'flow', cell: 1 })).toBe(1);
    expect(flowSubsteps({ family: 'flow', gravity: 20 })).toBe(2);
    expect(automatonLoadMs({ id: 'w', family: 'flow', gravity: 20 })).toBeCloseTo(2 * automatonLoadMs({ id: 'w', family: 'flow' }), 6);
    const r = validateAutomaton({ id: 'w', family: 'flow', gravity: 20 }, { existing: [] });
    expect(r.ok).toBe(false);
    expect(!r.ok && r.reasons.join(' ')).toMatch(/passo stabile/);
    expect(validateAutomata([{ id: 'w', family: 'flow', gravity: 9.8 }]).ok).toBe(true);
    expect(automatonLoadMs({ id: 'w', family: 'flow' })).toBeLessThan(LOAD_BUDGET_MS);
    // A deep basin (12 tiles) shaken hard stays finite and keeps its water at the defaults.
    const f = new FlowField(0, 0, 40, 40, 0.5, { level: -100 });
    f.depth.fill(12);
    f.add(20, 20, 2);
    f.add(21, 20, 2);
    const v0 = f.volume();
    steps(f, 3000);
    expect(f.depth.every((d) => Number.isFinite(d) && d >= 0 && d < 14)).toBe(true);
    expect(Math.abs(f.volume() - v0) / v0).toBeLessThan(1e-5);
  });

  it('seep is a parameter within its limits; the world binds a cell whole and a changed tile again', () => {
    expect(validateAutomaton({ id: 'w', family: 'flow', seep: 2 })).toMatchObject({ ok: true, spec: { seep: 2 } });
    expect(validateAutomaton({ id: 'w', family: 'flow', seep: 9 }).ok).toBe(false);
    const cells = new Map<string, FlowCell>();
    const world: AutomataWorld = {
      seed: 1,
      chunkSize: 18,
      loadedChunks: () => [[0, 0]],
      tileAt: () => 'g',
      groundAt: () => 9,
      seaLevel: () => 0,
      flowCell: (id, c, r) => (id === 'water' ? (cells.get(`${c},${r}`) ?? { bed: 2, depth: 0 }) : undefined),
    };
    cells.set('3,3', { bed: 1, depth: 1, rest: 2 });
    cells.set('5,5', { bed: 0, depth: 0, wall: true });
    cells.set('7,7', { bed: -1, depth: 1, source: true });
    const eng = new AutomataEngine(world, [{ id: 'water', family: 'flow' }]);
    eng.syncWindow();
    const f = eng.gridsOf('water')[0] as FlowField;
    expect(tileWater(f, 3, 3)).toEqual({ bed: 1, depth: 1, source: false, rest: 2 });
    expect(tileWater(f, 5, 5)).toBeUndefined();
    expect(tileWater(f, 7, 7)?.source).toBe(true);
    expect(tileWater(f, 7, 7)?.depth).toBeCloseTo(1, 6);
    expect(tileWater(f, 9, 9)).toEqual({ bed: 2, depth: 0, source: false });
    // The tile changed: bound whole again, and its block wakes.
    f.awake.fill(0);
    cells.set('9,9', { bed: 2, depth: 0.5, rest: 2.5 });
    eng.refreshTile(9, 9);
    expect(tileWater(f, 9, 9)).toEqual({ bed: 2, depth: 0.5, source: false, rest: 2.5 });
    expect(f.awake[f.blockOf(18, 18)]).toBe(1);
    // The level a cell keeps, read again; never for the automaton the world skips.
    cells.set('3,3', { bed: 1, depth: 1, rest: 1.75 });
    eng.refreshRest('water');
    expect(tileWater(f, 3, 3)?.rest).toBe(1.75);
    cells.set('9,9', { bed: 0, depth: 0, wall: true });
    eng.refreshTile(9, 9, 'water');
    expect(tileWater(f, 9, 9)).toBeDefined();
    // A dig: the bed of the tile's cells moves, their water stays.
    expect(eng.moveBed('water', 3, 3, -0.5)).toBe(true);
    expect(tileWater(f, 3, 3)).toMatchObject({ bed: 0.5, depth: 1 });
    expect(FLOW_BLOCK).toBe(16);
  });

  it('what a tile says and how a current pushes, read without trusting it', () => {
    expect(waterSays(4, 1, 0.5)).toBe('w5');
    expect(waterSays(4, 0.3, 0.5)).toBe('l');
    expect(currentHere(3, 4, 1)).toMatchObject({ speed: 1 });
    expect(currentHere(3, 4, 1).vx).toBeCloseTo(0.6, 9);
    expect(currentHere(NaN, Infinity)).toEqual({ vx: 0, vy: 0, speed: 0 });
    expect(currentHere(0.3, 0, CURRENT.swimmer).speed).toBeCloseTo(0.3, 9);
    // Below the slowest swimming: one always gets out of a current (rule 10).
    expect(CURRENT.swimmer).toBeLessThan(0.2 * 6);
    expect(waterSpecOf(undefined)).toBeUndefined();
    expect(waterSpecOf([{ id: 'wind', family: 'wind' }, { id: 'acqua', family: 'flow' }, { id: 'lava', family: 'flow', cell: 1 }])?.id).toBe('acqua');
  });
});

/**
 * The two places the pond of these tests lies across, as open fields with nothing on them (T668: the kernel composes every place, and what it
 * draws there, a building, a wall, another water, is not what these tests are about).
 */
const plainPlaces = (k: Kernel): void => composing(k, ['0,0', '1,0'], (plan) => ({ ...plan, layout: 'fields', structures: [], objects: [], runes: [] }));

async function boot(automata?: object[]): Promise<Kernel> {
  const cfg = JSON.parse(bundledFiles['universe.json']);
  const files = { ...bundledFiles, 'universe.json': JSON.stringify({ ...cfg, rilievo: { mare: 0 }, ...(automata ? { nature: { ...DEFAULT_NATURE, automata } } : {}) }) };
  const k = await Kernel.boot({ files, store: memoryStore(), ai: new MockAiModels() });
  plainPlaces(k);
  for (let i = 0; i < 400 && (k.chunks.get('0,0')?.stage !== 'planned' || k.chunks.get('1,0')?.stage !== 'planned'); i++) {
    k.tick(DT);
    await new Promise((r) => setTimeout(r, 5));
  }
  return k;
}

describe('the world’s water as an automaton (T483)', () => {
  it('a world without a flow keeps water.ts; with one, the pond binds from the plans, stays at rest, and nothing is written', async () => {
    const plain = await boot();
    expect(plain.waterId()).toBeUndefined();
    expect(plain.flowing()).toBe(false);
    expect(plain.currentAt(1, 1)).toBeUndefined();

    const k = await boot([{ id: 'water', family: 'flow' }]);
    expect(k.waterId()).toBe('water');
    expect(k.flowing()).toBe(true);
    const S = k.config.chunkSize;
    const [west, east] = [k.chunks.get('0,0')!, k.chunks.get('1,0')!];
    expect(west.stage).toBe('planned');
    expect(east.stage).toBe('planned');
    const water = Object.keys(k.palette).find((c) => k.palette[c].layer === 'liquid' && k.palette[c].depth === 'shallow')!;
    const pond = (t: string, cols: number[]) => [...t].map((c, i) => (cols.includes(i % S) && i >= 5 * S && i < 11 * S ? water : c)).join('');
    west.tiles = pond(west.tiles, [S - 2, S - 1]);
    east.tiles = pond(east.tiles, [0, 1]);
    k.automata.reset();
    const level = k.groundAt(S - 1, 7) / LEVEL;
    for (let i = 0; i < 30; i++) k.tick(DT);
    // The pond's cells keep the level its plan draws; at rest nothing wakes and nothing goes into the plans.
    const cell = k.waterCellOf(S - 1, 7);
    expect(cell.rest).toBeCloseTo(level * LEVEL, 6);
    expect(cell.depth).toBeGreaterThan(0);
    const f = k.automata.gridsOf('water')[0] as FlowField;
    expect(f.awake.every((a) => a === 0)).toBe(true);
    expect(west.plan!.water ?? {}).toEqual({});
    expect(east.plan!.water ?? {}).toEqual({});
    expect(k.water.moving).toBe(false);
  }, 60_000);

  it('a hollow dug beside the pond fills; the pond keeps its level; the current carries who swims; the plans keep what one sees', async () => {
    const k = await boot([{ id: 'water', family: 'flow' }]);
    const S = k.config.chunkSize;
    const [west, east] = [k.chunks.get('0,0')!, k.chunks.get('1,0')!];
    const water = Object.keys(k.palette).find((c) => k.palette[c].layer === 'liquid' && k.palette[c].depth === 'shallow')!;
    const liquid = (x: number, y: number) => k.palette[k.tileAt(x, y) ?? '']?.layer === 'liquid';
    const pond = (t: string, cols: number[]) => [...t].map((c, i) => (cols.includes(i % S) && i >= 5 * S && i < 11 * S ? water : c)).join('');
    west.tiles = pond(west.tiles, [S - 2, S - 1]);
    east.tiles = pond(east.tiles, [0, 1]);
    k.automata.reset();
    k.tick(DT);
    const before = k.groundAt(S - 1, 7) / LEVEL;
    const hollow: Array<[number, number]> = [];
    for (let r = 5; r < 11; r++) for (const c of [S + 2, S + 3]) hollow.push([c, r]);
    const depth = Math.max(...hollow.map(([c, r]) => k.groundAt(c, r) / LEVEL)) - before + 3;
    for (const [c, r] of hollow) expect(k.dig(c, r, -depth)).toBe(true);
    // water.ts stays still: the dig went into the automaton.
    expect(k.water.moving).toBe(false);
    // The wanderer swims in the pond beside the hollow: the current carries them toward it, east.
    standAt(k, S + 1.3, 7.5);
    const x0 = k.wandererCarpet().x;
    let pushed = 0;
    for (let i = 0; i < 40; i++) {
      k.tick(DT);
      const cur = k.currentAt(S + 1.5, 7.5);
      if (cur) pushed = Math.max(pushed, cur.vx);
    }
    expect(pushed).toBeGreaterThan(0.01);
    expect(k.wandererCarpet().x).toBeGreaterThan(x0);
    expect(k.wandererCarpet().x - x0).toBeLessThanOrEqual(CURRENT.swimmer * 40 * DT + 1e-6);
    // Let it settle: every block asleep.
    const f = () => k.automata.gridsOf('water')[0] as FlowField;
    let n = 0;
    for (; n < 6000 && f().moving; n++) k.tick(DT);
    expect(f().moving).toBe(false);
    for (let i = 0; i < 12; i++) k.tick(DT);
    // The hollow is water; the pond, fed by its springs, is at its level and so is the hollow; its plan was never written.
    for (const [c, r] of hollow) expect(liquid(c, r), `${c},${r}`).toBe(true);
    expect(k.groundAt(S - 1, 7) / LEVEL).toBe(before);
    expect(k.groundAt(S + 3, 8) / LEVEL).toBe(before);
    expect(west.plan!.water ?? {}).toEqual({});
    const rec = east.plan!.water ?? {};
    for (const [c, r] of hollow) {
      const w = rec[String(r * S + (c - S))];
      expect(w, `${c},${r}`).toBeDefined();
      // Land that became water: what it was is kept, the surface is the pond's.
      expect(w![2]).toBeDefined();
      expect(Math.round(w![0] + w![1])).toBe(before);
    }
    expect(Object.keys(east.plan!.digs ?? {}).length).toBe(hollow.length);
    // At rest, no current.
    expect(k.currentAt(S + 1.5, 7.5)?.speed ?? 0).toBeLessThan(1e-3);
  }, 120_000);

  it('a place that leaves the world takes the water on it into its plan; when it comes back its water is there', async () => {
    const k = await boot([{ id: 'water', family: 'flow' }]);
    const S = k.config.chunkSize;
    const east = k.chunks.get('1,0')!;
    // Rain from Lua's primitive on dry land of the east place: a puddle the plan does not have yet.
    const at = { x: S + 9.25, y: 9.25 };
    for (let i = 0; i < 4; i++) {
      for (let j = 0; j < 4; j++) k.fieldAdd('water', at.x + (j % 2) * 0.5, at.y + Math.floor(j / 2) * 0.5, 2);
      k.tick(DT);
    }
    const unload = (k as unknown as { unloadChunk(ch: unknown): void }).unloadChunk.bind(k);
    unload(east);
    const rec = east.plan!.water ?? {};
    expect(Object.keys(rec).length).toBeGreaterThan(0);
    const total = Object.values(rec).reduce((s, w) => s + w[1], 0);
    expect(total).toBeGreaterThan(0);
  }, 60_000);


  it('in molti il server fa scorrere l’acqua; il client sottile ha i suoi livelli, lo stagno dov’è disegnato, e nessuna corrente', async () => {
    const cfg = JSON.parse(bundledFiles['universe.json']);
    const files = { ...bundledFiles, 'universe.json': JSON.stringify({ ...cfg, rilievo: { mare: 0 }, game: { mode: 'multiplayer', death: 3 }, nature: { ...DEFAULT_NATURE, automata: [{ id: 'water', family: 'flow' }] } }) };
    const k = await Kernel.boot({ files, store: memoryStore(), ai: new MockAiModels() });
    plainPlaces(k);
    expect(k.creditRecharge({ eventId: 'evt-acqua', sessionId: 'cs-acqua', wandererId: 'me', crediti: 100, cents: 10_000, timestamp: 0 }).ok).toBe(true);
    const server = new SessionServer(k);
    const { server: s, client: c } = fakeLink();
    server.connect(s);
    const session = new SessionClient(c, { id: 'anna', name: 'Anna' });
    await session.ready;
    const mirror = await Kernel.boot({ files: session.files, store: memoryStore(), ai: new MockAiModels(), mirror: true });
    const thin = new ThinClient(mirror, session);
    const run = (frames: number) => {
      for (let i = 0; i < frames; i++) {
        mirror.tick(DT);
        thin.frame(DT);
        server.tick(DT);
      }
    };
    for (let i = 0; i < 200 && !(k.chunks.get('0,0')?.stage === 'planned' && k.chunks.get('1,0')?.stage === 'planned'); i++) {
      run(1);
      await new Promise((r) => setTimeout(r, 20));
    }
    const S = k.config.chunkSize;
    expect(k.flowing()).toBe(true);
    expect(mirror.flowing()).toBe(false);
    expect(mirror.waterId()).toBe('water');
    // A pond the world makes (a tile a time, as an effect would), and a hollow dug beside it.
    const water = Object.keys(k.palette).find((x) => k.palette[x].layer === 'liquid' && k.palette[x].depth === 'shallow')!;
    for (let r = 5; r < 11; r++) for (const col of [S - 2, S - 1, S, S + 1]) k.setTile(col, r, water);
    run(10);
    const before = k.groundAt(S - 1, 7) / LEVEL;
    const depth = Math.max(...[5, 6, 7, 8, 9, 10].map((r) => k.groundAt(S + 2, r) / LEVEL)) - before + 3;
    for (let r = 5; r < 11; r++) for (const col of [S + 2, S + 3]) expect(k.dig(col, r, -depth)).toBe(true);
    const f = () => k.automata.gridsOf('water')[0] as FlowField;
    for (let n = 0; n < 4000 && f().moving; n++) run(1);
    expect(f().moving).toBe(false);
    run(20);
    // The server's world and the mirror's levels are the same, tile by tile: the pond where it is drawn, the hollow full at its level.
    for (let r = 5; r < 11; r++)
      for (const col of [S - 2, S - 1, S, S + 1, S + 2, S + 3]) {
        expect(mirror.tileAt(col, r), `${col},${r}`).toBe(k.tileAt(col, r));
        expect(mirror.groundAt(col + 0.5, r + 0.5), `${col},${r}`).toBe(k.groundAt(col + 0.5, r + 0.5));
      }
    expect(k.groundAt(S + 3.5, 8.5) / LEVEL).toBe(before);
    expect(mirror.currentAt(S + 1.5, 7.5)).toBeUndefined();
  }, 120_000);


  it('la corrente porta lo scafo non all’ancora, al più CURRENT.hull, e mai contro ciò che lo ferma', async () => {
    const BOAT = 'veicolo.corrente';
    const cfg = JSON.parse(bundledFiles['universe.json']);
    const index = JSON.parse(bundledFiles['models/index.json']);
    index['barca-prova'] = { class: 'object', name: 'Barca di prova' };
    const files = {
      ...bundledFiles,
      'universe.json': JSON.stringify(cfg),
      'models/index.json': JSON.stringify(index, null, 1),
      'models/barca-prova.xml': readFileSync(new URL('./fixtures/barca-prova.xml', import.meta.url), 'utf8').split('\r').join(''),
      [`modules/${BOAT}/manifest.json`]: JSON.stringify({ id: BOAT, name: 'Barca', kind: 'entity', appearance: { glyph: 'B', color: '#8a5a2b', model: 'barca-prova', class: 'object' }, physics: { solid: true, radius: 0.5 }, vehicle: { medium: 'water', speed: 0.5, accel: 4, turn: 1 } }),
    };
    const k = await Kernel.boot({ files, store: memoryStore(), ai: new MockAiModels() });
    for (let i = 0; i < 120 && k.chunks.get('0,0')?.stage !== 'planned'; i++) {
      k.tick(DT);
      await new Promise((r) => setTimeout(r, 15));
    }
    k.carpet()!.active = false;
    const c = k.wandererCarpet();
    const x0 = Math.floor(c.x) + 3, y0 = Math.floor(c.y) + 3;
    const ground = Object.keys(k.palette).find((t) => t !== '?' && !k.palette[t].solid && (k.palette[t].layer ?? 'ground') === 'ground')!;
    for (let r = 0; r <= 12; r++) for (let col = 0; col <= 12; col++) k.setTile(x0 + col, y0 + r, r >= 1 && r <= 11 && col >= 1 && col <= 11 ? 'o' : ground);
    for (const id of k.ecs.query('pos')) {
      const q = k.ecs.get(id, 'pos');
      if (id !== k.wandererEntity && Math.abs(q.x - (x0 + 6.5)) < 14 && Math.abs(q.y - (y0 + 6.5)) < 14) k.ecs.destroy(id);
    }
    const boat = k.spawnModuleEntity(k.modules.get(BOAT)!, x0 + 6.5, y0 + 6.5);
    const fc = k.ecs.get(boat, 'form');
    await k.forms.wait(fc.model, fc.seed, fc.tint);
    k.tick(DT);
    // The current, as the world's water would give it here: three tiles a second east (beyond what a hull takes).
    let asked = 0;
    (k as unknown as { currentAt: Kernel['currentAt'] }).currentAt = (_x, _y, cap = Infinity) => (asked++, currentHere(3, 0, cap));
    const at = () => ({ ...k.ecs.get(boat, 'pos') }) as { x: number; y: number };
    // Nobody aboard: at anchor, nothing carries it.
    const a0 = at();
    for (let i = 0; i < 30; i++) k.tick(DT);
    expect(at()).toEqual(a0);
    // Someone at the helm (the anchor up), nobody pulling: it drifts east at most CURRENT.hull a second, and stops at the bank.
    const b = at();
    const [wx, wy] = toWorld(0, -0.75, 0);
    const { ox, oy } = k.offset();
    const p = k.wandererPos();
    delete p.z;
    Object.assign(p, { x: b.x + wx - ox, y: b.y + wy - oy });
    k.tick(DT);
    await k.perform(boat, 'helm');
    expect(k.ecs.get(boat, 'vehicle').anchored).toBe(false);
    const b0 = at();
    for (let i = 0; i < 60; i++) k.tick(DT);
    const b1 = at();
    expect(asked).toBeGreaterThan(0);
    expect(b1.x - b0.x).toBeGreaterThan(0.5);
    expect(b1.x - b0.x).toBeLessThanOrEqual(CURRENT.hull * 61 * DT + 1e-6);
    expect(Math.abs(b1.y - b0.y)).toBeLessThan(1e-6);
    for (let i = 0; i < 600; i++) k.tick(DT);
    const b2 = at();
    expect(b2.x).toBeLessThan(x0 + 12);
    expect(k.ecs.get(boat, 'vehicle').bumped).toBeUndefined();
  }, 120_000);
});
