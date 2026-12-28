// T731 (ADR-0399, C9 of the chain of docs/design/catena-delle-scale.md § 8.2): the spots of the seats of the nets. On the kerb tile of a
// sidewalk of two the furniture, at the inner corners of the nodes the signs with the names of the streets from the reserve, in the parking
// lane the vehicles; the three guarantees of the kernel: never on the carriageway nor before a door, a body and a half free on the sidewalk,
// every thing with its origin. In a town of a universe born with its kinds of net:
//   - nothing on the carriageway, the sidewalk always walked from end to end (no thing parts it), the free way beside every thing;
//   - the signs read without a call, the name of the street the same on every sign along it, kept in the reserve;
//   - the same spots in two orders of planning; taken, a thing does not come back;
// and pure: the spots on a seat drawn by hand, the doors cleared, the manifest's `spot`, the spots of a plan read without trusting them.
import { describe, expect, it } from 'vitest';
import { Kernel, type Chunk } from '../src/kernel/kernel';
import { memoryStore } from '../src/kernel/repo';
import { MemoryChunks } from '../src/kernel/chunks';
import { MockAiModels } from '../src/kernel/ai/mock';
import type { TextCall } from '../src/kernel/ai/models';
import { NAMES_FILE, readNames, writeNames, type NameEntry } from '../src/kernel/names';
import { STRIPS, SPOT_PLACES, netErrors, type StripKind } from '../src/kernel/worldnet';
import { DEFAULT_SPOTS, SPOT_FREE, SPOT_RADIUS, bankSeatSpots, fronting, readPlanSpots, seatSpots, spotFree, spotNamesErrors, spotPoint, spotWhat } from '../src/kernel/netspots';
import { Validator } from '../src/kernel/validator';
import { wateredFiles } from './idrografia-mondo';
import { planAll, townSite, withNets, withTown } from './reti-luoghi-criteri';

type Files = Record<string, string>;

async function boot(files: Files, chunks = new MemoryChunks()) {
  const ai = new MockAiModels();
  const calls: string[] = [];
  const text = ai.text.bind(ai);
  ai.text = (call: TextCall) => (calls.push(call.task ?? ''), text(call));
  const k = await Kernel.boot({ files, store: memoryStore(), ai, chunks });
  calls.length = 0;
  return { k, calls };
}

const square = (cx: number, cy: number, r: number): Array<[number, number]> => {
  const out: Array<[number, number]> = [];
  for (let y = cy - r; y <= cy + r; y++) for (let x = cx - r; x <= cx + r; x++) out.push([x, y]);
  return out;
};

/** A thing of the library: an entity with a body of radius `r`, made for the spots named. */
const thing = (id: string, name: string, r: number, spot?: string[], extra: Record<string, unknown> = {}): [string, string] => [
  `modules/${id}/manifest.json`,
  JSON.stringify({ id, name, kind: 'entity', version: '0.1.0', description: name, appearance: { glyph: 'i', color: '#888888', look: name }, physics: { solid: true, radius: r }, ...(spot ? { spot } : {}), ...extra }, null, 2) + '\n',
];

/** The streets of the town in the reserve, and a line. */
const ROADS: NameEntry[] = ['Via dei Cordai', 'Corso Garibaldi', 'Vicolo del Forno', 'Via delle Monache', 'Via San Biagio', 'Via della Neve', 'Via dei Pescatori', 'Calata del Porto', 'Via Tribunali', 'Via Duomo', 'Vico Lungo', 'Via del Pozzo'].map((name) => ({ name, kind: 'road' as const, region: 'citta-di-prova' }));

/** A hills world born with its hydrography and the highroad and streets of reference, a town on its best grass, its streets in the reserve, a lamp and a booth made for the spots. */
async function townWorld(seed: number): Promise<{ files: Files; town: [number, number] }> {
  const base = wateredFiles('hills', seed);
  const { k } = await boot(base);
  const town = townSite(k);
  const files: Files = {
    ...withTown(withNets(base, ['net.road', 'net.street']), town, 2),
    [NAMES_FILE]: writeNames([...readNames(base), ...ROADS]),
    ...Object.fromEntries([
      thing('obj.lampione', 'Lampione', 0.2, ['road.lamp']),
      thing('obj.cabina', 'Cabina', 0.45, ['road.furniture']),
      // Too wide for the kerb of a sidewalk of two: it would leave less than a body and a half (the second guarantee).
      thing('obj.edicola', 'Edicola', 0.5, ['road.furniture']),
    ]),
  };
  return { files, town };
}

