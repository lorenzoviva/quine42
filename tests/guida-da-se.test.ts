// T839, ADR-0461: what goes along the roads by itself, without a world. The course of a stretch (wheelway.ts): on curves its wheels take, round what stands in its lane, back the other way in
// three; the riders (wheelrides.ts): behind who stands, before who crosses, round who stays, one of two first where their ways meet, never one onto the other, off the rails before a train; the
// roads of a place (roads.ts) and the stops of the main ones.
import { describe, expect, it } from 'vitest';
import { readRoadWay, readWheelOptions } from '../src/kernel/netlua';
import { lineComes, placeRoads, roadLaid, stopsOf, type RoadNode, type RoadPiece } from '../src/kernel/roads';
import { turnBetween, vehicleSpecOf, type VehiclePose } from '../src/kernel/vehicle';
import { awayFrom, hullsMeet, itinerary, passing, RIDE, WheelRides, type HullBox, type OnFoot, type RideAsk, type RideEvent, type RoadWorld, type Rolling } from '../src/kernel/wheelrides';
import { axleAt, besideLine, clearing, COURSE, courseAbout, courseAlong, courseEnd, coursePose, curvesTo, cutLine, lineLength, lineStart, made, roundLine, type Course, type CourseAsk, type Point, type Roller } from '../src/kernel/wheelway';
import { wheelsOf } from '../src/kernel/wheels';
import { TILE_LAND, WorldNets, type NetSide, type NetSource, type NetsView } from '../src/kernel/worldnet';
import { referenceTypes } from './reti-mondo-criteri';

type Id = number;
interface Solid {
  x: number;
  y: number;
  w: number;
  h: number;
}

const CAR = { length: 3.85, width: 1.75 }, BUS = { length: 7.85, width: 2.75 };
const SPEC = vehicleSpecOf({ medium: 'land', kind: 'car', speed: 6, accel: 2, turn: 0.9 })!, SLOW = vehicleSpecOf({ medium: 'land', kind: 'bus', speed: 5, accel: 1, turn: 0.7 })!;
const rollerOf = (d: { length: number; width: number }, spec = SPEC): Roller => ({ ...d, ...(({ axle, tight }) => ({ axle, tight }))(wheelsOf(spec, d.length)) });
const boxOf = (d: { length: number; width: number }): HullBox => [-d.width / 2, d.width / 2, -d.length / 2, d.length / 2];
/** The rim of a hull as \`hullRim\` gives it: a point every quarter of a tile. */
const rimOf = ([x0, x1, y0, y1]: HullBox): Float64Array => {
  const out: number[] = [];
  for (let y = y0; y <= y1 + 1e-9; y += 0.25) out.push(x0, y, x1, y);
  for (let x = x0; x <= x1 + 1e-9; x += 0.25) out.push(x, y0, x, y1);
  return Float64Array.from(out);
};

/** A crossing of two streets of four tiles of road and sidewalks of two, their middles x = 0 and y = 0; what stands in it. */
const road = (x: number, y: number): boolean => Math.abs(x) < 2 || Math.abs(y) < 2;
const street = (x: number, y: number): boolean => Math.abs(x) < 4 || Math.abs(y) < 4;
const clearIn = (box: HullBox, solids: readonly Solid[], ground: (x: number, y: number) => boolean) =>
  clearing(rimOf(box), (c, r) => (!ground(c + 0.5, r + 0.5) ? 'shut' : solids.some((s) => c + 1 > s.x - s.w / 2 && c < s.x + s.w / 2 && r + 1 > s.y - s.h / 2 && r < s.y + s.h / 2) ? 'part' : 'open'), (x, y) => solids.some((s) => Math.abs(x - s.x) < s.w / 2 && Math.abs(y - s.y) < s.h / 2));
const asked = (d: { length: number; width: number }, from: VehiclePose, line: Point[], solids: readonly Solid[] = [], lane = 1, spec = SPEC): CourseAsk => ({ from, line, lane, roller: rollerOf(d, spec), spec, clear: clearIn(boxOf(d), solids, street), road: clearIn(boxOf(d), solids, road) });

/** What holds of every course: no curve tighter than its wheels take, no leap, in nothing solid. */
function sound(c: Course, d: { length: number; width: number }, solids: readonly Solid[], spec = SPEC): void {
  const roller = rollerOf(d, spec), n = c.most.length, box = boxOf(d);
  for (let i = 1; i < n; i++) {
    const [p, q] = [i - 1, i].map((k) => axleAt({ x: c.at[3 * k], y: c.at[3 * k + 1], heading: c.at[3 * k + 2] }, roller));
    expect(Math.hypot(q.x - p.x, q.y - p.y)).toBeLessThan(COURSE.step * 1.05);
    expect(Math.abs(turnBetween(p.heading, q.heading)) / COURSE.step).toBeLessThan(1 / (roller.tight * 0.95));
    for (const s of solids) for (const [x, y] of [[s.x - s.w / 2, s.y - s.h / 2], [s.x + s.w / 2, s.y - s.h / 2], [s.x - s.w / 2, s.y + s.h / 2], [s.x + s.w / 2, s.y + s.h / 2], [s.x, s.y]]) expect(awayFrom(box, { x: c.at[3 * i], y: c.at[3 * i + 1], heading: c.at[3 * i + 2] }, x, y), `${i}: ${x},${y}`).toBeGreaterThan(0);
  }
}

