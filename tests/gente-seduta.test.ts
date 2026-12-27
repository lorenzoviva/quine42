// Who sits and who lies down, as the people of the world do (T832, ADR-0451): a household at one table, each on a chair of their own; a bunk of two whoever they are, the bed of
// a couple, the bed of an interior no module wears; the look of the second that puts them down and gets them up. On a host of the tests: the kernel's seats are in
// `sedersi.test.ts`.

import { describe, expect, it } from 'vitest';
import { World, type Id } from '../src/kernel/ecs';
import type { NpcHost } from '../src/kernel/npc/host';
import type { Spot } from '../src/kernel/npc/bedding';
import { Places } from '../src/kernel/npc/places';
import { Rests } from '../src/kernel/npc/rests';
import type { PostureRefusal, WorldSeat } from '../src/kernel/posture';

const S = 18;
const seat = (posture: 'sit' | 'lie', x: number, y: number, z = 0.5, n = 1): WorldSeat => ({ n, posture, x, y, z, yaw: 0, ...(posture === 'lie' ? { long: 0.9 } : {}), seat: { posture, lx: 0, ly: 0, up: z, yaw: 0 } });

/** A home of points half a tile apart, 6 × 4 tiles from (4, 4), its door at (4, 6); what stands in it and its seats. */
function home(door = { x: 4, y: 6 }) {
  const ecs = new World();
  const points: Spot[] = [];
  for (let y = 4.25; y < 8; y += 0.5) for (let x = 4.25; x < 10; x += 0.5) points.push({ x, y });
  const ch = { key: '0,0', cx: 0, cy: 0, stage: 'planned', tiles: 'g'.repeat(S * S), lots: [] };
  const seats = new Map<Id, WorldSeat[]>();
  const blocked = new Set<string>();
  const host = {
    ecs, modules: new Map([['bed', { manifest: { id: 'bed', name: 'Letto a castello', tags: [] } }], ['chair', { manifest: { id: 'chair', name: 'Sedia', tags: [] } }]]),
    config: { seed: 1, chunkSize: S }, palette: { g: { name: 'prato' } }, chunks: new Map([['0,0', ch]]), chunkAt: () => ch, pathCode: () => '#', homePoints: () => points, houseAt: () => undefined,
    floorAt: () => 0, ticks: 0, doorDistance: (x: number, y: number) => Math.hypot(x - door.x, y - door.y),
    freeAsWay: (x: number, y: number) => !blocked.has(`${x.toFixed(1)},${y.toFixed(1)}`),
    seatsAt: (id: Id) => seats.get(id) ?? [],
    seatsNear: (x: number, y: number, _z: number, r: number, posture: 'sit' | 'lie', who?: Id) =>
      [...seats].flatMap(([id, list]) => list.filter((s) => s.posture === posture && (s.taken === undefined || s.taken === who) && Math.hypot(s.x - x, s.y - y) <= r).map((s) => ({ id, seat: s, bed: list[0].posture === 'lie' }))),
  };
  const put = (module: string | undefined, x: number, y: number, list: WorldSeat[], more: object = {}) => {
    const id = ecs.spawn({ ...(module ? { module: { id: module } } : {}), pos: { x, y, z: 0 }, chunk: { key: '0,0' }, ...more });
    seats.set(id, list);
    return id;
  };
  const people = (...names: string[]) => names.map((name) => ecs.spawn({ pos: { x: 6, y: 6 }, chunk: { key: '0,0' }, body: { r: 0.22 }, identity: { name, family: [] } }));
  const couple = (a?: { name: string }, b?: { name: string }) => [a?.name, b?.name].sort().join() === 'Ada,Bruno';
  const places = new Places(host as unknown as NpcHost, { animal: (id) => ecs.get(id, 'identity')?.name === 'Fido', peopleOf: () => [], couple });
  const goes = (id: Id, activity: 'eat' | 'read' | 'chat' | 'cook' | 'sleep') => places.placeFor(id, ecs.get(id, 'identity'), 'home', activity)!;
  return { ecs, host, put, people, places, goes, seats, blocked, points };
}

