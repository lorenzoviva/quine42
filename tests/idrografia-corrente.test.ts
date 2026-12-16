// T705 (ADR-0382): the current and the boats of the hydrography (I5, docs/design/idrografia.md § 6.2). In a world born with its rivers and
// no water automaton the current is the course's: downstream, from the river's width and slope, within `CURRENT`; who swims against it
// goes slower than who swims with it, and is carried downstream when still; a boat of shallow draught on a river four tiles wide goes down
// it, none floats on a brook. With a `flow` the springs of the automaton keep the level of the hydrography, its falls are shut and its
// rapids open, and the current is the automaton's.
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import type { Kernel } from '../src/kernel/kernel';
import { DEEP_WATER, DELTA, LAKE, RIVER, RIVER_CURRENT, riverCurrent, SPRING, type PlaceCourse } from '../src/kernel/course';
import { CURRENT } from '../src/kernel/currents';
import type { Action } from '../src/kernel/input';
import { STEP } from '../src/kernel/network';
import { crossingOf } from '../src/kernel/nature';
import { LEVEL } from '../src/kernel/relief';
import { SHUT, type FlowField } from '../src/kernel/automata';
import { toWorld } from '../src/kernel/vehicle';
import { standAt } from './cala';
import { CURRENT_CELLS, CURRENT_N, currentByte, riverCurrentsInto } from '../src/render/ripplefield';
import { firstSheet, longRivers, placesOf, wateredFiles, wateredWorld } from './idrografia-mondo';
import { memoryStore } from '../src/kernel/repo';

const DT = 1 / 60;
const BOAT = 'test.barca';
type Tile = readonly [number, number];

interface Hidden {
  courseOf(cx: number, cy: number): PlaceCourse | undefined;
  shallowRiverAt(col: number, row: number): boolean;
}
const hidden = (k: Kernel) => k as unknown as Hidden;
const S = 18;
const codeAt = (k: Kernel, x: number, y: number): string | undefined => k.chunks.get(`${Math.floor(x / S)},${Math.floor(y / S)}`)?.tiles[(y - Math.floor(y / S) * S) * S + (x - Math.floor(x / S) * S)];
const swum = (k: Kernel, x: number, y: number) => crossingOf(k.palette[codeAt(k, x, y) ?? '']) === 'swim';
const levelOf = (k: Kernel, x: number, y: number) => Math.round(k.groundAt(x + 0.5, y + 0.5) / LEVEL);

/** The course of a tile of the loaded world: its kind, level, depth, current. */
function courseTile(k: Kernel, x: number, y: number): { kind: number; level: number; depth: number; vx: number; vy: number } | undefined {
  const cx = Math.floor(x / S), cy = Math.floor(y / S);
  const co = hidden(k).courseOf(cx, cy);
  if (!co) return undefined;
  const i = (y - cy * S) * S + (x - cx * S);
  return { kind: co.kind[i], level: co.level[i], depth: co.depth[i], vx: co.current[2 * i], vy: co.current[2 * i + 1] };
}

/** The places of the longest rivers of the first sheet near the origin, planned. */
async function riverPlaces(k: Kernel, rivers = 4, within = 9, each = 6): Promise<Array<[number, number]>> {
  await k.planAhead(0, 0);
  const sheet = firstSheet(k);
  const out = new Map<string, [number, number]>();
  for (const rv of longRivers(sheet).slice(0, rivers)) for (const p of placesOf(sheet, rv).filter(([x, y]) => Math.hypot(x, y) < within).slice(0, each)) out.set(p.join(), p);
  for (const [cx, cy] of out.values()) await k.planAhead(cx, cy);
  return [...out.values()];
}

/** The tiles of a river in the places given whose current runs along an axis, with `run` tiles of water at a level within a step on both sides. */
function straightReaches(k: Kernel, places: ReadonlyArray<readonly [number, number]>, run: number, deep = false): Array<{ at: Tile; axis: Tile }> {
  const out: Array<{ at: Tile; axis: Tile }> = [];
  for (const [cx, cy] of places)
    for (let r = 0; r < S; r++)
      for (let c = 0; c < S; c++) {
        const x = cx * S + c, y = cy * S + r;
        const t = courseTile(k, x, y);
        if (!t || t.kind !== RIVER || !swum(k, x, y)) continue;
        const ax: Tile = Math.abs(t.vx) >= Math.abs(t.vy) ? [Math.sign(t.vx), 0] : [0, Math.sign(t.vy)];
        if (!ax[0] && !ax[1]) continue;
        // The current along its axis, and the water of the reach around it, both ways and a tile to each side, at the same level within a step.
        if (Math.hypot(t.vx, t.vy) * 0.9 > Math.abs(t.vx * ax[0] + t.vy * ax[1]) * 1.1) continue;
        const lv = levelOf(k, x, y);
        let ok = true;
        for (let s = -run; s <= run && ok; s++)
          for (let w = -1; w <= 1 && ok; w++) {
            const nx = x + ax[0] * s + ax[1] * w, ny = y + ax[1] * s + ax[0] * w;
            const n = courseTile(k, nx, ny);
            ok = !!n && n.kind === RIVER && swum(k, nx, ny) && Math.abs(levelOf(k, nx, ny) - lv) <= 0 && (!deep || n.depth >= DEEP_WATER);
          }
        if (ok) out.push({ at: [x, y], axis: ax });
      }
  return out;
}