describe('la traiettoria di un tratto', () => {
  it('sta nella sua corsia, a destra, e in fondo ha il muso lungo la strada', () => {
    const line: Point[] = [[-20, 0], [20, 0]], c = made(courseAlong(asked(CAR, lineStart(line, 1)!, line)))!;
    expect(c.len).toBeCloseTo(40, 0);
    // Eastward the right hand is the south: y grows to the south.
    for (let i = 0; i < c.most.length; i++) expect(c.at[3 * i + 1]).toBeCloseTo(1, 1);
    expect(courseEnd(c)).toMatchObject({ y: expect.closeTo(1, 1), heading: expect.closeTo(Math.PI / 2, 2) });
    expect(Math.min(...c.most)).toBeGreaterThan(20);
    expect(made(courseAlong(asked(CAR, lineStart([[20, 0], [-20, 0]], 1)!, [[20, 0], [-20, 0]])))!.at[1]).toBeCloseTo(-1, 1);
  });

  it('a un incrocio gira a destra, a sinistra e va dritta, per un’auto e per un autobus, piano nella curva', () => {
    for (const [name, to] of [['dritto', [20, 0]], ['destra', [0, 20]], ['sinistra', [0, -20]]] as const) {
      const line: Point[] = [[-8, 0], [0, 0], [to[0], to[1]]], c = made(courseAlong(asked(CAR, lineStart(line, 1)!, line)));
      expect(c, name).toBeDefined();
      sound(c!, CAR, []);
      const e = courseEnd(c!);
      expect(turnBetween(e.heading, Math.atan2(to[0], to[1])), name).toBeCloseTo(0, 1);
      if (name !== 'dritto') expect(Math.min(...c!.most), name).toBeLessThan(4);
    }
    // A bus of eight tiles does not come round where two streets of four cross; straight on it goes.
    const far = (to: Point): Point[] => [[-14, 0], [0, 0], to];
    expect(made(courseAlong(asked(BUS, lineStart(far([24, 0]), 0)!, far([24, 0]), [], 0, SLOW)))).toBeDefined();
  });

  it('va attorno a ciò che sta nella corsia e ci torna; dove non passa lo dice', () => {
    const line: Point[] = [[-20, 0], [20, 0]], parked: Solid = { x: 0, y: 2, w: 3.8, h: 1.8 }, c = made(courseAlong(asked(CAR, lineStart(line, 1)!, line, [parked])))!;
    sound(c, CAR, [parked]);
    const ys = Array.from({ length: c.most.length }, (_, i) => c.at[3 * i + 1]);
    expect(Math.min(...ys)).toBeLessThan(0.3);
    expect(ys[0]).toBeCloseTo(1, 1);
    expect(ys[ys.length - 1]).toBeCloseTo(1, 0);
    expect(made(courseAlong(asked(CAR, lineStart(line, 1)!, line, [{ x: 0, y: 0, w: 1, h: 8 }])))).toBeUndefined();
  });

  it('un autobus passa un palo e torna nella sua corsia prima della fermata', () => {
    // Four tiles of road and one of verge a side, with the post of a crossing on it: eight tiles past it there is the stop, where it leaves the other lane to who comes.
    const post: Solid = { x: 0, y: 2.27, w: 0.5, h: 0.5 }, line: Point[] = [[-20, 0], [12.7, 0]];
    const c = made(courseAlong({ ...asked(BUS, lineStart(line, 1.5)!, line, [post], 1.5, SLOW), road: clearIn(boxOf(BUS), [post], (_x, y) => Math.abs(y) < 3) }))!;
    sound(c, BUS, [post], SLOW);
    expect(Math.min(...Array.from({ length: c.most.length }, (_, i) => c.at[3 * i + 1]))).toBeLessThan(0.6);
    expect(courseEnd(c).y).toBeGreaterThan(1.2);
  });

  it('torna indietro in tre manovre dove una non basta, e in una dove c’è posto', () => {
    const line: Point[] = [[-20, 0], [-6, 0]], c = made(courseAbout(asked(CAR, lineStart(line, 1)!, line)))!;
    sound(c, CAR, []);
    expect(c.back.some((b) => b === 1)).toBe(true);
    const e = courseEnd(c);
    expect(turnBetween(e.heading, -Math.PI / 2)).toBeCloseTo(0, 1);
    expect(e.y).toBeCloseTo(-1, 0);
    // Where it changes way it stands.
    for (let i = 0; i + 1 < c.back.length; i++) if (c.back[i] !== c.back[i + 1]) expect(c.most[i]).toBeLessThanOrEqual(0.4);
    const free = (d: typeof CAR): CourseAsk => ({ ...asked(d, lineStart(line, 1)!, line), clear: () => true, road: () => true });
    expect(made(courseAbout(free(CAR)))!.back.some((b) => b === 1)).toBe(false);
  });

  it('un piano si fa un po’ per volta, e al tetto delle pose smette', () => {
    const line: Point[] = [[-20, 0], [0, 0], [0, 20]], plan = courseAlong(asked(CAR, lineStart(line, 1)!, line));
    let rests = 0;
    for (let s = plan.next(); !s.done; s = plan.next()) rests++;
    expect(rests).toBeGreaterThan(3);
    const few = asked(CAR, lineStart(line, 1)!, line);
    expect(made(courseAlong({ ...few, clear: clearing(rimOf(boxOf(CAR)), () => 'open', () => false, 20), road: undefined }))).toBeUndefined();
  });

  it('le linee: accanto, tonde agli angoli, tagliate', () => {
    expect(besideLine([[0, 0], [10, 0]], 1)).toEqual([[0, 1], [10, 1]]);
    expect(besideLine([[0, 0], [10, 0], [10, 10]], 1)[1]).toEqual([9, 1]);
    const spots = roundLine([[0, 0], [10, 0], [10, 10]], 2, 0.5)!;
    for (const s of spots) expect(Math.abs(s.k)).toBeLessThanOrEqual(0.5 + 1e-9);
    expect(roundLine([[0, 0], [1, 0], [1, 1]], 2, 0.5)).toBeUndefined();
    expect(cutLine([[0, 0], [10, 0], [10, 10]], 12)).toEqual([[[0, 0], [10, 0], [10, 2]], [[10, 2], [10, 10]]]);
    expect(lineLength([[0, 0], [3, 4], [3, 6]])).toBe(7);
    for (const legs of curvesTo({ x: 0, y: 0, heading: 0 }, { x: 6, y: 2, heading: 2 }, 2)) expect(legs).toHaveLength(3);
  });
});