const SPOT_ORIGIN = /#[kt]\d+$/;

describe('i posti delle sedi sui marciapiedi (T731)', () => {
  it('in città: niente in carreggiata, il marciapiede sempre percorso, la via libera accanto a ogni cosa, i cartelli letti senza chiamate', async () => {
    const seed = 1337;
    const { files, town } = await townWorld(seed);
    const { k, calls } = await boot(files);
    const places = square(town[0], town[1], 2);
    await planAll(k, places);
    expect(k.faults.list()).toEqual([]);
    const S = k.config.chunkSize;
    const stripAt = (x: number, y: number): StripKind | undefined => {
      const ch = k.chunks.get(`${Math.floor(x / S)},${Math.floor(y / S)}`) as Chunk | undefined;
      const i = (Math.floor(y) - (ch?.cy ?? 0) * S) * S + (Math.floor(x) - (ch?.cx ?? 0) * S);
      return ch?.seat?.held.has(i) && ch.seat.strips[i] ? STRIPS[ch.seat.strips[i] - 1] : undefined;
    };
    const things = k.ecs.query('origin', 'pos').filter((id) => SPOT_ORIGIN.test(String(k.ecs.get(id, 'origin').key)));
    expect(things.length, 'cose sui posti').toBeGreaterThan(5);
    const occupied = new Set<string>();
    for (const id of things) {
      const p = k.ecs.get(id, 'pos');
      occupied.add(`${Math.floor(p.x)},${Math.floor(p.y)}`);
    }
    const kinds = new Map<string, number>();
    for (const id of things) {
      const p = k.ecs.get(id, 'pos');
      const mod = k.ecs.get(id, 'module')?.id as string | undefined;
      kinds.set(mod ?? 'model', (kinds.get(mod ?? 'model') ?? 0) + 1);
      const strip = stripAt(p.x, p.y);
      // Where a road has a verge and no sidewalk, the stop of what goes along it and what stands at its corners are on the ground just past the verge (T839): what is wide goes along that.
      if (strip === undefined && ['object.road-stop', 'object.sign', 'object.signpost', 'object.signal'].includes(String(mod))) {
        const around = [-1, 0, 1].flatMap((dy) => [-1, 0, 1].map((dx) => stripAt(Math.floor(p.x) + dx + 0.5, Math.floor(p.y) + dy + 0.5)));
        expect(around, `${mod} in ${p.x.toFixed(2)},${p.y.toFixed(2)}`).toContain('verge');
        expect(around, `${mod} in ${p.x.toFixed(2)},${p.y.toFixed(2)}`).not.toContain('roadway');
        continue;
      }
      // Never on the carriageway, the rail, the parking lane (but a vehicle), a bridge.
      expect(['sidewalk', 'verge', 'platform'], `${mod} in ${p.x.toFixed(2)},${p.y.toFixed(2)} su ${strip}`).toContain(strip);
      expect(mod).not.toBe('obj.edicola');
      const r = Number(k.ecs.get(id, 'body')?.r ?? 0.4);
      expect(r).toBeLessThanOrEqual(SPOT_RADIUS);
      if (strip !== 'sidewalk') continue;
      // The kerb of a sidewalk of two: towards the carriageway one way, behind it the sidewalk, free; the way beside it a body and a half.
      const tx = Math.floor(p.x), ty = Math.floor(p.y);
      const toward = ([[-1, 0], [1, 0], [0, -1], [0, 1]] as const).filter(([dx, dy]) => stripAt(tx + dx + 0.5, ty + dy + 0.5) === 'roadway');
      expect(toward.length, `${mod} in ${tx},${ty}`).toBeGreaterThan(0);
      for (const [dx, dy] of toward) {
        expect(stripAt(tx - dx + 0.5, ty - dy + 0.5), `dietro ${tx},${ty}`).toBe('sidewalk');
        expect(occupied.has(`${tx - dx},${ty - dy}`), `dietro ${tx},${ty} è libero`).toBe(false);
        // From the thing's edge to the far edge of the sidewalk.
        const free = dx ? (dx < 0 ? tx + 2 - (p.x + r) : p.x - r - (tx - 1)) : dy < 0 ? ty + 2 - (p.y + r) : p.y - r - (ty - 1);
        expect(free, `la via accanto a ${mod} in ${tx},${ty}`).toBeGreaterThanOrEqual(SPOT_FREE - 1e-6);
      }
    }
    expect(kinds.get('obj.lampione') ?? 0, 'i lampioni').toBeGreaterThan(0);
    expect(kinds.get(Kernel.SIGN_MODULE) ?? 0, 'i cartelli').toBeGreaterThan(0);
    // The sidewalk is walked from end to end: the things on it part none of its stretches.
    const sidewalk = new Set<string>();
    for (const [cx, cy] of places) {
      const ch = k.chunks.get(`${cx},${cy}`) as Chunk;
      for (const i of ch.seat?.held ?? []) if (STRIPS[ch.seat!.strips[i] - 1] === 'sidewalk') sidewalk.add(`${cx * S + (i % S)},${cy * S + Math.floor(i / S)}`);
    }
    const parts = (cells: Set<string>): number => {
      const seen = new Set<string>();
      let n = 0;
      for (const c of cells) {
        if (seen.has(c)) continue;
        n++;
        const todo = [c];
        seen.add(c);
        while (todo.length) {
          const [x, y] = todo.pop()!.split(',').map(Number);
          for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
            const o = `${x + dx},${y + dy}`;
            if (cells.has(o) && !seen.has(o)) (seen.add(o), todo.push(o));
          }
        }
      }
      return n;
    };
    expect(sidewalk.size).toBeGreaterThan(100);
    expect(parts(new Set([...sidewalk].filter((c) => !occupied.has(c))))).toBe(parts(sidewalk));
    // The signs: read without a call, the names of the reserve, kept where they went.
    const signs = things.filter((id) => k.ecs.get(id, 'module')?.id === Kernel.SIGN_MODULE);
    expect(signs.length).toBeGreaterThan(0);
    const roads = new Set(ROADS.map((r) => r.name));
    let said = '';
    k.bus.on('ui:dialog', ({ text }: { text: string }) => (said = text));
    calls.length = 0;
    for (const id of signs.slice(0, 4)) {
      const text: string = k.ecs.get(id, 'sign').text;
      for (const n of text.split(' · ')) expect(roads.has(n), n).toBe(true);
      await k.perform(id, 'leggi');
      expect(said).toBe(`«${text}»`);
    }
    expect(calls).toEqual([]);
    const kept = readNames(k.files).filter((e) => e.kind === 'road' && e.at);
    expect(kept.length).toBeGreaterThan(0);
    for (const e of kept) expect(e.at).toMatch(/^road:net\.(street|road):[xy]-?\d+:/);
    // Lua reads the spots of the sidewalks where a thing stands (`world.net_spots`, T762 after T732): the tile of each sign, its rule, its net.
    const host = (k as unknown as { sandbox: { host: { net_spots(x: unknown, y: unknown, r: unknown, spot?: unknown): unknown } } }).sandbox.host;
    const sp = k.ecs.get(signs[0], 'pos');
    const seen = host.net_spots(sp.x, sp.y, 8) as Array<{ x: number; y: number; spot: string; name: string; net: string; facing: number }>;
    expect(seen).toContainEqual(expect.objectContaining({ x: Math.floor(sp.x), y: Math.floor(sp.y), spot: 'corner', name: 'road.sign' }));
    for (const s of seen) expect([0, 1, 2, 3]).toContain(s.facing), expect(s.net).toMatch(/^net\./);
    const corners = host.net_spots(sp.x, sp.y, 8, 'corner') as Array<{ spot: string }>;
    expect(corners.length).toBeGreaterThan(0);
    for (const s of corners) expect(s.spot).toBe('corner');
    // A thing broken does not come back: its origin is consumed, the place laid again has one fewer.
    const lamp = things.find((id) => k.ecs.get(id, 'module')?.id === 'obj.lampione')!;
    const origin = k.ecs.get(lamp, 'origin').key as string;
    const key = origin.split('#')[0];
    (k as unknown as { breakEntity(id: number): void }).breakEntity(lamp);
    const ch = k.chunks.get(key) as Chunk;
    (k as unknown as { applyPlan(ch: Chunk, plan: unknown): void }).applyPlan(ch, ch.plan!);
    expect(k.ecs.query('origin').some((id) => k.ecs.get(id, 'origin').key === origin)).toBe(false);
  }, 600_000);

  it('due ordini, gli stessi posti; un universo senza reti non ne ha', async () => {
    const { files, town } = await townWorld(42);
    const places = square(town[0], town[1], 1);
    const spotsOf = async (order: Array<[number, number]>) => {
      const { k } = await boot(files);
      await planAll(k, order);
      return Object.fromEntries(places.map(([x, y]) => [`${x},${y}`, (k.chunks.get(`${x},${y}`)?.plan?.spots ?? []).map((s) => `${s.tile}:${s.module ?? s.model}:${s.x},${s.y}:${s.sign ? 'cartello' : ''}`)]));
    };
    const one = await spotsOf(places);
    const two = await spotsOf([...places].reverse());
    expect(two).toEqual(one);
    expect(Object.values(one).flat().length).toBeGreaterThan(0);
    // Without kinds of net no place has spots, and nothing of them is written.
    const { k } = await boot(wateredFiles('hills', 42));
    await planAll(k, [[town[0], town[1]]]);
    expect(k.chunks.get(`${town[0]},${town[1]}`)?.plan?.spots).toBeUndefined();
  }, 600_000);
});

