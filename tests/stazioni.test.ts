// T739 (ADR-0412), C17 of the chain of the scales: the stations on the rails. A station is where a line stops: a platform at the height of the
// floor of a car on each side of the track, a shelter and the board of the runs on it, and behind one of its platforms the building, its
// front toward the rails. First as data: what is a station by its name, the platforms a level over the rails on both reliefs, the spots, what
// the board says. Then in the world: a library full of stations and of tram shelters puts none of them away from a platform; a body walks from
// the street to the platform, through the hall, and onto the train; a place seen before keeps the platforms it had; a station somebody
// promised waits for a stop.
import { describe, expect, it } from 'vitest';
import { Kernel, type Chunk } from '../src/kernel/kernel';
import { memoryStore } from '../src/kernel/repo';
import { MemoryChunks } from '../src/kernel/chunks';
import { MockAiModels } from '../src/kernel/ai/mock';
import { bundledFiles } from '../src/kernel/bundle';
import { LEVEL, STEP } from '../src/kernel/network';
import { placeSeat, NO_SEAT } from '../src/kernel/netseat';
import { NETS_MARK, PLATFORM_MARK, SignedNets, signOf } from '../src/kernel/netsign';
import { proofSource } from '../src/kernel/netproof';
import { readPlanPrecinct } from '../src/kernel/precinct';
import { BOARD_MODULE, BOARD_SPOT, BOARD_WORDS, boardText, departures, platformSpot, railStop, SHELTER_SPOT, STATION_ID, STATION_MODEL, stationLot, stationRivals, stopSides, waitWords } from '../src/kernel/stations';
import { timetable } from '../src/kernel/trains';
import { PLATFORM_RISE, readNet, SECTIONS, STRIPS, WorldNets } from '../src/kernel/worldnet';
import { referenceTypes, REFERENCE } from './reti-mondo-criteri';
import { netsOf, orders, placeText, planAll } from './reti-luoghi-criteri';
import { SERVICE, settler, stander, trainFiles } from './treno-criteri';

const S = 18;

describe('che cosa è una stazione, dal nome (T739)', () => {
  it('stazioni, fermate, pensiline e rimesse di treni e tram; mai la locanda accanto, la stazione di posta, quella del vuoto', () => {
    for (const n of [
      'la stazione di Ferrolva, con la pensilina di ferro e la sala d’aspetto',
      'Stazione',
      'Vecchia stazione di campagna',
      'La stazione ferroviaria',
      'Pensilina del tram sotto il pilone',
      'Fermata del tram',
      'Capolinea dei tram, col chiosco',
      'Rimessa dei tram',
      'Casello ferroviario',
      'Edificio della stazione',
      'the old railway station',
      'Tram stop',
      'train station, brick and iron',
      'Tabellone delle partenze dei treni',
    ])
      expect(railStop(n), n).toBe('rail');
    for (const n of ['Stazione della metropolitana', 'underground station']) expect(railStop(n), n).toBe('metro');
    for (const n of [
      'Locanda della Stazione',
      'Bar accanto alla stazione',
      'Stazione di posta',
      'Stazione radio',
      'Stazione dei carabinieri',
      'police station',
      'Fermata dell’autobus',
      'Pensilina',
      'Banchina del porto',
      'Rimessa delle barche',
      'Casa del borgomastro, a due piani',
      'un banco lungo un metro',
      'Deposito di legname',
      '',
      7,
      undefined,
    ])
      expect(railStop(n), String(n)).toBeUndefined();
    // In a world of the void a station is of the void, unless it says its trains.
    expect(railStop('Stazione orbitale Brina', true)).toBeUndefined();
    expect(railStop('La stazione di Ferrolva', true)).toBeUndefined();
    expect(railStop('Stazione dei treni a monorotaia', true)).toBe('rail');
    expect(platformSpot('Pensilina del tram sotto il pilone')).toBe(SHELTER_SPOT);
    expect(platformSpot('Tabellone dei treni')).toBe(BOARD_SPOT);
    expect(platformSpot('Pensilina dell’autobus')).toBeUndefined();
    expect(platformSpot('Fermata del tram')).toBeUndefined();
  });

  it('una linea su rotaia che non dice le sue banchine le ha; il tram in strada ha i suoi marciapiedi', () => {
    const { station: _, ...bare } = REFERENCE.find((r) => r.id === 'net.rail')!.net;
    expect(readNet('net.rail', 'la ferrovia', bare)!.station).toEqual(SECTIONS.station);
    expect(readNet('net.tram', 'il tram', { ...bare, section: 'tramway' })!.station).toBeUndefined();
    const road = REFERENCE.find((r) => r.id === 'net.road')!.net;
    expect(readNet('net.road', 'la strada', road)!.station).toBeUndefined();
  });
});