/** A road without a world: who is on foot, who drives, the trains, what stands there; what the riders say. */
class Roads implements RoadWorld {
  t = 0;
  at = new Map<Id, Rolling & { speed: number }>();
  feet: OnFoot[] = [];
  solids: Solid[] = [];
  rail?: { x0: number; x1: number; train: (t: number) => VehiclePose | undefined };
  heard: Array<{ t: number; event: RideEvent; who: Id } & Record<string, unknown>> = [];
  open = new Set<Id>();
  /** Whose form is not known when it is made. */
  late = new Set<Id>();
  worst = Infinity;
  rides = new WheelRides(this);
  constructor(private ground = street, private paved = road) {}
  now = () => this.t;
  alive = (id: Id) => this.at.has(id);
  vehicle = (id: Id, made?: boolean) => {
    const v = made && this.late.has(id) ? undefined : this.at.get(id);
    return v && { spec: v.spec, roller: v.roller, box: v.box, pose: v.pose };
  };
  clear = (id: Id, bodies: ReadonlyArray<Pick<OnFoot, 'x' | 'y' | 'r'>>, round?: Id) => {
    const box = this.at.get(id)!.box, more = round !== undefined && this.at.has(round) ? [this.at.get(round)!] : [];
    const solids = [...this.solids, ...bodies.map((b) => ({ x: b.x, y: b.y, w: 2 * b.r + 0.1, h: 2 * b.r + 0.1 })), ...more.map((v) => ({ x: v.pose.x, y: v.pose.y, w: Math.abs(Math.sin(v.pose.heading)) > 0.7 ? v.box[3] * 2 : v.box[1] * 2, h: Math.abs(Math.sin(v.pose.heading)) > 0.7 ? v.box[1] * 2 : v.box[3] * 2 }))];
    const clear = clearIn(box, solids, this.ground);
    return { clear, road: clearIn(box, solids, this.paved), about: clear };
  };
  walkers = () => this.feet;
  walker = (id: Id) => this.feet.find((w) => w.id === id);
  driven = () => [];
  rails = (_: Id, c: Course): Array<[number, number]> => {
    const { rail } = this, on = rail ? Array.from({ length: c.most.length }, (_x, i) => i).filter((i) => c.at[3 * i] > rail.x0 - 2 && c.at[3 * i] < rail.x1 + 2) : [];
    return on.length ? [[on[0] * COURSE.step, on[on.length - 1] * COURSE.step]] : [];
  };
  trains = (after: number) => ((p) => (p ? [{ box: boxOf({ length: 8, width: 2.4 }), pose: p }] : []))(this.rail?.train(this.t + after));
  say = (event: RideEvent, data: Record<string, unknown> & { who: Id }) => void this.heard.push({ t: this.t, event, ...data });
  doors = (id: Id, open: boolean) => void (open ? this.open.add(id) : this.open.delete(id));
  seat = () => {};
  put = (id: Id, pose: VehiclePose, speed: number) => {
    const v = this.at.get(id)!;
    (v.pose = pose), (v.speed = speed);
  };

  add(id: Id, line: Point[], more: Partial<RideAsk> = {}, d = CAR, spec = SPEC): void {
    if (!this.at.has(id)) this.at.set(id, { spec, roller: rollerOf(d, spec), box: boxOf(d), pose: { x: 1e4 + 20 * id, y: 0, heading: 0 }, speed: 0 });
    expect(this.rides.go(id, 'prova', { line, lane: 1, speed: 4.5, after: false, turn: false, start: true, near: 0, wait: 0, stand: 0, patience: RIDE.patience, service: false, ...more })).toBe(true);
  }

  /** So many seconds of it, thirty steps each; nobody ever touches anybody. */
  run(seconds: number, each?: (w: Roads) => void, dt = 1 / 30): void {
    for (const end = this.t + seconds; this.t < end - 1e-9; ) {
      this.t += dt;
      each?.(this);
      this.rides.tick(dt, true);
      const all = [...this.at];
      for (const [id, v] of all) {
        for (const w of this.feet) this.worst = Math.min(this.worst, awayFrom(v.box, v.pose, w.x, w.y) - w.r);
        for (const [o, u] of all) if (o > id) expect(hullsMeet(v.box, v.pose, u.box, u.pose, -0.02), `${id} su ${o} a ${this.t.toFixed(1)} s`).toBe(false);
      }
    }
  }
  of = (id: Id, event: RideEvent) => this.heard.filter((h) => h.who === id && h.event === event);
}