describe('i posti, puri (T731)', () => {
  /** A place of 18 with a street of reference on its north and west sides: roadway 0-1, sidewalk 2-3, the node in its north-west corner. */
  const ground = (S = 18) => {
    const held = new Set<number>();
    const strips = new Uint8Array(S * S), nodes = new Uint8Array(S * S), net = new Uint8Array(S * S);
    const put = (c: number, r: number, k: StripKind) => {
      const i = r * S + c;
      held.add(i);
      strips[i] = STRIPS.indexOf(k) + 1;
      net[i] = 1;
      if (c < 4 && r < 4) nodes[i] = 1;
    };
    for (let c = 0; c < S; c++) for (let r = 0; r < 4; r++) put(c, r, r < 2 ? 'roadway' : 'sidewalk');
    for (let r = 4; r < S; r++) for (let c = 0; c < 4; c++) put(c, r, c < 2 ? 'roadway' : 'sidewalk');
    // The node: the roadways cross, the sidewalk in its inner corner.
    for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) put(c, r, c < 2 || r < 2 ? 'roadway' : 'sidewalk');
    return { held, closed: new Set<number>(), strips, nodes, net, nets: ['net.street'], bridges: [] as number[] };
  };

  it('il bordo del marciapiede verso la carreggiata, mai quello verso il muro; il cartello nell’angolo; il ritmo sulle coordinate del mondo', () => {
    const S = 18;
    const g = ground();
    const spots = seatSpots({ size: S, cx: 3, cy: 5, seed: 7, ground: g, rules: () => DEFAULT_SPOTS, doors: [] });
    expect(spots.length).toBeGreaterThan(2);
    for (const s of spots) {
      const c = s.tile % S, r = Math.floor(s.tile / S);
      if (s.place === 'corner') {
        expect([c, r]).toEqual([2, 2]);
        expect(s.name).toBe('road.sign');
        expect(s.sides.sort()).toEqual([0, 2]);
        continue;
      }
      expect(s.place).toBe('kerb');
      // The kerb tile: row 2 of the north sidewalk, column 2 of the west one; never the row or column 3, the wall's.
      expect(r === 2 || c === 2, `${c},${r}`).toBe(true);
      expect(r !== 3 && c !== 3).toBe(true);
      expect(['road.lamp', 'road.furniture', 'road.prop']).toContain(s.name);
    }
    // The lamps along the north sidewalk at their step, counted on the coordinate of the world: a place further along goes on with them.
    const lamps = spots.filter((s) => s.name === 'road.lamp' && Math.floor(s.tile / S) === 2).map((s) => 3 * S + (s.tile % S));
    for (let i = 1; i < lamps.length; i++) expect(lamps[i] - lamps[i - 1]).toBe(8);
    const next = seatSpots({ size: S, cx: 4, cy: 5, seed: 7, ground: g, rules: () => DEFAULT_SPOTS, doors: [] }).filter((s) => s.name === 'road.lamp' && Math.floor(s.tile / S) === 2).map((s) => 4 * S + (s.tile % S));
    if (lamps.length && next.length) expect((next[0] - lamps[lamps.length - 1]) % 8).toBe(0);
  });

  it('niente davanti a una porta, a un varco, a uno sbocco: la sede davanti sgombra fino in fondo', () => {
    const S = 18;
    const g = ground();
    // A door of a lot at (9, 6), facing north to the street two tiles away.
    const door = 6 * S + 9;
    const clear = fronting(S, g.held, [door]);
    for (const r of [0, 1, 2, 3]) for (const c of [8, 9, 10]) expect(clear.has(r * S + c), `${c},${r}`).toBe(true);
    expect(clear.has(2 * S + 12)).toBe(false);
    const rules = () => [{ spot: 'kerb' as const, name: 'road.lamp', every: 2 }];
    const all = seatSpots({ size: S, cx: 0, cy: 0, seed: 1, ground: g, rules, doors: [] }).map((s) => s.tile);
    const before = seatSpots({ size: S, cx: 0, cy: 0, seed: 1, ground: g, rules, doors: [door] }).map((s) => s.tile);
    expect(all.some((t) => clear.has(t))).toBe(true);
    expect(before.some((t) => clear.has(t))).toBe(false);
    // A door too far from the seat clears nothing.
    expect(fronting(S, g.held, [12 * S + 12]).size).toBe(0);
  });

  it('i posti della riva fra i posti delle sedi (T761): verso l’acqua, mai su un ponte né davanti a una porta, solo con la casella dietro camminata', () => {
    const S = 18;
    // A river along row 9; the bank on rows 7-8 (a path of two), the tile by the water on row 8.
    const held = new Set<number>(), strips = new Uint8Array(S * S), nodes = new Uint8Array(S * S), net = new Uint8Array(S * S);
    for (let c = 0; c < S; c++) for (const r of [7, 8]) (held.add(r * S + c), (strips[r * S + c] = STRIPS.indexOf('path') + 1), (net[r * S + c] = 1));
    const spot = (i: number, s: 'mill' | 'wash' | 'jetty') => ({ spot: s, name: `river.${s}`, net: 'net.alzaia', i, water: i + S, facing: 3 as const });
    const g = { held, closed: new Set<number>(), strips, nodes, net, nets: ['net.alzaia'], bridges: [] as number[], spots: [spot(8 * S + 3, 'mill'), spot(8 * S + 9, 'wash'), spot(8 * S + 14, 'jetty')] };
    const all = bankSeatSpots({ size: S, ground: g, doors: [] });
    expect(all.map((x) => [x.tile, x.place, x.name, x.dx, x.dy, x.sides.length])).toEqual([
      [8 * S + 3, 'mill', 'river.mill', 0, 1, 0],
      [8 * S + 9, 'wash', 'river.wash', 0, 1, 0],
      [8 * S + 14, 'jetty', 'river.jetty', 0, 1, 0],
    ]);
    expect(all.every((x) => SPOT_PLACES.includes(x.place) && spotWhat(x.place, x.name) === 'thing')).toBe(true);
    // Leaning towards the water: the way behind it stays a body and a half wide.
    const at = spotPoint(all[0], S, SPOT_RADIUS);
    expect(at.y).toBeGreaterThan(8.5);
    expect(spotFree(SPOT_RADIUS)).toBeGreaterThanOrEqual(SPOT_FREE - 1e-9);
    // The tile behind not of the seat (a bank of one tile), a bridge, a door before it: none.
    held.delete(7 * S + 3);
    g.bridges.push(8 * S + 9);
    const left = bankSeatSpots({ size: S, ground: g, doors: [6 * S + 14] });
    expect(left).toEqual([]);
    expect(bankSeatSpots({ size: S, ground: { ...g, spots: undefined }, doors: [] })).toEqual([]);
  });

  it('un marciapiede di una casella non prende niente; un ponte nemmeno; la sosta prende i mezzi', () => {
    const S = 18;
    const g = ground();
    // The north sidewalk one tile wide: row 3 becomes ground of the place.
    for (let c = 4; c < S; c++) (g.held.delete(3 * S + c), (g.strips[3 * S + c] = 0));
    const spots = seatSpots({ size: S, cx: 0, cy: 0, seed: 3, ground: g, rules: () => [{ spot: 'kerb', name: 'road.lamp', every: 2 }], doors: [] });
    expect(spots.some((s) => Math.floor(s.tile / S) === 2 && s.tile % S >= 4)).toBe(false);
    expect(spots.length).toBeGreaterThan(0);
    const bridged = ground();
    for (let c = 4; c < S; c++) bridged.bridges.push(2 * S + c);
    expect(seatSpots({ size: S, cx: 0, cy: 0, seed: 3, ground: bridged, rules: () => [{ spot: 'kerb', name: 'road.lamp', every: 2 }], doors: [] }).some((s) => Math.floor(s.tile / S) === 2 && s.tile % S >= 4)).toBe(false);
    // An avenue: sidewalk 2, parking 1, roadway beyond.
    const avenue = ground();
    for (let c = 4; c < S; c++) {
      avenue.strips[1 * S + c] = STRIPS.indexOf('parking') + 1;
      avenue.strips[0 * S + c] = STRIPS.indexOf('roadway') + 1;
    }
    for (let c = 4; c < S; c++) for (const r of [2, 3]) avenue.strips[r * S + c] = STRIPS.indexOf('sidewalk') + 1;
    const parked = seatSpots({ size: S, cx: 0, cy: 0, seed: 3, ground: avenue, rules: () => DEFAULT_SPOTS, doors: [] }).filter((s) => s.place === 'parking');
    expect(parked.length).toBeGreaterThan(0);
    for (const s of parked) {
      expect(Math.floor(s.tile / S)).toBe(1);
      expect(spotWhat(s.place, s.name)).toBe('vehicle');
      expect([s.dx, s.dy]).toEqual([0, -1]);
    }
  });

  it('il punto, la via libera, i nomi dei posti, il manifest e il piano letti senza fidarsi', () => {
    const p = spotPoint({ tile: 2 * 18 + 7, dx: 0, dy: -1 }, 18, 0.2);
    expect(p.x).toBeCloseTo(7.5);
    expect(p.y).toBeLessThan(2.5);
    expect(p.y - 0.2).toBeGreaterThanOrEqual(2);
    expect(spotFree(SPOT_RADIUS)).toBeGreaterThanOrEqual(SPOT_FREE - 1e-9);
    expect(spotFree(0.5)).toBeLessThan(SPOT_FREE);
    expect(spotWhat('corner', 'road.sign')).toBe('road');
    expect(spotWhat('trackside', 'line.sign')).toBe('line');
    expect(spotWhat('kerb', 'road.lamp')).toBe('thing');
    expect(SPOT_PLACES).toContain('parking');
    expect(netErrors({ rank: 1, route: 'grid', section: 'avenue', slope: 0.5, spots: [{ spot: 'parking', name: 'road.parking', every: 4 }] })).toEqual([]);
    expect(spotNamesErrors(['road.lamp'], 'entity')).toEqual([]);
    expect(spotNamesErrors(['Road Lamp'], 'entity').length).toBe(1);
    expect(spotNamesErrors(['road.lamp'], 'item').length).toBe(1);
    const v = new Validator({ check: () => undefined } as never);
    const man = { id: 'obj.lampione', name: 'Lampione', kind: 'entity', version: '0.1.0', description: 'un lampione', appearance: { glyph: 'i', color: '#888888', look: 'un lampione' }, spot: ['road.lamp'] };
    const at = 'modules/obj.lampione/manifest.json';
    expect(v.parseManifest(at, JSON.stringify(man)).errors).toEqual([]);
    expect(v.parseManifest(at, JSON.stringify({ ...man, spot: 'road.lamp' })).errors.length).toBeGreaterThan(0);
    const read = readPlanSpots([{ tile: 40, x: 4.5, y: 2.3, yaw: 0, name: 'road.lamp', module: 'obj.lampione' }, { tile: 40, x: 9, y: 2.3, name: 'road.lamp', module: 'x' }, { tile: 999, x: 1, y: 1, name: 'road.lamp', module: 'x' }, { tile: 41, x: 5.5, y: 2.5, name: 'NO', module: 'x' }, { tile: 42, x: 6.5, y: 2.5, name: 'road.sign', module: 'object.sign', sign: 'Via\u0000 X' }], 18);
    expect(read).toEqual([
      { tile: 40, x: 4.5, y: 2.3, yaw: 0, name: 'road.lamp', module: 'obj.lampione' },
      { tile: 42, x: 6.5, y: 2.5, yaw: 0, name: 'road.sign', module: 'object.sign', sign: 'Via  X' },
    ]);
    expect(readPlanSpots('niente', 18)).toBeUndefined();
  });
});