describe('le banchine, sul grafo (T739)', () => {
  it('ogni fermata ha una banchina per parte, un livello sopra i binari, continua di luogo in luogo; un piano di prima le ha a filo', () => {
    let platforms = 0, stops = 0;
    for (const relief of ['hills', 'terraces'] as const) {
      const nets = new WorldNets({ seed: 7, types: referenceTypes(['net.rail', 'net.road', 'net.street']), source: proofSource(relief, 7) });
      for (let cy = -9; cy <= 9; cy++)
        for (let cx = -9; cx <= 9; cx++) {
          const sides = stopSides(nets, cx, cy);
          if (!sides.length) continue;
          const sign = signOf(nets, cx, cy);
          const signed = new SignedNets(S, cx, cy, { v: NETS_MARK, ...sign });
          expect(stopSides(signed, cx, cy)).toEqual(sides);
          const now = placeSeat(signed, cx, cy).layers.ground!, before = placeSeat(new SignedNets(S, cx, cy, { v: PLATFORM_MARK - 1, ...sign }), cx, cy).layers.ground!;
          for (let i = 0; i < S * S; i++) {
            if (now.level[i] === NO_SEAT) continue;
            const isPlatform = STRIPS[now.strip[i] - 1] === 'platform';
            expect(now.level[i] - before.level[i]).toBe(isPlatform ? PLATFORM_RISE : 0);
            if (isPlatform) platforms++;
          }
          for (const stop of sides) {
            stops++;
            // Beside every tile of rail out of a node, across the side: the platform, two tiles deep, a step up.
            for (let t = 0; t < S; t++) {
              const at = (k: number) => (stop.side === 0 ? t * S + k : stop.side === 1 ? t * S + S - 1 - k : stop.side === 2 ? k * S + t : (S - 1 - k) * S + t);
              if (now.node[at(0)] || now.node[at(1)] || now.node[at(2)] || STRIPS[now.strip[at(0)] - 1] !== 'track') continue;
              for (const k of [1, 2]) {
                expect(STRIPS[now.strip[at(k)] - 1]).toBe('platform');
                expect(now.level[at(k)] - now.level[at(0)]).toBe(PLATFORM_RISE);
              }
            }
            // One list of places for the building, whoever of them asks.
            const rivals = stationRivals(signed, stop.node, 7);
            expect(rivals).toEqual(stationRivals(nets, stop.node, 7));
            expect(rivals).toContainEqual({ x: cx, y: cy, side: stop.side, depth: stop.depth });
          }
        }
    }
    expect(PLATFORM_RISE).toBeLessThanOrEqual(STEP);
    expect(stops).toBeGreaterThan(20);
    expect(platforms).toBeGreaterThan(500);
  }, 300_000);

  it('il lotto della stazione: dietro la banchina, il fronte ai binari, mai sull’acqua né addosso a una via', () => {
    const none = { held: new Set<number>() };
    expect(stationLot(S, none, { side: 2, depth: 3 }, 7, 4)).toEqual({ x0: 5, x1: 11, y0: 4, y1: 7, facing: 3 });
    expect(stationLot(S, none, { side: 3, depth: 3 }, 7, 4)).toMatchObject({ y0: 10, y1: 13, facing: 1 });
    expect(stationLot(S, none, { side: 0, depth: 3 }, 7, 4)).toMatchObject({ x0: 4, x1: 7, facing: 2 });
    expect(stationLot(S, none, { side: 1, depth: 3 }, 7, 4)).toMatchObject({ x0: 10, x1: 13, facing: 0 });
    const river = (i: number) => i % S >= 7 && i % S <= 9;
    expect(stationLot(S, none, { side: 2, depth: 3 }, 7, 4, river)).toMatchObject({ x0: 10, x1: 16 });
    const street = { held: new Set(Array.from({ length: S }, (_, r) => [r * S + 13, r * S + 14, r * S + 15, r * S + 16, r * S + 17]).flat()) };
    expect(stationLot(S, street, { side: 2, depth: 3 }, 7, 4)).toMatchObject({ x0: 5, x1: 11 });
    expect(stationLot(S, street, { side: 2, depth: 3 }, 7, 4, river)).toBeUndefined();
  });
});