describe('chi va da sé', () => {
  const EAST: Point[] = [[-20, 0], [20, 0]];

  it('arriva in fondo, si ferma, e il modulo sente quando è vicino e quando è arrivato; una via dopo l’altra non si ferma', () => {
    const w = new Roads();
    w.add(1, EAST, { near: 8 });
    w.run(4);
    w.add(1, [[20, 0], [40, 0]], { after: true, start: false });
    let slowest = Infinity;
    w.run(8, (r) => r.at.get(1)!.pose.x > 0 && r.at.get(1)!.pose.x < 30 && (slowest = Math.min(slowest, r.at.get(1)!.speed)));
    expect(w.of(1, 'net:near')).toHaveLength(1);
    expect(w.of(1, 'net:near')[0].left).toBeLessThanOrEqual(8);
    expect(slowest).toBeGreaterThan(3);
    w.run(6);
    expect(w.at.get(1)!.pose.x).toBeCloseTo(40, 0);
    expect(w.at.get(1)!.speed).toBe(0);
    expect(w.of(1, 'net:arrived').map((h) => h.on)).toEqual([true, undefined]);
  });

  it('non prende una via prima della sua ora: un rosso, una fermata con le porte aperte', () => {
    const w = new Roads();
    w.add(1, [[-20, 0], [-7, 0]], { service: true });
    w.add(1, [[-7, 0], [20, 0]], { after: true, start: false, wait: 12 });
    w.run(9);
    expect(w.at.get(1)!.pose.x).toBeCloseTo(-7, 0);
    expect([...w.open]).toEqual([1]);
    w.run(6);
    expect(w.at.get(1)!.pose.x).toBeGreaterThan(-6);
    expect(w.open.size).toBe(0);
    w.run(8);
    expect(w.at.get(1)!.pose.x).toBeCloseTo(20, 0);
  });

  it('a una luce passa solo quando è aperta, anche se ci arriva tardi; se lo è già non si ferma', () => {
    const w = new Roads(), light = { from: 4, open: 5, every: 20 };
    w.add(1, [[-20, 0], [-7, 0]], { patience: 60 });
    w.add(1, [[-7, 0], [20, 0]], { after: true, start: false, gate: light });
    w.run(0.5);
    w.feet = [{ id: 9, x: -14, y: 1, r: 0.35 }];
    w.run(10);
    w.feet = [];
    // Past the first time it opened: it waits for the second, at twenty-four seconds.
    let through = 0, stood = 0;
    w.run(20, (r) => (r.at.get(1)!.pose.x > -6.9 ? (through ||= r.t) : r.at.get(1)!.speed === 0 && r.at.get(1)!.pose.x > -7.5 && (stood += 1 / 30)));
    expect(through).toBeGreaterThan(24);
    expect(through).toBeLessThan(25.5);
    expect(stood).toBeGreaterThan(5);
    const u = new Roads();
    u.add(1, [[-20, 0], [-7, 0]]);
    u.add(1, [[-7, 0], [20, 0]], { after: true, start: false, gate: { ...light, from: 1, open: 9 } });
    let slowest = Infinity;
    u.run(9, (r) => r.at.get(1)!.pose.x > -10 && r.at.get(1)!.pose.x < 10 && (slowest = Math.min(slowest, r.at.get(1)!.speed)));
    expect(slowest).toBeGreaterThan(3);
  });

  it('a una fermata sta almeno quanto le si dice da quando ci arriva, per tardi che arrivi, e chi viene sa già dove andrà poi', () => {
    const w = new Roads();
    w.add(1, [[-20, 0], [-7, 0]], { service: true, patience: 60 });
    w.add(1, [[-7, 0], [20, 0]], { after: true, start: false, stand: 6, wait: 1 });
    w.run(0.5);
    w.feet = [{ id: 9, x: -14, y: 1, r: 0.35 }];
    w.run(10);
    // Somebody holds it on its way to the stop, past its hour there.
    expect(w.open.size).toBe(0);
    expect(w.rides.courses(1)).toHaveLength(2);
    w.feet = [];
    let since = Infinity, left = 0;
    w.run(16, (r) => (r.open.size ? (since = Math.min(since, r.t)) : since < Infinity && !left && (left = r.t)));
    expect(left - since).toBeGreaterThan(5.9);
    expect(left - since).toBeLessThan(7);
    expect(w.at.get(1)!.pose.x).toBeGreaterThan(5);
  });

  it('si ferma davanti a chi attraversa e riparte; non tocca mai nessuno', () => {
    const w = new Roads();
    w.add(1, EAST);
    w.feet = [{ id: 9, x: 0.5, y: -4, r: 0.35 }];
    // Somebody crosses, slowly, right when it comes, and stops in the middle for a while.
    w.run(20, (r) => {
      const p = r.feet[0];
      if (r.t > 2 && !(p.y > 0.6 && r.t < 9)) p.y = Math.min(5, p.y + 1.2 / 30);
    });
    expect(w.worst).toBeGreaterThan(0.2);
    expect(w.at.get(1)!.pose.x).toBeCloseTo(20, 0);
    expect(Math.max(...w.of(1, 'net:arrived').map((h) => h.t))).toBeGreaterThan(10);
  });

  it('chi le corre addosso la ferma al volo', () => {
    const w = new Roads();
    w.add(1, EAST);
    w.feet = [{ id: 9, x: 0, y: -3, r: 0.35 }];
    w.run(12, (r) => {
      const v = r.at.get(1)!, p = r.feet[0];
      // From the sidewalk, in front of its bow, when it is three tiles away.
      if (v.pose.x > -3 && p.y < 1) p.y += 5 / 30;
    });
    expect(w.worst).toBeGreaterThan(-0.02);
  });

  it('va attorno a chi resta fermo nella corsia, dopo un po’', () => {
    const w = new Roads();
    w.add(1, EAST);
    w.run(1);
    w.feet = [{ id: 9, x: 6, y: 1, r: 0.35 }];
    w.run(25);
    expect(w.worst).toBeGreaterThan(0);
    expect(w.at.get(1)!.pose.x).toBeCloseTo(20, 0);
    expect(w.of(1, 'net:held')).toHaveLength(0);
  });

  it('fermo proprio dietro a un mezzo che resta lì indietreggia un po’, e gli gira attorno', () => {
    for (const [d, spec] of [[BUS, SLOW], [CAR, SPEC]] as const) {
      const w = new Roads();
      // Not waited for: it will stand there for ten minutes.
      w.add(2, [[8, 0], [30, 0]], { wait: 600 });
      w.add(1, [[-26, 0], [36, 0]], {}, d, spec);
      let far = -Infinity, back = 0;
      w.run(80, (r) => ((x) => ((far = Math.max(far, x)), x < 4 && (back = Math.max(back, far - x))))(r.at.get(1)!.pose.x));
      expect(back).toBeGreaterThan(2);
      expect(w.at.get(1)!.pose.x).toBeCloseTo(36, 0);
      expect(w.of(1, 'net:held')).toHaveLength(0);
    }
  });

  it('dove non c’è modo di passare aspetta, e il modulo lo sente ogni tanto', () => {
    const w = new Roads((x, y) => Math.abs(y) < 2 && x < 40);
    w.add(1, EAST, { patience: 3 });
    w.run(1);
    w.feet = [-1.2, 0, 1.2].map((y, i) => ({ id: 9 + i, x: 6, y, r: 0.5 }));
    w.run(16);
    const held = w.of(1, 'net:held');
    expect(held.length).toBeGreaterThanOrEqual(3);
    expect(held[0]).toMatchObject({ by: expect.any(Number), still: 3 });
    expect(w.worst).toBeGreaterThan(0);
    w.feet = [];
    w.run(10);
    expect(w.at.get(1)!.pose.x).toBeCloseTo(20, 0);
  });

  it('chi se ne va mentre la sua traiettoria si fa a metà non ferma il mondo: non se ne chiede più (T851)', () => {
    for (let rests = 1; rests < 60; rests++) {
      // Some stand where nothing gets past them: its course is tried with them, then as if they were gone.
      const w = new Roads((x, y) => Math.abs(y) < 2 && x < 40);
      w.feet = [-1.2, 0, 1.2].map((y, i) => ({ id: 9 + i, x: 0, y, r: 0.5 }));
      w.add(1, EAST);
      for (let n = 0; n < rests; n++) (w.t += 1 / 30), w.rides.tick(1 / 30);
      w.at.delete(1);
      for (let n = 0; n < 40; n++) (w.t += 1 / 30), w.rides.tick(1 / 30);
      expect(w.rides.size).toBe(0);
    }
  });

  it('dietro chi va piano, e dietro chi è fermo al rosso; mai nell’altra corsia', () => {
    const w = new Roads();
    w.add(1, [[-8, 0], [6, 0]], { speed: 1.5 });
    w.add(1, [[6, 0], [30, 0]], { after: true, start: false, wait: 20, speed: 1.5 });
    w.add(2, [[-22, 0], [30, 0]]);
    let left = Infinity;
    w.run(24, (r) => ((p) => p.x < 100 && (left = Math.min(left, p.y)))(r.at.get(2)!.pose));
    expect(w.at.get(2)!.pose.x).toBeLessThan(w.at.get(1)!.pose.x - CAR.length);
    expect(left).toBeGreaterThan(0.6);
    // It says it waits, not that they wait for each other.
    expect(w.of(2, 'net:held').length).toBeGreaterThan(0);
    expect(w.of(2, 'net:held').some((h) => h.tied)).toBe(false);
    w.run(20);
    expect(w.at.get(1)!.pose.x).toBeCloseTo(30, 0);
  });

  it('non entra in un incrocio da cui non uscirebbe: aspetta dove comincia', () => {
    for (const across of [0, 14]) {
      const w = new Roads();
      // Past the crossing one stands at its light, its tail a little out of it.
      w.add(2, [[8, 0], [40, 0]], { wait: 14 });
      w.add(1, [[-24, 0], [-7, 0]]);
      w.add(1, [[-7, 0], [40, 0]], { after: true, start: false, across });
      w.run(12);
      const x = w.at.get(1)!.pose.x;
      if (across) expect(x).toBeCloseTo(-7, 0);
      else expect(x).toBeGreaterThan(1);
      w.run(20);
      expect(w.at.get(1)!.pose.x).toBeGreaterThan(20);
    }
    // One that stays there past it (a bus at the end of its line) is gone round, from the line, and never at red.
    const b = new Roads();
    b.add(2, [[8, 0], [30, 0]], { stand: 600 });
    b.add(1, [[-24, 0], [-7, 0]]);
    b.add(1, [[-7, 0], [40, 0]], { after: true, start: false, across: 14, gate: { from: 0, open: 14, every: 38 } });
    let red = false;
    b.run(60, (r) => ((p, on) => (red ||= p.x > -6.5 && p.x < -4 && on > 14.2 && on < 37.8))(r.at.get(1)!.pose, r.t % 38));
    expect(red).toBe(false);
    expect(b.at.get(1)!.pose.x).toBeCloseTo(40, 0);
    // Who goes on before it is no reason to wait.
    const w = new Roads();
    w.add(2, [[-7, 0], [40, 0]]);
    w.add(1, [[-24, 0], [-7, 0]]);
    w.add(1, [[-7, 0], [40, 0]], { after: true, start: false, across: 14 });
    let stood = 0;
    w.run(9, (r) => (stood += r.t > 4 && r.at.get(1)!.speed < 0.1 ? 1 : 0));
    expect(stood).toBe(0);
    expect(w.at.get(1)!.pose.x).toBeGreaterThan(5);
  });

  it('due che si incrociano dove c’è posto per uno: uno aspetta, passano tutti e due', () => {
    const w = new Roads();
    // A car parked on either side leaves the width of one between them.
    w.solids = [{ x: 0, y: 2.2, w: 3.8, h: 1.8 }, { x: 0.5, y: -2.2, w: 3.8, h: 1.8 }];
    w.add(1, [[-22, 0], [22, 0]]);
    w.add(2, [[22, 0], [-22, 0]]);
    w.run(30);
    expect(w.at.get(1)!.pose.x).toBeCloseTo(22, 0);
    expect(w.at.get(2)!.pose.x).toBeCloseTo(-22, 0);
  });

  it('a un incrocio senza segnali quattro per quattro strade si danno la precedenza, e nessuno resta lì', () => {
    const w = new Roads();
    const from: Point[] = [[-22, 0], [22, 0], [0, -22], [0, 22]];
    // Four that turn left, behind each one that goes straight on; who has come to the end goes away.
    from.forEach((p, i) => w.add(i + 1, [p, [0, 0], [-p[1] || 0, p[0] || 0]]));
    from.forEach((p, i) => w.add(i + 5, [[p[0] * 1.6, p[1] * 1.6], [0, 0], [-p[0], -p[1]]]));
    const left = new Set(from.flatMap((_, i) => [i + 1, i + 5]));
    w.run(90, (r) => {
      for (const id of left) if (r.of(id, 'net:arrived').length) (left.delete(id), r.at.delete(id));
    });
    expect([...left].map((id) => `${id} a ${w.at.get(id)!.pose.x.toFixed(1)},${w.at.get(id)!.pose.y.toFixed(1)}`)).toEqual([]);
  }, 60_000);

  it('due faccia a faccia: chi ha dove, torna indietro e lascia passare l’altro', () => {
    const w = new Roads((x, y) => Math.abs(y) < 2 && Math.abs(x) < 40);
    // For fourteen tiles there is the width of one; the second stands at the far mouth of it, and then wants to go in where the first is coming out.
    w.solids = [{ x: 4, y: 1.8, w: 14, h: 1.6 }];
    w.add(1, [[-22, 0], [28, 0]]);
    w.add(2, [[30, 0], [15, 0]]);
    w.run(8);
    const v = w.at.get(1)!, far = v.pose.x;
    expect(far).toBeGreaterThan(2);
    w.add(2, [[15, 0], [-26, 0]], { start: false });
    let back = far;
    w.run(60, (r) => (back = Math.min(back, r.at.get(1)!.pose.x)));
    expect(back).toBeLessThan(-3);
    expect(w.at.get(2)!.pose.x).toBeCloseTo(-26, 0);
    expect(v.pose.x).toBeCloseTo(28, 0);
  });

  it('chi arriva aspetta di sapere tutta la sua via, e non arriva dove l’altro non passerebbe più', () => {
    const narrow = () => {
      const w = new Roads((x, y) => Math.abs(y) < 2 && Math.abs(x) < 40);
      w.solids = [{ x: 4, y: 1.8, w: 14, h: 1.6 }];
      w.add(1, [[-22, 0], [28, 0]]);
      w.run(6);
      expect(w.at.get(1)!.pose.x).toBeGreaterThan(-3);
      return w;
    };
    // By the first of its ways alone it would go; with the next, into the narrow place somebody is coming through, it is not put there at all.
    const w = narrow(), at = lineStart([[20, 0], [15, 0]], 1)!;
    w.add(2, [[20, 0], [15, 0]]);
    w.add(2, [[15, 0], [-26, 0]], { after: true, start: false });
    w.run(1);
    expect(w.of(2, 'net:left')).toMatchObject([{ why: 'taken' }]);
    expect(w.at.get(2)!.pose).toMatchObject({ x: expect.closeTo(at.x, 3), y: expect.closeTo(at.y, 3) });
    const u = narrow();
    u.add(2, [[20, 0], [15, 0]]);
    u.run(6);
    expect(u.of(2, 'net:left')).toHaveLength(0);
    expect(u.at.get(2)!.pose.x).toBeCloseTo(15, 0);
  });

  it('due che si aspettano a vicenda lo dicono, chi sta dietro a loro no', () => {
    const w = new Roads((x, y) => Math.abs(y) < 1.2 && Math.abs(x) < 40), at = (id: Id, x: number, heading: number) => w.at.set(id, { spec: SPEC, roller: rollerOf(CAR), box: boxOf(CAR), pose: { x, y: 0, heading }, speed: 0 });
    // In a lane of one, each with nothing behind it that it has done.
    at(1, -6, Math.PI / 2), at(2, 6, -Math.PI / 2), at(3, -16, Math.PI / 2);
    w.add(1, [[-6, 0], [30, 0]], { start: false, lane: 0 });
    w.add(2, [[6, 0], [-30, 0]], { start: false, lane: 0 });
    w.add(3, [[-16, 0], [30, 0]], { start: false, lane: 0 });
    w.run(16);
    for (const [id, by] of [[1, 2], [2, 1]]) expect(w.of(id, 'net:held').at(-1), String(id)).toMatchObject({ by, tied: true });
    expect(w.of(3, 'net:held').at(-1)).toMatchObject({ by: 1 });
    expect(w.of(3, 'net:held').some((h) => h.tied)).toBe(false);
  });

  it('due faccia a faccia dove nessuno ha dove tornare: il più stretto si fa da parte fra ciò che sta lungo la strada', () => {
    // Six tiles of road with something on either side now and then: a bus takes the middle of it, and between two things there is room for a car beside it.
    const six = (x: number, y: number) => Math.abs(y) < 3 && Math.abs(x) < 60, w = new Roads(six, six);
    for (let x = -48; x <= 48; x += 8) w.solids.push({ x, y: -2.8, w: 2, h: 0.6 });
    for (let x = -42; x <= 54; x += 16) w.solids.push({ x, y: 2.6, w: 2, h: 1 });
    w.add(1, [[-20, 0], [40, 0]], { lane: 1 });
    w.add(2, [[32, 0], [20, 0]], { lane: 0.9 }, BUS, SLOW);
    w.run(14);
    const near = w.at.get(1)!.pose.x;
    expect(near).toBeGreaterThan(5);
    w.add(2, [[20, 0], [-40, 0]], { start: false, lane: 1.5 }, BUS, SLOW);
    w.run(70);
    expect(w.at.get(1)!.pose.x).toBeCloseTo(40, 0);
    expect(w.at.get(2)!.pose.x).toBeCloseTo(-40, 0);
  }, 60_000);

  it('prima dei binari aspetta il treno, e non ci si ferma sopra', () => {
    const w = new Roads();
    w.rail = { x0: -1, x1: 1, train: (t) => (t > 3 && t < 9 ? { x: 0, y: -30 + (t - 3) * 10, heading: 0 } : undefined) };
    w.add(1, EAST);
    let on = false;
    w.run(20, (r) => {
      const p = r.at.get(1)!.pose, train = r.rail!.train(r.t);
      if (train) on ||= hullsMeet(boxOf(CAR), p, boxOf({ length: 8, width: 2.4 }), train, 0);
    });
    expect(on).toBe(false);
    expect(w.at.get(1)!.pose.x).toBeCloseTo(20, 0);
    // Somebody stands past the rails: it waits on this side of them, not on them.
    const u = new Roads();
    u.rail = { x0: -1, x1: 1, train: () => undefined };
    u.add(1, EAST, { patience: 60 });
    u.run(1);
    u.feet = [{ id: 9, x: 4, y: 1, r: 0.35 }];
    u.run(12);
    expect(u.at.get(1)!.pose.x + CAR.length / 2).toBeLessThan(-0.5);
  });

  it('non comincia addosso a nessuno, e lo dice', () => {
    const w = new Roads();
    w.feet = [{ id: 9, x: -20, y: 1, r: 0.35 }];
    w.late.add(1);
    w.add(1, EAST);
    w.run(1);
    expect(w.of(1, 'net:left')).toMatchObject([{ why: 'taken' }]);
    expect(w.rides.seen(1)).toMatchObject({ ways: 0, v: 0 });
    // Said at once, where its form is known: nor where another is about to be put.
    const o = new Roads(), ask: RideAsk = { line: EAST, lane: 1, speed: 4, after: false, turn: false, start: true, near: 0, wait: 0, stand: 0, patience: 5, service: false };
    o.add(1, EAST);
    o.at.set(2, { ...o.at.get(1)!, pose: { x: 1e4, y: 0, heading: 0 } });
    expect(o.rides.go(2, 'prova', { ...ask, line: [[-18, 0], [20, 0]] })).toBe('taken');
    expect(o.rides.go(2, 'prova', { ...ask, line: [[-10, 0], [20, 0]] })).toBe(true);
    // Nor where one cannot go: no way there.
    const u = new Roads();
    u.solids = [{ x: 0, y: 0, w: 1, h: 9 }];
    u.add(1, EAST);
    u.run(2);
    expect(u.of(1, 'net:left')).toMatchObject([{ why: 'way' }]);
  });

  it('i rifiuti: ancora in moto, troppe vie; e a richiesta è lasciato lì', () => {
    const w = new Roads();
    w.add(1, EAST);
    w.run(2);
    const ask: RideAsk = { line: EAST, lane: 1, speed: 4, after: false, turn: false, start: false, near: 0, wait: 0, stand: 0, patience: 5, service: false };
    expect(w.rides.go(1, 'prova', ask)).toBe('moving');
    for (let i = 1; i < RIDE.ways; i++) expect(w.rides.go(1, 'prova', { ...ask, after: true })).toBe(true);
    expect(w.rides.go(1, 'prova', { ...ask, after: true })).toBe('many');
    expect(w.rides.moduleOf(1)).toBe('prova');
    expect(w.rides.release(1)).toBe(true);
    expect([w.rides.has(1), w.at.get(1)!.speed]).toEqual([false, 0]);
    expect(w.rides.release(1)).toBe(false);
    // Whose vehicle is gone is gone from the rides.
    w.add(2, EAST);
    w.at.delete(2);
    w.run(0.1);
    expect(w.rides.size).toBe(0);
  });

  it('lo stesso mondo va allo stesso modo', () => {
    const go = () => {
      const w = new Roads();
      w.solids = [{ x: 6, y: 2.2, w: 3.8, h: 1.8 }];
      w.add(1, EAST);
      w.add(2, [[20, 0], [0, 0], [0, 20]]);
      w.feet = [{ id: 9, x: 3, y: -3, r: 0.35 }];
      w.run(12, (r) => (r.feet[0].y += 0.7 / 30));
      return [...w.at.values()].map((v) => v.pose);
    };
    expect(go()).toEqual(go());
  });
});