const far = (a: Spot, b: Spot) => Math.hypot(a.x - b.x, a.y - b.y);

describe('una famiglia a tavola', () => {
  it('chi mangia, legge o chiacchiera a casa va accanto a una sedia, ognuno alla sua, dalla stessa tavola; chi cucina no; finite le sedie, in piedi', () => {
    const { put, people, goes, places } = home();
    // Two chairs at a table, one alone in the other corner (made first: the table is not found by its number).
    const [a, b] = [seat('sit', 7.2, 5), seat('sit', 7.2, 6.2)];
    put('chair', 7.2, 5, [a]);
    put('chair', 9.4, 7.6, [seat('sit', 9.4, 7.6)]);
    put('chair', 7.2, 6.2, [b]);
    const [ada, bruno, carla, dino] = people('Ada', 'Bruno', 'Carla', 'Dino');
    const [p, q] = [goes(ada, 'eat'), goes(bruno, 'chat')];
    expect(far(p, a)).toBeLessThan(0.6);
    expect(far(q, b)).toBeLessThan(0.6);
    // The third has the chair that is left; the fourth stands at home, off the door.
    expect(far(goes(carla, 'read'), { x: 9.4, y: 7.6 })).toBeLessThan(0.6);
    const last = goes(dino, 'eat');
    expect(places.atDoor(last.x, last.y)).toBe(false);
    // Asked again each has their own; who goes to cook leaves theirs, and another takes it.
    expect(goes(ada, 'eat')).toEqual(p);
    goes(ada, 'cook');
    expect(far(goes(dino, 'eat'), a)).toBeLessThan(0.6);
  });

  it('una sedia davanti a quella di un altro, sotto le sue ginocchia, non è di nessuno', () => {
    const { put, people, goes } = home();
    // One behind the other, both facing the same way (+y), half a tile apart; and one across the room.
    put('chair', 7.2, 5, [seat('sit', 7.2, 5)]);
    put('chair', 7.2, 5.5, [seat('sit', 7.2, 5.5)]);
    const [ada, bruno] = people('Ada', 'Bruno');
    expect(far(goes(ada, 'eat'), { x: 7.2, y: 5 })).toBeLessThan(0.6);
    put('chair', 9.4, 7.6, [seat('sit', 9.4, 7.6)]);
    expect(far(goes(bruno, 'eat'), { x: 9.4, y: 7.6 })).toBeLessThan(0.6);
  });

  it('una sedia che non si raggiunge (sotto il tavolo, in un angolo) non è di nessuno; all’altra si va dal punto da cui ci si siede', () => {
    const { host, put, people, goes, seats } = home();
    const under = put('chair', 7.2, 5, [seat('sit', 7.2, 5)]), open = put('chair', 7.2, 6.6, [seat('sit', 7.2, 6.6)]);
    type Goes = (p: Spot) => boolean;
    const from = (where: (by: Id) => Spot[]) => ((host as { standBy?: unknown }).standBy = (_id: Id, by: Id, _n: number, ok: Goes) => where(by).find(ok));
    from((by) => (by === under ? [] : [{ x: 7.6, y: 6.6 }]));
    const [ada] = people('Ada');
    expect(goes(ada, 'eat')).toEqual({ x: 7.6, y: 6.6 });
    // Who sits on it already and goes on with something else has it still.
    const [carla] = people('Carla');
    from((by) => (by === under ? [{ x: 7.6, y: 5 }] : []));
    seats.set(under, [{ ...seat('sit', 7.2, 5), taken: carla }]);
    expect(goes(carla, 'read')).toEqual({ x: 7.6, y: 5 });
    seats.set(under, [seat('sit', 7.2, 5)]);
    // Off the floor of the home (the room beyond the wall): not theirs.
    from((by) => (by === open ? [{ x: 12, y: 6.6 }] : []));
    const [bruno] = people('Bruno');
    expect(far(goes(bruno, 'eat'), { x: 12, y: 6.6 })).toBeGreaterThan(1.5);
    // The first of its points is a pocket nobody walks to: the next one, a step from the floor.
    (host as { freeAsWay: unknown }).freeAsWay = (x: number, y: number) => Math.hypot(x - 7.55, y - 6.6) > 0.2;
    from((by) => (by === open ? [{ x: 7.55, y: 6.6 }, { x: 6.8, y: 6.6 }] : []));
    expect(goes(ada, 'eat')).toEqual({ x: 6.8, y: 6.6 });
  });

  it('un letto non è una sedia: dove c’è solo quello si cena dove si cenava, lontano dalla porta', () => {
    const { put, people, goes, places } = home();
    const [ada] = people('Ada');
    const before = goes(ada, 'eat');
    expect(places.atDoor(before.x, before.y)).toBe(false);
    put('bed', 8, 7, [seat('lie', 8, 7), seat('sit', 8, 7, 0.5, 2)]);
    expect(goes(ada, 'eat')).toEqual(before);
  });
});