describe('il tabellone (T739)', () => {
  it('dice la prossima corsa per ogni verso, dall’orario; al capolinea un verso solo', () => {
    const tt = timetable([10, 70, 180], { speed: 4, accel: 2, stop: 10, every: 240 })!;
    expect(departures(tt, 1, 0).map((d) => d.way).sort()).toEqual([-1, 1]);
    expect(departures(tt, 0, 5)).toEqual([{ wait: 0, way: 1 }]);
    expect(departures(tt, 2, 0)).toHaveLength(1);
    for (const hour of [0, 33, 120, 1e6]) for (const d of departures(tt, 1, hour)) expect(departures(tt, 1, hour + d.wait + 0.01).find((x) => x.way === d.way)!.wait).toBe(0);
    expect([0, 12, 60, 100, 200].map(waitWords)).toEqual([BOARD_WORDS.now, BOARD_WORDS.soon, BOARD_WORDS.minute, 'fra 2 minuti', 'fra 3 minuti']);
    expect(boardText([{ toward: 1, wait: 130 }, { toward: 0, wait: 12 }], 'Linea dei Mirti')).toBe('Linea dei Mirti. Verso est: in arrivo; verso ovest: fra 2 minuti.');
    expect(boardText([{ toward: 2, wait: 0, beyond: true }])).toBe(`Verso sud: ${BOARD_WORDS.now}, ${BOARD_WORDS.beyond}.`);
    expect(boardText([])).toBe(BOARD_WORDS.none);
  });
});

/** A library that says a station, a tram depot, and a tram shelter that falls anywhere: what sidera and orichalcum had (T679, § 3.3). */
function withStations(files: Record<string, string>): Record<string, string> {
  const index = JSON.parse(files['models/index.json'] ?? bundledFiles['models/index.json']);
  const xml = bundledFiles['models/struttura-casa-del-borgomastro.xml'];
  for (const [id, name] of [['struttura-stazione-di-ferrolva', 'Stazione di Ferrolva'], ['struttura-rimessa-dei-tram', 'Rimessa dei tram']]) {
    const { floor, ...info } = index['struttura-casa-del-borgomastro'];
    index[id] = { ...info, ...(floor ? { floor } : {}), name, author: 'per le prove' };
    files = { ...files, [`models/${id}.xml`]: xml };
  }
  const shelter = { id: 'cosa.pensilina', name: 'Pensilina del tram sotto il pilone', kind: 'entity', description: 'Una pensilina.', appearance: { glyph: 'P', color: '#888888', model: 'cartello' }, physics: { solid: true, radius: 0.4 }, spawn: { tiles: ['p', 'g', 't', 'n'], chance: 1, max: 6 } };
  return { ...files, 'models/index.json': JSON.stringify(index, null, 1), 'modules/cosa.pensilina/manifest.json': JSON.stringify(shelter) };
}

const boot = (files: Record<string, string>, chunks = new MemoryChunks()) => Kernel.boot({ files, store: memoryStore(), ai: new MockAiModels(), chunks });

/** The structures of a plan that are, by their names, of what runs on rails. */
const stationsOf = (ch: Chunk): string[] => (ch.plan!.structures ?? []).map((s) => s.concept).filter((c) => railStop(c) !== undefined);