describe('due che si incrociano, passo per passo', () => {
  const straight = (from: Point, to: Point): Course => made(courseAlong({ ...asked(CAR, lineStart([from, to], 1)!, [from, to]), clear: () => true, road: undefined }))!;
  it('chi va nell’altra corsia non dà fastidio; chi taglia la strada sì, e uno dei due può sempre andare', () => {
    const box = boxOf(CAR), a = itinerary([straight([-20, 0], [20, 0])]);
    expect(passing(a, box, itinerary([straight([20, 0], [-20, 0])]), box)).toBeUndefined();
    const how = passing(a, box, itinerary([straight([0, -20], [0, 20])]), box)!;
    expect(how).toBeDefined();
    let open = 0;
    for (let i = 0; i < how.n - 1; i++)
      for (let j = 0; j < how.m - 1; j++) {
        if (how.shut[i * how.m + j]) continue;
        open++;
        expect(!how.shut[(i + 1) * how.m + j] || !how.shut[i * how.m + j + 1]).toBe(true);
      }
    expect(open).toBeGreaterThan(1000);
    // One behind the other is no matter of it.
    expect(passing(a, box, itinerary([straight([-10, 0], [30, 0])]), box)).toBeUndefined();
  });
  it('l’itinerario va attraverso le traiettorie, una dopo l’altra', () => {
    const one = straight([-20, 0], [0, 0]), two = straight([0, 0], [20, 0]), whole = itinerary([one, two]);
    expect(whole.n).toBe(Math.floor((one.len + two.len) / RIDE.meet) + 1);
    for (let i = 1; i < whole.n; i++) expect(whole.at[3 * i] - whole.at[3 * (i - 1)]).toBeCloseTo(RIDE.meet, 1);
    expect(coursePose(two, 0).x).toBeCloseTo(courseEnd(one).x, 0);
  });
});