describe('di chi è un letto', () => {
  it('un letto a castello è di due, chiunque siano; uno a due piazze di una coppia; uno solo di uno; anche il pezzo di un interno che nessun modulo veste', () => {
    const { put, people, goes, places } = home();
    const bunk = put('bed', 8.5, 5, [seat('lie', 8.5, 5, 0.3), seat('lie', 8.5, 5, 0.8, 2)]);
    const [ada, carla, dino] = people('Ada', 'Carla', 'Dino');
    for (const id of [ada, carla]) {
      goes(id, 'sleep');
      expect(places.bedOf(id)).toBe(bunk);
    }
    goes(dino, 'sleep');
    expect(places.bedOf(dino)).toBeUndefined();
    // The bed of the library in an interior, with no module: by its name.
    const wide = put(undefined, 6, 7, [seat('lie', 5.8, 7), seat('lie', 6.2, 7, 0.5, 2)], { fitted: { name: 'Letto di noce', model: 'letto' } });
    goes(dino, 'sleep');
    expect(places.bedOf(dino)).toBe(wide);
    // Side by side it is of a couple: not of a guest and Dino.
    const [elsa] = people('Elsa');
    goes(elsa, 'sleep');
    expect(places.bedOf(elsa)).toBeUndefined();
  });

  it('la sponda davanti a una porta va bene a chi ha un materasso, non a chi dormirebbe accanto; con un’altra sponda, quella', () => {
    const { ecs, put, people, goes, places, seats, blocked } = home({ x: 9.4, y: 5 });
    const bed = put('bed', 8.5, 5, [seat('lie', 8.5, 5)]);
    // Walls all round it but toward the door.
    const sides = [[-0.6, 0], [0, 0.6], [0, -0.6], [-0.9, 0], [0, 0.9], [0, -0.9], [-0.75, 0], [0, 0.75], [0, -0.75]];
    for (const [dx, dy] of sides) blocked.add(`${(8.5 + dx).toFixed(1)},${(5 + dy).toFixed(1)}`);
    const [ada] = people('Ada');
    const at = goes(ada, 'sleep');
    expect(places.bedOf(ada)).toBe(bed);
    expect(places.atDoor(at.x, at.y)).toBe(true);
    // Its form not here yet: they would lie on the threshold.
    seats.set(bed, []);
    ecs.destroy(ada);
    const [bruno] = people('Bruno');
    goes(bruno, 'sleep');
    expect(places.bedOf(bruno)).toBeUndefined();
    // Another side free: that one.
    seats.set(bed, [seat('lie', 8.5, 5)]);
    blocked.clear();
    const free = goes(bruno, 'sleep');
    expect(places.bedOf(bruno)).toBe(bed);
    expect(places.atDoor(free.x, free.y)).toBe(false);
  });
});