describe('la corrente dei fiumi dall’idrografia (T705)', () => {
  it('va a valle, dalla larghezza e dalla pendenza, entro i tetti; i laghi e le sorgenti sono fermi', async () => {
    expect(riverCurrent(1, 0)).toBeCloseTo(RIVER_CURRENT.base + RIVER_CURRENT.width, 6);
    expect(riverCurrent(4, 0)).toBeGreaterThan(riverCurrent(1, 0));
    expect(riverCurrent(4, 2)).toBeGreaterThan(riverCurrent(4, 0));
    // A fall counts as the fastest rapids; nothing beyond the hull's cap; nothing that is not a number breaks it (rule 7).
    expect(riverCurrent(4, 20)).toBe(riverCurrent(4, STEP));
    expect(riverCurrent(99, 99)).toBeLessThanOrEqual(CURRENT.hull);
    expect(riverCurrent(NaN, NaN)).toBeCloseTo(riverCurrent(1, 0), 6);
    for (const [nature, seed] of [['hills', 7], ['true', 7]] as const) {
      const k = await wateredWorld(nature, seed);
      const places = await riverPlaces(k);
      let runs = 0, down = 0, still = 0;
      for (const [cx, cy] of places) {
        const co = hidden(k).courseOf(cx, cy)!;
        expect(co).toBeDefined();
        for (let i = 0; i < S * S; i++) {
          const v = Math.hypot(co.current[2 * i], co.current[2 * i + 1]);
          const kind = co.kind[i];
          if (kind === LAKE || kind === SPRING || (kind !== RIVER && kind !== DELTA)) {
            expect(v, `${nature} ${cx},${cy} casella ${i} tipo ${kind}`).toBe(0);
            if (kind === LAKE || kind === SPRING) still++;
            continue;
          }
          expect(v).toBeGreaterThanOrEqual(RIVER_CURRENT.base);
          expect(v).toBeLessThanOrEqual(CURRENT.hull + 1e-6);
          runs++;
          // Downstream: a tile and a half along it, the water of the course is no higher.
          const x = cx * S + (i % S), y = cy * S + Math.floor(i / S);
          const nx = Math.floor(x + 0.5 + (1.5 * co.current[2 * i]) / v), ny = Math.floor(y + 0.5 + (1.5 * co.current[2 * i + 1]) / v);
          const n = courseTile(k, nx, ny);
          if (n && (n.kind === RIVER || n.kind === DELTA)) {
            expect(n.level, `${nature}: da ${x},${y} (${co.level[i]}) verso ${nx},${ny}`).toBeLessThanOrEqual(co.level[i]);
            down++;
          }
        }
      }
      expect(runs).toBeGreaterThan(200);
      expect(down).toBeGreaterThan(runs / 2);
      void still;
    }
  }, 300_000);

  it('in un mondo nuovo si nuota controcorrente più piano, e chi sta fermo la corrente lo porta a valle', async () => {
    const k = await wateredWorld('hills', 7);
    const places = await riverPlaces(k);
    const reaches = straightReaches(k, places, 3);
    expect(reaches.length).toBeGreaterThan(5);
    k.carpet()!.active = false;
    const keyOf = ([ax, ay]: Tile, sign: number): Action => (ax * sign > 0 ? 'right' : ax * sign < 0 ? 'left' : ay * sign > 0 ? 'down' : 'up');
    const along = ([ax, ay]: Tile, a: { x: number; y: number }, b: { x: number; y: number }) => (b.x - a.x) * ax + (b.y - a.y) * ay;
    let tried = 0;
    for (const { at, axis } of reaches.slice(0, 4)) {
      const [x, y] = at;
      const cur = k.currentAt(x + 0.5, y + 0.5, CURRENT.swimmer)!;
      expect(cur).toBeDefined();
      expect(cur.speed).toBeGreaterThan(0);
      expect(cur.speed).toBeLessThanOrEqual(CURRENT.swimmer);
      // Still in the water: carried downstream, never faster than the cap.
      standAt(k, x + 0.5, y + 0.5);
      k.tick(DT);
      expect(k.swimming(), `${x},${y} si nuota`).toBe(true);
      const s0 = { ...k.wandererCarpet() };
      for (let i = 0; i < 30; i++) k.tick(DT);
      const drift = along(axis, s0, k.wandererCarpet());
      expect(drift, `${x},${y}`).toBeGreaterThan(0.05);
      expect(drift).toBeLessThanOrEqual(CURRENT.swimmer * 31 * DT + 1e-6);
      // With the current and against it, the same strokes.
      const swim = (sign: number): number => {
        standAt(k, x + 0.5, y + 0.5);
        k.tick(DT);
        const a = { ...k.wandererCarpet() };
        const key = keyOf(axis, sign);
        k.input.setHeld(key, true);
        for (let i = 0; i < 30; i++) k.tick(DT);
        k.input.setHeld(key, false);
        return along(axis, a, k.wandererCarpet()) * sign;
      };
      const withIt = swim(1), against = swim(-1);
      expect(against, `${x},${y}: controcorrente ${against.toFixed(2)}, a favore ${withIt.toFixed(2)}`).toBeLessThan(withIt - 0.1);
      // One always swims out of a current (rule 10): against it, one still goes forward.
      expect(against).toBeGreaterThan(0);
      tried++;
    }
    expect(tried).toBeGreaterThan(0);
  }, 300_000);

  it('una barca di pescaggio basso scende un fiume largo; su un ruscello nessuno scafo galleggia', async () => {
    const files = wateredFiles('hills', 7);
    const index = JSON.parse(files['models/index.json']);
    index['barca-prova'] = { class: 'object', name: 'Barca di prova' };
    Object.assign(files, {
      'models/index.json': JSON.stringify(index, null, 1),
      'models/barca-prova.xml': readFileSync(new URL('./fixtures/barca-prova.xml', import.meta.url), 'utf8').split('\r').join(''),
      [`modules/${BOAT}/manifest.json`]: JSON.stringify({ id: BOAT, name: 'Barca', kind: 'entity', appearance: { glyph: 'B', color: '#8a5a2b', model: 'barca-prova', class: 'object' }, physics: { solid: true, radius: 0.5 }, vehicle: { medium: 'water', speed: 0.5, accel: 4, turn: 1, draught: 'shallow' } }),
    });
    const k = await wateredWorld('hills', 7, undefined, memoryStore(), files);
    const places = await riverPlaces(k);
    // A brook is too shallow for a hull; a river four tiles wide is not.
    let brooks = 0, rivers = 0;
    for (const [cx, cy] of places)
      for (let i = 0; i < S * S; i++) {
        const x = cx * S + (i % S), y = cy * S + Math.floor(i / S);
        const t = courseTile(k, x, y);
        if (!t || t.kind !== RIVER || !swum(k, x, y)) continue;
        expect(hidden(k).shallowRiverAt(x, y), `${x},${y} profondità ${t.depth}`).toBe(t.depth < DEEP_WATER);
        if (t.depth < DEEP_WATER) brooks++;
        else rivers++;
      }
    expect(rivers).toBeGreaterThan(50);
    void brooks;
    const reaches = straightReaches(k, places, 4, true);
    expect(reaches.length).toBeGreaterThan(0);
    const { at, axis } = reaches[0];
    const [x, y] = at;
    k.carpet()!.active = false;
    standAt(k, x - 3 * axis[1] + 0.5, y - 3 * axis[0] + 0.5);
    k.tick(DT);
    const boat = k.spawnModuleEntity(k.modules.get(BOAT)!, x + 0.5, y + 0.5);
    const fc = k.ecs.get(boat, 'form');
    await k.forms.wait(fc.model, fc.seed, fc.tint);
    k.tick(DT);
    const pos = () => ({ ...k.ecs.get(boat, 'pos') }) as { x: number; y: number };
    // Nobody aboard: at anchor.
    const a0 = pos();
    for (let i = 0; i < 20; i++) k.tick(DT);
    expect(pos()).toEqual(a0);
    // At the helm, nobody pulling: the river carries it downstream.
    const b = pos();
    const [wx, wy] = toWorld(0, -0.75, 0);
    const { ox, oy } = k.offset();
    const p = k.wandererPos();
    delete p.z;
    Object.assign(p, { x: b.x + wx - ox, y: b.y + wy - oy });
    k.tick(DT);
    await k.perform(boat, 'helm');
    expect(k.ecs.get(boat, 'vehicle').anchored).toBe(false);
    const b0 = pos();
    for (let i = 0; i < 90; i++) k.tick(DT);
    const b1 = pos();
    const went = (b1.x - b0.x) * axis[0] + (b1.y - b0.y) * axis[1];
    expect(went, `la barca da ${b0.x.toFixed(2)},${b0.y.toFixed(2)} a ${b1.x.toFixed(2)},${b1.y.toFixed(2)}`).toBeGreaterThan(0.3);
    expect(Math.hypot(b1.x - b0.x, b1.y - b0.y)).toBeLessThanOrEqual(CURRENT.hull * 91 * DT + 1e-6);
    expect(levelOf(k, Math.floor(b1.x), Math.floor(b1.y))).toBeLessThanOrEqual(levelOf(k, Math.floor(b0.x), Math.floor(b0.y)));
  }, 300_000);
});