describe('ciò che chiede un modulo si legge senza fidarsi', () => {
  it('le opzioni: solo quelle, entro i tetti', () => {
    expect(readWheelOptions(undefined)).toEqual({ speed: 6, lane: 0, after: false, turn: false, start: false, near: 0, wait: 0, stand: 0, service: false });
    expect(readWheelOptions({ speed: 3, lane: -1, after: true, near: 8, wait: 20, stand: 9, patience: 4, service: true, driver: 7, across: 12, gate: { from: 5, open: 14, every: 38 } })).toMatchObject({ speed: 3, lane: -1, driver: 7, across: 12, gate: { from: 5, open: 14, every: 38 } });
    for (const bad of [{ speed: 0 }, { speed: NaN }, { speed: 13 }, { lane: 4 }, { near: 25 }, { near: -1 }, { wait: 901 }, { stand: -1 }, { gate: 4 }, { gate: { from: 1, open: 2 } }, { gate: { from: 1, open: 0, every: 9 } }, { gate: { from: 1, open: 3, every: 0 } }, { gate: { from: NaN, open: 3, every: 9 } }, { gate: { from: 1, open: 3, every: 9, more: 1 } }, { patience: 0 }, { patience: 61 }, { turn: 1 }, { driver: 1.5 }, { strada: 1 }, [], 'x', 3]) expect(readWheelOptions(bad), JSON.stringify(bad)).toBeUndefined();
  });
  it('la via: punti finiti, pochi, non troppo lunga; come tabella di Lua o come elenco', () => {
    expect(readRoadWay({ 1: { x: 0, y: 0 }, 2: { x: 10, y: 0 } })).toEqual([[0, 0], [10, 0]]);
    for (const bad of [undefined, [], [{ x: 0, y: 0 }], [{ x: 0, y: 0 }, { x: 0, y: 0 }], [{ x: 0, y: 0 }, { x: Infinity, y: 0 }], [{ x: 0, y: 0 }, { x: 'a', y: 0 }], [{ x: 0, y: 0 }, { x: 300, y: 0 }], Array.from({ length: 65 }, (_, x) => ({ x, y: 0 }))]) expect(readRoadWay(bad)).toBeUndefined();
  });
});