/** Whether the lot of a station lies behind a platform of its place, its front toward it. */
function behindPlatform(ch: Chunk): boolean {
  const mark = readPlanPrecinct(ch.plan!.precinct, S);
  if (mark?.id !== STATION_ID || !mark.lot || !ch.seat) return false;
  const [x0, y0, x1, y1] = mark.lot;
  const platform = (c: number, r: number) => STRIPS[ch.seat!.strips[r * S + c] - 1] === 'platform';
  const mx = (x0 + x1) >> 1, my = (y0 + y1) >> 1;
  // Quarter turns of the front (`lotsOf`): 0 south, 1 east, 2 north, 3 west.
  return mark.turn === 0 ? platform(mx, y1 + 2) : mark.turn === 1 ? platform(x1 + 2, my) : mark.turn === 2 ? platform(mx, y0 - 2) : platform(x0 - 2, my);
}

describe('le stazioni nel mondo (T739)', () => {
  it('nessuna stazione né pensilina del tram lontana dai binari; ogni fermata ha le sue banchine con la pensilina e il tabellone, e al più un edificio; in ogni ordine le stesse', async () => {
    const files = withStations(trainFiles(42, SERVICE));
    const texts: string[][] = [];
    let buildings = 0, shelters = 0, boards = 0, nodes = new Map<string, number>();
    for (const [n, order] of [orders(-1, -2, 9, 3, 5)[0], orders(-1, -2, 9, 3, 5)[2]].entries()) {
      const k = await boot(files);
      await planAll(k, order);
      const list = [...order].sort((a, b) => a[1] - b[1] || a[0] - b[0]);
      texts.push(list.map(([x, y]) => `${placeText(k, x, y, false)}|${JSON.stringify(k.chunks.get(`${x},${y}`)!.plan!.spots ?? null)}|${JSON.stringify(k.chunks.get(`${x},${y}`)!.plan!.precinct ?? null)}`));
      if (n) break;
      nodes = new Map();
      const nets = netsOf(k);
      for (const [x, y] of list) {
        const ch = k.chunks.get(`${x},${y}`)!;
        const found = stationsOf(ch);
        for (const name of found) expect(behindPlatform(ch), `«${name}» in ${x},${y}`).toBe(true);
        if (found.length) {
          buildings++;
          // The world has a station of its own: it is worn, never the seed's.
          expect(found).toHaveLength(1);
          const stop = stopSides(nets, x, y).find((s) => stationRivals(nets, s.node, 42).some((r) => r.x === x && r.y === y))!;
          const key = stop.node.join(',');
          nodes.set(key, (nodes.get(key) ?? 0) + 1);
        }
        // A thing of the rails is on a platform, and there only.
        expect(ch.plan!.objects.some((o) => o.module === 'cosa.pensilina')).toBe(false);
        for (const s of ch.plan!.spots ?? []) {
          if (!s.name.startsWith('station.')) continue;
          expect(STRIPS[ch.seat!.strips[s.tile] - 1]).toBe('platform');
          // Never on the row beside the rails: one waits and gets on there.
          for (const d of [1, -1, S, -S]) expect(STRIPS[(ch.seat!.strips[s.tile + d] ?? 0) - 1]).not.toBe('track');
          if (s.name === SHELTER_SPOT) (shelters++, expect(s.module, 'la pensilina del mondo, non quella del seme').toBe('cosa.pensilina'));
          if (s.name === BOARD_SPOT) (boards++, expect(s.module).toBe(BOARD_MODULE));
        }
        for (const s of stopSides(nets, x, y)) {
          // A whole platform has its shelter and its board.
          const at = (t: number, d: number) => (s.side === 0 ? t * S + d : s.side === 1 ? t * S + S - 1 - d : s.side === 2 ? d * S + t : (S - 1 - d) * S + t);
          const tiles = Array.from({ length: S }, (_, t) => at(t, 2)).filter((i) => STRIPS[ch.seat!.strips[i] - 1] === 'platform' && !ch.seat!.nodes[i] && !ch.seat!.bridges.includes(i));
          if (tiles.length < 11) continue;
          for (const name of [SHELTER_SPOT, BOARD_SPOT]) expect((ch.plan!.spots ?? []).filter((p) => p.name === name && tiles.includes(p.tile)), `${name} in ${x},${y} lato ${s.side}`).toHaveLength(1);
        }
      }
      expect(k.faults.list()).toEqual([]);
    }
    expect(buildings).toBeGreaterThan(1);
    expect([...nodes.values()].every((n) => n === 1)).toBe(true);
    expect(shelters).toBeGreaterThan(6);
    expect(boards).toBeGreaterThan(6);
    expect(texts[1]).toEqual(texts[0]);
  }, 900_000);

  it('in un mondo senza binari la libreria può avere una stazione: nessun luogo la prende', async () => {
    const files = withStations({ ...bundledFiles });
    const k = await boot(files);
    let held = 0;
    for (const [x, y] of orders(-5, -5, 5, 5, 1)[0]) {
      const plan = await k.composeAt(x, y);
      held += plan?.structures?.length ?? 0;
      expect((plan?.structures ?? []).map((s) => s.concept).filter((c) => railStop(c))).toEqual([]);
      expect(plan?.objects.some((o) => o.module === 'cosa.pensilina')).toBe(false);
    }
    expect(held).toBeGreaterThan(3);
  }, 600_000);

  it('dalla strada alla banchina e attraverso la sala, poi sul treno: un corpo cammina ovunque; il tabellone dice la corsa che arriva', async () => {
    const k = await boot(trainFiles(42, SERVICE));
    const inside = k as unknown as { time: number; runs: Map<string, { plan: { tt: Parameters<typeof departures>[0] } }> };
    // The stop of the start: the node of the ward at the corner (1, 0); its building in the place south-east of it.
    const places: Array<[number, number]> = [];
    for (let y = -2; y <= 2; y++) for (let x = -1; x <= 3; x++) places.push([x, y]);
    await planAll(k, places);
    k.carpet()!.active = false;
    const settle = settler(k), standAt = stander(k, settle);
    const home = places.map(([x, y]) => k.chunks.get(`${x},${y}`)!).find((ch) => stationsOf(ch).length)!;
    expect(home.plan!.structures).toEqual([expect.objectContaining({ model: STATION_MODEL, role: 'civic' })]);
    expect(behindPlatform(home)).toBe(true);
    const mark = readPlanPrecinct(home.plan!.precinct, S)!;
    const lot = mark.lot!.map((v, i) => v + (i % 2 ? home.cy : home.cx) * S);
    await standAt((lot[0] + lot[2]) / 2 + 0.5, lot[3] + 3);
    for (let i = 0; i < 80 && !k.ecs.query('structure', 'form').some((e) => k.ecs.get(e, 'form').model === STATION_MODEL); i++) await settle(10);
    const house = k.ecs.query('structure', 'form').find((e) => k.ecs.get(e, 'form').model === STATION_MODEL)!;
    const f = k.ecs.get(house, 'form');
    await k.forms.wait(f.model, f.seed, f.tint, f.stratum);
    for (const e of k.ecs.query('timetable', 'form')) await k.forms.wait(k.ecs.get(e, 'form').model, k.ecs.get(e, 'form').seed);
    await settle(2);
    // A body from the platform, a quarter of a tile a step, on the floor it finds, each step within a step: where it comes.
    const from = home.seat!;
    const stripAt = (x: number, y: number) => {
      const c = k.chunks.get(`${Math.floor(x / S)},${Math.floor(y / S)}`);
      return c?.seat ? STRIPS[c.seat.strips[(Math.floor(y) - c.cy * S) * S + Math.floor(x) - c.cx * S] - 1] : undefined;
    };
    let start: [number, number] | undefined;
    for (let i = 0; i < S * S && !start; i++) if (STRIPS[from.strips[i] - 1] === 'platform' && !from.nodes[i] && k.bodyFree(home.cx * S + (i % S) + 0.5, home.cy * S + Math.floor(i / S) + 0.5, 0.3, k.floorAt(home.cx * S + (i % S) + 0.5, home.cy * S + Math.floor(i / S) + 0.5))) start = [home.cx * S + (i % S) + 0.5, home.cy * S + Math.floor(i / S) + 0.5];
    const seen = new Map<string, number>([[start!.join(','), k.floorAt(...start!)]]);
    const queue = [start!];
    let hall = 0, rails = 0, over = 0, land = 0;
    for (let q = 0; q < queue.length; q++) {
      const [x, y] = queue[q], z = seen.get(queue[q].join(','))!;
      const strip = stripAt(x, y);
      if (x > lot[0] + 0.5 && x < lot[2] + 0.5 && y > lot[1] + 0.5 && y < lot[3] + 0.5) hall++;
      else if (strip === 'track') rails++;
      else if (strip === 'platform') over++;
      else if (!strip) land++;
      for (const [dx, dy] of [[0.25, 0], [-0.25, 0], [0, 0.25], [0, -0.25]]) {
        const nx = x + dx, ny = y + dy, key = `${nx},${ny}`;
        if (seen.has(key) || Math.abs(nx - start![0]) > 16 || Math.abs(ny - start![1]) > 16) continue;
        const h = k.floorAt(nx, ny);
        if (Math.abs(h - z) > STEP * LEVEL + 1e-6 || !k.bodyFree(nx, ny, 0.3, h)) continue;
        seen.set(key, h);
        queue.push([nx, ny]);
      }
    }
    // The hall, the rails and the other platforms, the land around with its street: one network.
    expect(hall).toBeGreaterThan(40);
    expect(rails).toBeGreaterThan(200);
    expect(over).toBeGreaterThan(200);
    expect(land).toBeGreaterThan(400);
    // Both doors of the hall are ways: the one toward the rails and the one toward the town, on the two sides of it.
    const [ax, ay] = mark.turn === 0 ? [0, 1] : mark.turn === 1 ? [1, 0] : mark.turn === 2 ? [0, -1] : [-1, 0];
    const cx = (lot[0] + lot[2] + 1) / 2, cy = (lot[1] + lot[3] + 1) / 2;
    for (const out of [1, -1]) {
      const crossed = [...seen.keys()].some((key) => {
        const [x, y] = key.split(',').map(Number);
        const d = ((x - cx) * ax + (y - cy) * ay) * out, t = Math.abs((x - cx) * ay) + Math.abs((y - cy) * ax);
        // In the thickness of that wall (the walls are 1.4 tiles from the middle of the deep side): a doorway.
        return t < 3 && d > 1.1 && d < 1.45;
      });
      expect(crossed, out > 0 ? 'la porta sui binari' : 'la porta sulla città').toBe(true);
    }
    // The board: read without a call, it says the run that comes, and when it stands there.
    k.pumpLines(true);
    await settle(2);
    const said: string[] = [];
    k.bus.on('ui:message', (m: { text: string }) => said.push(m.text));
    const boards = k.ecs.query('timetable', 'pos');
    expect(boards.length).toBeGreaterThan(2);
    const stop = k.runsSeen().flatMap((r) => r.stops.map((s, n) => ({ ...s, n, key: r.key }))).find((s) => Math.hypot(s.x - 18, s.y) < 20)!;
    const near = [...boards].sort((a, b) => Math.hypot(k.ecs.get(a, 'pos').x - stop.x, k.ecs.get(a, 'pos').y - stop.y) - Math.hypot(k.ecs.get(b, 'pos').x - stop.x, k.ecs.get(b, 'pos').y - stop.y))[0];
    const p = k.ecs.get(near, 'pos');
    await standAt(p.x, p.y + (p.y < 0 ? 1 : -1));
    expect(k.actionsFor(near).find((o) => o.id === 'leggi')).toMatchObject({ enabled: true });
    const calls = (k.ai as MockAiModels).usage?.calls;
    const wait = departures(inside.runs.get(stop.key)!.plan.tt, stop.n, inside.time);
    inside.time += wait[0].wait - 10;
    await settle(2);
    await k.perform(near, 'leggi');
    expect(said.join('\n') + k.stopBoard(near)).toMatch(/[Vv]erso (est|ovest|nord|sud): in arrivo/);
    for (let n = 0; n < 1200 && !k.runsSeen().find((r) => r.key === stop.key)!.now.standing; n++) await settle(1);
    expect(k.stopBoard(near)).toContain(BOARD_WORDS.now);
    expect((k.ai as MockAiModels).usage?.calls).toEqual(calls);
    // The train at the platform: the floor of a car is within a step of it, and one gets on from there.
    const cars = k.runsSeen().find((r) => r.key === stop.key)!.cars.filter((c): c is number => c !== undefined);
    for (const id of k.ecs.query('vehicle', 'form')) await k.forms.wait(k.ecs.get(id, 'form').model, k.ecs.get(id, 'form').seed, k.ecs.get(id, 'form').tint);
    for (let n = 0; n < 600 && !k.runsSeen().find((r) => r.key === stop.key)!.now.open; n++) await settle(1);
    const car = cars[1], at = k.ecs.get(car, 'pos'), h = k.ecs.get(car, 'vehicle').heading as number;
    const beside = [1, -1].map((e) => [at.x + Math.cos(h) * 1.5 * e, at.y - Math.sin(h) * 1.5 * e] as const).find(([x, y]) => stripAt(x, y) === 'platform')!;
    expect(beside).toBeDefined();
    const edge = k.groundAt(...beside);
    await standAt(...beside);
    expect(k.actionsFor(car).find((o) => o.id === 'board')).toMatchObject({ enabled: true });
    await k.perform(car, 'board');
    await settle(1);
    expect(k.aboard()).toBe(car);
    // At the height of the platform, a quarter of a tile more or less.
    expect(Math.abs(k.wandererPos().z! - edge)).toBeLessThanOrEqual(LEVEL);
    expect(k.faults.list()).toEqual([]);
  }, 900_000);

  it('un luogo visto prima tiene le sue banchine a filo e nessuna stazione; una stazione promessa aspetta la sua fermata', async () => {
    const files = trainFiles(42, SERVICE);
    const chunks = new MemoryChunks();
    const k = await boot(files, chunks);
    const key = '1,0';
    await k.planAhead(1, 0);
    const saved = (await chunks.keys()).find((s) => s.endsWith(`:${key}`))!;
    const rec = (await chunks.load(saved))!;
    expect(rec.plan.nets!.v).toBe(NETS_MARK);
    // As the kernel before wrote it: its mark, no building, no spots yet.
    const old = JSON.parse(JSON.stringify(rec.plan));
    old.nets.v = PLATFORM_MARK - 1;
    delete old.precinct;
    old.structures = [];
    delete old.spots;
    const before = new MemoryChunks();
    await before.save(saved, { plan: old });
    const k2 = await boot(files, before);
    await k2.planAhead(1, 0);
    const a = k.chunks.get(key)!, b = k2.chunks.get(key)!;
    expect(b.plan!.precinct).toBeUndefined();
    for (const [i, lv] of Object.entries(a.pins!)) expect(lv - b.pins![i]).toBe(STRIPS[a.seat!.strips[Number(i)] - 1] === 'platform' ? PLATFORM_RISE : 0);

    // A station said by somebody: bound to no free land; the first stop composed after is it.
    const k3 = await boot(files);
    const [said] = await k3.declarePromises([{ name: 'Stazione di Ferrolva', kind: 'place', line: 'una pensilina di ferro e la sala d’aspetto' }] as never, { task: 'npc.reply', chi: 'comune', by: 'Berta' });
    expect(said).toMatchObject({ kind: 'structure', role: 'civic', state: 'open' });
    expect(said.at).toBeUndefined();
    expect(k3.promiseAskable(said.id)).toBe(false);
    for (const [x, y] of [[0, -1], [1, -1], [0, 0], [1, 0]]) await k3.planAhead(x, y);
    const bound = k3.promises().find((p) => p.id === said.id)!;
    expect(bound.at).toBeDefined();
    const ch = k3.chunks.get(bound.at!.join(','))!;
    expect(ch.plan!.place.name).toBe('Stazione di Ferrolva');
    expect(ch.plan!.promise).toMatchObject({ id: said.id });
    expect(behindPlatform(ch)).toBe(true);
  }, 600_000);
});