describe('con un flow la corrente nasce dall’automa (T705)', () => {
  it('le sorgenti del disegno tengono il pelo dell’idrografia, le cascate chiuse, le rapide aperte; la corrente è dell’automa', async () => {
    // The true relief: its rivers run down rapids and falls near the start (the hills of the seed 7 are flat there).
    const files = wateredFiles('true', 7);
    const cfg = JSON.parse(files['universe.json']);
    files['universe.json'] = JSON.stringify({ ...cfg, nature: { ...cfg.nature, automata: [{ id: 'water', family: 'flow' }] } }, null, 2) + '\n';
    const k = await wateredWorld('true', 7, undefined, memoryStore(), files);
    expect(k.waterId()).toBe('water');
    const places = await riverPlaces(k);
    // The rapids and the falls between two tiles of a river side by side.
    const rapids: Array<{ hi: Tile; lo: Tile }> = [];
    let falls = 0, held = 0;
    for (const [cx, cy] of places)
      for (let r = 0; r < S; r++)
        for (let c = 0; c < S; c++) {
          const x = cx * S + c, y = cy * S + r;
          const t = courseTile(k, x, y);
          if (!t || t.kind === 0 || !swum(k, x, y)) continue;
          // The springs of the automaton keep the surface of the hydrography.
          const cell = k.waterCellOf(x, y);
          if (cell.rest !== undefined) {
            expect(cell.rest / LEVEL, `${x},${y}`).toBeCloseTo(t.level, 6);
            held++;
          }
          for (const [dx, dy, bit] of [[1, 0, SHUT.e], [0, 1, SHUT.s]] as const) {
            const n = courseTile(k, x + dx, y + dy);
            if (!n || n.kind === 0 || !swum(k, x + dx, y + dy)) continue;
            const gap = Math.abs(levelOf(k, x, y) - levelOf(k, x + dx, y + dy));
            const shut = !!((cell.shut ?? 0) & bit);
            expect(shut, `${x},${y} → ${x + dx},${y + dy}: ${gap} livelli`).toBe(gap > STEP);
            if (gap > STEP) falls++;
            else if (gap > 0) rapids.push(levelOf(k, x, y) > levelOf(k, x + dx, y + dy) ? { hi: [x, y], lo: [x + dx, y + dy] } : { hi: [x + dx, y + dy], lo: [x, y] });
          }
        }

    expect(held).toBeGreaterThan(100);
    expect(rapids.length).toBeGreaterThan(0);
    void falls;
    // At a rapid the water runs from the higher stretch to the lower: the current is the automaton's, not the course's.
    const { hi, lo } = rapids[0];
    k.carpet()!.active = false;
    standAt(k, hi[0] + 0.5, hi[1] + 0.5);
    let best = 0;
    for (let i = 0; i < 240; i++) {
      k.tick(DT);
      const f = k.automata.gridsOf('water')[0] as FlowField | undefined;
      if (!f) continue;
      const cur = k.currentAt((hi[0] + lo[0]) / 2 + 0.5, (hi[1] + lo[1]) / 2 + 0.5);
      if (cur) best = Math.max(best, cur.vx * (lo[0] - hi[0]) + cur.vy * (lo[1] - hi[1]));
    }
    expect(best, `rapida ${hi} → ${lo}`).toBeGreaterThan(0.01);
  }, 300_000);
});

describe('la corrente dei fiumi a schermo (T705)', () => {
  it('ogni casella di fiume dà la sua corrente alle sue celle, il resto è fermo', () => {
    const out = new Uint8Array(CURRENT_N * CURRENT_N * 4);
    const at: [number, number] = [-10, 5];
    const moving = riverCurrentsInto(out, at, (x, y) => (Math.floor(x) === -8 && Math.floor(y) === 7 ? { vx: 0.5, vy: -0.25 } : undefined));
    expect(moving).toBe(CURRENT_CELLS * CURRENT_CELLS);
    let set = 0;
    for (let o = 0; o < out.length; o += 4) {
      expect(out[o + 3]).toBe(255);
      if (out[o] !== 128 || out[o + 1] !== 128) {
        set++;
        expect(out[o]).toBe(currentByte(0.5));
        expect(out[o + 1]).toBe(currentByte(-0.25));
      }
    }
    expect(set).toBe(CURRENT_CELLS * CURRENT_CELLS);
  });
});