describe('le strade di un luogo', () => {
  it('i tratti lungo i suoi bordi, fra due capi con lo stesso nome dove si incontrano; larghi come la loro sede', () => {
    // A town of twelve places a side on flat land, its streets on every border, the main roads through it.
    const flat: NetSource = { place: 18, seaLevel: 0, level: () => 3, kind: () => TILE_LAND, district: (cx, cy) => (Math.max(Math.abs(cx), Math.abs(cy)) <= 6 ? 'every' : undefined) };
    const nets = new WorldNets({ seed: 7, types: referenceTypes(['net.road', 'net.street']), source: flat });
    let pieces = 0, crossings = 0, main = 0;
    for (let cy = -5; cy <= 5; cy++) for (let cx = -5; cx <= 5; cx++) {
      const got = placeRoads(nets, cx, cy);
      for (const p of got.pieces) {
        pieces++;
        expect(p.half).toBeGreaterThan(0);
        expect(p.verge).toBeGreaterThanOrEqual(p.half);
        expect(p.wide).toBeGreaterThanOrEqual(p.verge);
        expect([p.line[0], p.line[p.line.length - 1]]).toEqual([[p.a.x, p.a.y], [p.b.x, p.b.y]]);
        expect(roadLaid(p, () => true)).toBe(true);
        expect(roadLaid(p, () => false)).toBe(false);
        // The same stretch from the place on the other side of its border.
        const [ox, oy] = [Math.floor((p.a.x + p.b.x) / 2 / nets.S), Math.floor((p.a.y + p.b.y) / 2 / nets.S)], other = placeRoads(nets, ox, oy).pieces.find((q: RoadPiece) => q.id === p.id);
        if (p.id.startsWith('b')) expect(other).toEqual(p);
      }
      for (const n of got.nodes) (crossings += Number(n.ways > 2)), (main += Number(n.main));
    }
    expect(pieces).toBeGreaterThan(20);
    expect(crossings).toBeGreaterThan(2);
    expect(main).toBeGreaterThan(0);
  });

  it('le fermate: a destra di chi si allontana dal nodo, oltre l’incrocio, la prima casella dopo il ciglio; dove la linea finisce, di chi arriva', () => {
    const piece = (id: string, x: number): RoadPiece => ({ id, net: 'net.road', a: { key: `${x},0`, x: 18 * x, y: 0 }, b: { key: `${x + 1},0`, x: 18 * x + 18, y: 0 }, line: [[18 * x, 0], [18 * x + 18, 0]], half: 2, verge: 3, wide: 3 });
    const node = (key: string, ...sides: NetSide[]): RoadNode => ({ key, main: true, ways: sides.length, arms: sides.map((side) => ({ net: 'net.road', side })) });
    const two = [piece('b0:0,0', 0), piece('b0:1,0', 1)], [west, east] = stopsOf(node('1,0', 0, 1), two, () => true);
    expect(east).toMatchObject({ net: 'net.road', dx: 0, dy: -1 });
    expect(east.at[0]).toEqual([28, 3]);
    expect(west).toMatchObject({ dx: 0, dy: 1 });
    expect(west.at[0]).toEqual([7, -4]);
    expect(stopsOf(node('1,0', 0, 1), two, () => false)).toEqual([]);
    // The end of the line: on the right of who comes to it.
    const [last] = stopsOf(node('2,0', 0), two, () => true);
    expect(last).toMatchObject({ dx: 0, dy: -1 });
    expect(last.at[0]).toEqual([25, 3]);
    // Where it bends it goes on; at the foot of a T it ends.
    expect(lineComes(node('1,0', 0, 3), 0, () => true)).toBe(true);
    expect([0, 1, 3].map((side) => lineComes(node('1,0', 0, 1, 3), side as NetSide, () => true))).toEqual([true, true, false]);
  });

  it('in aperta campagna tre vie del campo che si incontrano sono il nodo di una contrada, con le sue fermate; due no', () => {
    // No seat on a border, so no node of its own: only the ways that end there.
    const { section } = referenceTypes(['net.road'])[0], way = (x1: number, y1: number) => ({ id: `w${x1},${y1}`, net: 'net.road', x0: 18, y0: 0, x1, y1, section, half: 3, works: [] });
    const view = (...ways: Array<ReturnType<typeof way>>) => ({ S: 18, seatsOn: () => [], node: () => undefined, waysNear: () => ways }) as unknown as NetsView;
    const got = placeRoads(view(way(0, 0), way(36, 0), way(18, -18)), 1, 0);
    expect(got.nodes).toEqual([{ key: '1,0', main: true, ways: 3, arms: [{ net: 'net.road', side: 0 }, { net: 'net.road', side: 1 }, { net: 'net.road', side: 2 }] }]);
    expect(stopsOf(got.nodes[0], got.pieces, () => true)).toHaveLength(3);
    expect(placeRoads(view(way(0, 0), way(36, 0)), 1, 0).nodes).toEqual([]);
  });

  it('dove le banchine di una stazione attraversano l’incrocio le ruote non passano: ogni strada finisce prima, da sé', () => {
    const flat: NetSource = { place: 18, seaLevel: 0, level: () => 3, kind: () => TILE_LAND, district: (cx, cy) => (Math.max(Math.abs(cx), Math.abs(cy)) <= 6 ? 'every' : undefined) };
    const nets = new WorldNets({ seed: 7, types: referenceTypes(['net.rail', 'net.road', 'net.street']), source: flat });
    let shut = 0;
    for (let cy = -6; cy <= 6; cy++) for (let cx = -6; cx <= 6; cx++) {
      const got = placeRoads(nets, cx, cy);
      for (const n of got.nodes.filter((q) => q.key.includes(':'))) {
        shut++;
        expect([n.ways, n.arms.length]).toEqual([1, 1]);
        const [x, y] = n.key.split(':')[0].split(',').map((v) => Number(v) * 18);
        for (const p of got.pieces.filter((q) => q.a.key === n.key || q.b.key === n.key)) {
          const e = p.a.key === n.key ? p.a : p.b;
          expect(Math.hypot(e.x - x, e.y - y)).toBeGreaterThanOrEqual(3);
        }
      }
    }
    expect(shut).toBeGreaterThan(0);
  });
});