describe('lo sguardo del secondo', () => {
  function watched() {
    const h = home();
    const asked: string[] = [];
    let says: PostureRefusal | undefined;
    const put = (id: Id, kind: string, seated: boolean) => {
      h.ecs.set(id, 'posture', { kind, up: seated ? 0.5 : 0 });
      if (seated) h.ecs.set(id, 'carrier', { by: 1, seat: true });
    };
    const host = {
      ...h.host,
      takeSeat: (id: Id, by: Id, posture: 'sit' | 'lie') => {
        asked.push(`${posture} ${by}`);
        if (!says) put(id, posture, true);
        return says;
      },
      restHere: (id: Id, posture: 'sit' | 'lie') => (asked.push(`${posture} floor`), put(id, posture, false), undefined),
      standUp: (id: Id) => (asked.push('stand'), h.ecs.remove(id, 'posture'), h.ecs.remove(id, 'carrier'), true),
    };
    const beds = new Map<Id, Id>();
    const rests = new Rests(host as unknown as NpcHost, (id) => h.ecs.get(id, 'identity')?.name === 'Fido', (id) => beds.get(id));
    const does = (id: Id, kind: string | undefined, still = true) => (kind ? h.ecs.set(id, 'activity', { kind, still }) : h.ecs.remove(id, 'activity'), rests.look(id));
    return { ...h, host, rests, beds, asked, does, refuse: (why?: PostureRefusal) => (says = why) };
  }
  const how = (ecs: World, id: Id) => ecs.get(id, 'posture')?.kind;

  it('chi arriva si siede, chi va via si alza; dal letto alla tavola prima in piedi; chi cammina non si siede', () => {
    const w = watched();
    const [ada] = w.people('Ada');
    const chair = w.put('chair', 6.4, 6, [seat('sit', 6.4, 6)]), bed = w.put('bed', 6, 7, [seat('lie', 6, 7)]);
    w.beds.set(ada, bed);
    w.does(ada, 'eat', false);
    expect(how(w.ecs, ada)).toBeUndefined();
    w.does(ada, 'eat');
    expect(w.asked).toEqual([`sit ${chair}`]);
    w.does(ada, 'eat');
    expect(w.asked).toHaveLength(1);
    // Supper over, to bed: on their feet at this look, on the mattress at the next.
    w.does(ada, 'sleep');
    expect(how(w.ecs, ada)).toBeUndefined();
    w.does(ada, 'sleep');
    expect(w.asked).toEqual([`sit ${chair}`, 'stand', `lie ${bed}`]);
    w.does(ada, 'stroll', false);
    expect(how(w.ecs, ada)).toBeUndefined();
    // Nor who cooks, or works.
    w.does(ada, 'cook');
    expect(how(w.ecs, ada)).toBeUndefined();
  });

  it('chi non trova posto aspetta prima di cercarne un altro; il letto preso, per terra; una bestia non si siede, e dorme dov’è', () => {
    const w = watched();
    const [ada, fido] = w.people('Ada', 'Fido');
    w.put('chair', 6.4, 6, [seat('sit', 6.4, 6)]);
    w.refuse('blocked');
    w.does(ada, 'read');
    w.does(ada, 'read');
    expect(w.asked).toHaveLength(1);
    (w.host as { ticks: number }).ticks = 240;
    w.does(ada, 'read');
    expect(w.asked).toHaveLength(2);
    w.beds.set(ada, w.put('bed', 6, 7, [seat('lie', 6, 7)]));
    w.asked.length = 0;
    w.does(ada, 'sleep');
    w.does(ada, 'sleep');
    expect(w.asked.at(-1)).toBe('lie floor');
    w.asked.length = 0;
    w.does(fido, 'eat');
    expect(w.asked).toEqual([]);
    w.beds.set(fido, 99);
    w.does(fido, 'sleep');
    expect(w.asked).toEqual(['lie floor']);
  });

  it('chi qualcun altro ha messo a sedere resta come sta; chi è portato da una bestia è come la bestia lo porta', () => {
    const w = watched();
    const [ada, bruno] = w.people('Ada', 'Bruno');
    // A module of the world seated her (`world.posture`).
    w.ecs.set(ada, 'posture', { kind: 'sit', up: 0.5 });
    w.ecs.set(ada, 'carrier', { by: 1, seat: true });
    w.does(ada, 'stroll', false);
    w.does(ada, 'sleep');
    expect(w.asked).toEqual([]);
    expect(how(w.ecs, ada)).toBe('sit');
    w.ecs.set(bruno, 'carrier', { by: 1 });
    w.does(bruno, 'sleep');
    expect(w.asked).toEqual([]);
  });
});
