// The people walk (T807, ADR-0434). In the worlds the Council wrote 61 trades out of 63 said `physics.solid: true`, and a solid body stops itself first:
// nobody took a step, and no test saw it, because the seed's villager and the local Physicist's people were not solid. Now who walks by themselves
// stops nobody, whatever their manifest says (`body.ts`), also in a universe already born; they are as wide as the wanderer, so they go in by the
// doors made for that body; their ways go through the doors that stand off the middle of the tiles; who has no program for their trade goes along a
// way too (`npc/walks.ts`), not straight into the first wall. And what one has chosen to wear is on, however full their pockets are.

import { describe, expect, it } from 'vitest';
import type { TextCall } from '../src/kernel/ai/models';
import { MockAiModels } from '../src/kernel/ai/mock';
import { bodyRadius, saidSolid, stopsWalkers, walksByItself } from '../src/kernel/body';
import { bundledFiles } from '../src/kernel/bundle';
import { BODY_R } from '../src/kernel/forms';
import { addItem, countItem, newInventory, removeItem, type Inventory } from '../src/kernel/inventory';
import { Kernel } from '../src/kernel/kernel';
import type { Individual } from '../src/kernel/npc/model';
import { HouseWays, type Point } from '../src/kernel/npc/houses';
import { findRoute, ROUTE_NEAR, type Cell } from '../src/kernel/npc/route';
import { memoryStore } from '../src/kernel/repo';
import type { FileMap, Manifest } from '../src/kernel/types';
import { dressInventory, wornItems } from '../src/kernel/wearing';
import { roomToLie } from '../src/kernel/posture';
import { boot, develop, DT, settle } from './world';

const STEP = 1 / 20;
const DAY = Kernel.DAY_SECONDS;
/** A phase of day `n`: a day begins inside its morning, at 0, and the morning lasts until 0.12. */
const at = (n: number, phase: 'morning' | 'day' | 'evening' | 'night') => (n + { morning: 0, day: 0.12, evening: 0.42, night: 0.58 }[phase] - 0.12) * DAY + 1;
const look = (cls: string, size?: string) => ({ glyph: 'x', color: '#888888', class: cls, ...(size ? { size } : {}) });

/** A trade as the Council wrote them: solid, wide, its pockets full. */
const councilTrade = (id: string, more: Partial<Manifest> = {}): Manifest => ({
  id,
  name: 'Fornaia del borgo',
  kind: 'entity',
  version: '0.1.0',
  origin: 'genesi',
  description: 'La fornaia del borgo, con le maniche rimboccate.',
  appearance: { model: 'contadina', glyph: 'F', color: '#e8c07a', class: 'person', look: 'una donna robusta' },
  physics: { solid: true, radius: 0.45, pushable: false, mass: 75, friction: 1, speed: 1.6 },
  components: { wander: { dx: 0, dy: 0, t: 0, speed: 1.6 }, mind: { mode: 'wander', mood: 'tranquillo' } },
  interaction: { type: 'talk' },
  persona: 'Fornaia del borgo: parla poco e lavora molto.',
  ...more,
});

const withModule = (m: Manifest, more: FileMap = {}): FileMap => ({ ...bundledFiles, [`modules/${m.id}/manifest.json`]: JSON.stringify(m, null, 2) + '\n', ...more });

async function worldOf(files: FileMap, ai = new MockAiModels()): Promise<Kernel> {
  const k = await Kernel.boot({ files, store: memoryStore(), ai });
  await develop(k);
  return k;
}

/** The nearest free middle of a tile to a point at an offset from the wanderer, with room around. */
function openSpot(k: Kernel, dx = 2, dy = 2): { x: number; y: number } {
  const pc = k.wandererCarpet();
  for (let d = 0; d < 12; d++)
    for (let oy = -d; oy <= d; oy++)
      for (let ox = -d; ox <= d; ox++) {
        const q = { x: Math.floor(pc.x + dx) + ox + 0.5, y: Math.floor(pc.y + dy) + oy + 0.5 };
        if ([[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]].every(([a, b]) => k.free(q.x + a, q.y + b, 0.45))) return q;
      }
  throw new Error('nessun posto libero');
}

const WAYS = [[0.3, 0], [-0.3, 0], [0, 0.3], [0, -0.3]];
const free4 = (k: Kernel, id: number) => {
  const p = k.ecs.get(id, 'pos'), r = k.ecs.get(id, 'body').r;
  return WAYS.filter(([dx, dy]) => k.free(p.x + dx, p.y + dy, r, p.z)).length;
};
const play = (k: Kernel, seconds: number, until?: () => boolean): boolean => {
  for (let t = 0; t < seconds; t += STEP) {
    if (until?.()) return true;
    k.tick(STEP);
  }
  return !!until?.();
};

describe('il corpo di chi cammina da sé', () => {
  it('una persona, un animale, un automa che va a zonzo non fermano nessuno, qualunque cosa dica il manifest; un mobile, un veicolo sì', () => {
    const woman = councilTrade('npc.prova');
    expect(walksByItself(woman)).toBe(true);
    expect(stopsWalkers(woman)).toBe(false);
    // What the plan of a place already seen drew its tile with stays what it was.
    expect(saidSolid(woman)).toBe(true);
    const thing = { ...woman, persona: undefined, components: {} };
    expect(stopsWalkers(thing)).toBe(true);
    expect(stopsWalkers({ ...thing, components: { wander: { dx: 0, dy: 0, t: 0, speed: 1 } } })).toBe(false);
    expect(stopsWalkers({ ...thing, components: { wander: {} }, vehicle: { medium: 'land', speed: 2, accel: 1, turn: 1 } as Manifest['vehicle'] })).toBe(true);
    expect(stopsWalkers({ ...thing, physics: { ...thing.physics, pushable: true } })).toBe(false);
    expect(stopsWalkers({ ...thing, kind: 'item' })).toBe(false);
  });

  it('una persona è larga quanto il viandante, per cui sono fatte le porte; una bestia grande e un mobile quanto dicono', () => {
    expect(bodyRadius(councilTrade('npc.prova'))).toBe(BODY_R);
    expect(bodyRadius(councilTrade('npc.prova', { physics: { solid: true, radius: 0.2 } }))).toBe(0.2);
    expect(bodyRadius(councilTrade('npc.prova', { appearance: look('animal'), physics: { radius: 0.32 } }))).toBe(BODY_R);
    expect(bodyRadius(councilTrade('npc.prova', { appearance: look('beast'), physics: { radius: 0.4 } }))).toBe(0.4);
    expect(bodyRadius(councilTrade('npc.prova', { appearance: look('person', 'large') }))).toBe(0.45);
    expect(bodyRadius({ kind: 'entity', physics: { radius: 0.45 } })).toBe(0.45);
  });

  it('il Fisico non dice più se una persona è solida, e se lo dice la Fucina non lo scrive; di un mobile lo chiede ancora', async () => {
    const asked: Array<{ npc: boolean; solid: boolean; said: unknown }> = [];
    class Physicist extends MockAiModels {
      async text(call: TextCall) {
        const answer = await super.text(call);
        if (call.task === 'forge.physics') asked.push({ npc: (call.data as { concept: { type: string } }).concept.type === 'npc', solid: !!call.schema?.properties?.solid || !!call.schema?.required?.includes('solid'), said: JSON.parse(answer).solid });
        return answer;
      }
    }
    const k = await boot(new Physicist());
    const smith = await k.forgeModule('un fabbro che parla di spade', 'agente', 'npc');
    const chest = await k.forgeModule('una madia di legno per il pane', 'agente', 'object');
    expect(asked).toEqual([{ npc: true, solid: false, said: true }, { npc: false, solid: true, said: true }]);
    const m = k.modules.get(smith.id!)!.manifest;
    expect(m.persona).toBeTruthy();
    expect(m.physics!.solid).toBe(false);
    expect(k.modules.get(chest.id!)!.manifest.physics!.solid).toBe(true);
    expect(k.feed().some((e) => e.from === 'physicist' && /solido/.test(e.text) && /kg/.test(e.text))).toBe(true);
  }, 120_000);
});

describe('nel mondo, da un universo già nato', () => {
  it('una persona scritta solida ha quattro vie libere su quattro, e cammina fino al lavoro del suo mestiere', async () => {
    const k = await worldOf(withModule(councilTrade('npc.fornaia-antica')));
    k.time = at(2, 'morning');
    const spot = openSpot(k);
    const id = k.spawnModuleEntity(k.modules.get('npc.fornaia-antica')!, spot.x, spot.y)!;
    k.ecs.set(id, 'identity', { name: 'Agnese', persona: '', look: '', carrying: [], wearing: [], job: 'contadina' });
    k.tick(STEP);
    // The file of the universe is as it was; the body is not.
    expect(k.modules.get('npc.fornaia-antica')!.manifest.physics!.solid).toBe(true);
    expect(k.ecs.get(id, 'body')).toMatchObject({ solid: false, r: BODY_R });
    expect(free4(k, id)).toBe(4);
    const from = { ...k.ecs.get(id, 'pos') };
    expect(play(k, 5, () => !!k.ecs.get(id, 'job'))).toBe(true);
    expect(k.ecs.get(id, 'job')).toMatchObject({ id: 'farmer', phase: 'morning' });
    // She works a tile somewhere else than where she was born, and nothing stopped her.
    let path = 0, last = from;
    expect(
      play(k, 60, () => {
        const p = k.ecs.get(id, 'pos');
        path += Math.hypot(p.x - last.x, p.y - last.y);
        last = { ...p };
        return (k.ecs.get(id, 'work')?.fatti ?? 0) > 0 || (k.ecs.get(id, 'work')?.step ?? 1) > 1;
      }),
    ).toBe(true);
    expect(path).toBeGreaterThan(1);
    expect(k.ecs.get(id, 'work')?.reason).toBeUndefined();
  }, 120_000);

  it('un corpo che Lua fa solido e manda a zonzo non ferma se stesso', async () => {
    const k = await worldOf(bundledFiles);
    const spot = openSpot(k);
    const id = k.ecs.spawn({ pos: { ...spot }, body: { r: 0.4, solid: true }, wander: { dx: 0, dy: 0, t: 0, speed: 1.5 }, goal: { x: spot.x + 1.4, y: spot.y } });
    k.tick(STEP);
    expect(free4(k, id)).toBe(4);
    expect(play(k, 5, () => k.ecs.get(id, 'pos').x > spot.x + 0.15)).toBe(true);
  }, 60_000);

  it('chi si trova dentro ciò che gli è calato addosso ne esce, anche se dorme; accanto, resta dov’è', async () => {
    const k = await worldOf(withModule(councilTrade('npc.tessitrice-antica')));
    const spot = openSpot(k);
    const id = k.spawnModuleEntity(k.modules.get('npc.tessitrice-antica')!, spot.x, spot.y)!;
    k.ecs.set(id, 'identity', { name: 'Agnese', persona: '', look: '', carrying: [], wearing: [], job: 'tessitrice', routine: [] });
    k.tick(DT);
    // A block as wide as the tile, right on her (the sledge a place parks where its people were born).
    const block = k.ecs.spawn({ pos: { x: Math.floor(k.ecs.get(id, 'pos').x) + 0.5, y: Math.floor(k.ecs.get(id, 'pos').y) + 0.5 }, body: { r: 0.5, solid: true } });
    k.ecs.set(id, 'activity', { kind: 'sleep', still: true });
    const caught = () => {
      const p = k.ecs.get(id, 'pos');
      return !k.free(p.x, p.y, k.ecs.get(id, 'body').r, p.z);
    };
    (k.npc as unknown as { people: { routineNow(): undefined } }).people.routineNow = () => undefined;
    k.tick(DT);
    expect(caught()).toBe(true);
    // Not at once: two looks, a second apart (a door that turns, a form that comes).
    expect(play(k, 0.5, () => !caught())).toBe(false);
    expect(play(k, 8, () => !caught())).toBe(true);
    expect(k.ecs.alive.has(block)).toBe(true);
    const beside = { ...k.ecs.get(id, 'pos') };
    play(k, 5);
    expect(k.ecs.get(id, 'pos')).toMatchObject({ x: beside.x, y: beside.y });
  }, 60_000);

  it('chi non ha un programma per il suo mestiere va a casa lungo la via, entra dalla porta e ci resta; il giorno dopo esce', async () => {
    const k = await worldOf(withModule(councilTrade('npc.tessitrice-antica')));
    const inner = k as unknown as { interiorPoints(id: number): Array<{ x: number; y: number }>; solidOwners: Map<number, unknown>; doorSpotsOf(s: unknown): unknown[] };
    const houses = () => k.ecs.query('structure', 'chunk').filter((e) => inner.interiorPoints(e).length > 0 && inner.doorSpotsOf(inner.solidOwners.get(e)).length > 0);
    for (let n = 0; n < 400 && !houses().length; n++) {
      k.tick(DT);
      await settle(10);
    }
    const house = houses()[0];
    expect(house).toBeDefined();
    const key = k.ecs.get(house, 'chunk').key;
    k.time = at(2, 'night');
    const mid = k.ecs.get(house, 'pos');
    // Outside, a few tiles from it, on the ground of its place.
    let spot: { x: number; y: number } | undefined;
    for (let a = 0; a < 64 && !spot; a++) {
      const q = { x: Math.floor(mid.x + Math.cos(a) * 6) + 0.5, y: Math.floor(mid.y + Math.sin(a) * 6) + 0.5 };
      if (k.chunkAt(q.x, q.y)?.key === key && k.free(q.x, q.y, 0.45) && !k.lotAt(q.x, q.y)) spot = q;
    }
    const id = k.spawnModuleEntity(k.modules.get('npc.tessitrice-antica')!, spot!.x, spot!.y, key)!;
    const step = (when: string, where: string, activity: string) => ({ when, does: 'prova', where, activity });
    k.ecs.set(id, 'identity', { name: 'Agnese', persona: '', look: '', carrying: [], wearing: [], job: 'tessitrice', routine: [step('morning', 'square', 'chat'), step('day', 'square', 'chat'), step('evening', 'home', 'eat'), step('night', 'home', 'eat')] });
    // On the floor of a house, a sill over the ground outside, by its rooms.
    const indoors = () => {
      const p = k.ecs.get(id, 'pos');
      return p.z - k.groundAt(p.x, p.y) > 0.05 && k.ecs.query('structure', 'chunk').some((e) => inner.interiorPoints(e).some((q) => Math.hypot(q.x - p.x, q.y - p.y) < 1.3));
    };
    const still = () => k.ecs.get(id, 'activity')?.still === true;
    expect(play(k, 60, () => still())).toBe(true);
    expect(k.ecs.get(id, 'activity')).toMatchObject({ kind: 'eat', still: true });
    expect(indoors()).toBe(true);
    // The morning after: out again, to the square.
    k.time = at(3, 'morning');
    expect(play(k, 4, () => !still())).toBe(true);
    expect(play(k, 60, () => still())).toBe(true);
    expect(k.ecs.get(id, 'activity')).toMatchObject({ kind: 'chat', still: true });
    expect(indoors()).toBe(false);
  }, 240_000);

  it('dove nessuna via porta si passeggia lì attorno, e dopo un po’ si riprova', async () => {
    const k = await worldOf(withModule(councilTrade('npc.tessitrice-antica')));
    const spot = openSpot(k);
    const id = k.spawnModuleEntity(k.modules.get('npc.tessitrice-antica')!, spot.x, spot.y, k.chunkAt(spot.x, spot.y)!.key)!;
    k.ecs.set(id, 'identity', { name: 'Agnese', persona: '', look: '', carrying: [], wearing: [], job: 'tessitrice', routine: [{ when: 'day', does: 'prova', where: 'square', activity: 'pray' }] });
    k.time = at(2, 'day');
    const places = (k.npc as unknown as { places: { routeStep(...a: unknown[]): { x: number; y: number } | undefined; placeFor(...a: unknown[]): { x: number; y: number } | undefined } }).places;
    const walks = (k.npc as unknown as { walks: { stateOf(id: number): string | undefined } }).walks;
    const real = places.routeStep.bind(places);
    let asked = 0;
    places.placeFor = () => ({ x: spot.x + 6, y: spot.y });
    places.routeStep = () => (asked++, undefined);
    expect(play(k, 5, () => walks.stateOf(id) === 'lost')).toBe(true);
    expect(play(k, 5, () => k.ecs.get(id, 'activity')?.kind === 'stroll')).toBe(true);
    expect(k.ecs.get(id, 'activity').still).toBe(false);
    // Not at every tick: a search for a place no way goes to costs.
    expect(asked).toBe(1);
    places.routeStep = real;
    expect(play(k, 40, () => walks.stateOf(id) !== 'lost')).toBe(true);
  }, 120_000);
});

describe('la via per le porte fuori dal mezzo delle caselle', () => {
  /** A house: the tiles 4-8 × 4-8 walls a tile thick, three by three inside; `door`: whether an opening goes through the south wall under the tile 6. */
  const wall = (c: number, r: number) => c >= 4 && c <= 8 && r >= 4 && r <= 8 && (c === 4 || c === 8 || r === 4 || r === 8);
  const stands = (c: number, r: number) => Math.abs(c) < 60 && Math.abs(r) < 60 && !wall(c, r);
  const through = (c: number, r: number, dc: number, dr: number) => (c === 6 && dc === 0 && ((r === 9 && dr === -1) || (r === 7 && dr === 1)) ? 2 : false);

  it('due caselle ai lati di un muro si raggiungono per la sua apertura, contata per ciò che è lunga', () => {
    const way = findRoute([0, 6], [6, 6], stands, undefined, ROUTE_NEAR, undefined, through)!;
    expect(way.at(-1)).toEqual([6, 6]);
    const i = way.findIndex(([, r]) => r === 9);
    expect(way.slice(way.findIndex(([c, r]) => c === 6 && r === 9))).toEqual([[6, 9], [6, 7], [6, 6]]);
    expect(i).toBeGreaterThan(0);
    // And out again.
    expect(findRoute([6, 6], [6, 12], stands, undefined, ROUTE_NEAR, undefined, through)!.slice(0, 3)).toEqual([[6, 6], [6, 7], [6, 9]]);
  });

  it('una meta chiusa da ogni parte costa poco, e finisce dove si arriva più vicino, come guardando ogni casella', () => {
    const octile = (c: number, r: number, to: Cell) => {
      const dx = Math.abs(c - to[0]), dy = Math.abs(r - to[1]);
      return Math.max(dx, dy) + (Math.SQRT2 - 1) * Math.min(dx, dy);
    };
    for (const to of [[6, 6], [5, 5], [7, 6], [6, 7]] as Cell[]) {
      for (const from of [[-30, 2], [6, 20], [20, -9]] as Cell[]) {
        let tests = 0;
        const way = findRoute(from, to, (c, r) => (tests++, stands(c, r)), undefined, ROUTE_NEAR);
        // The nearest of all the tiles outside, which every tile outside reaches.
        let best = Infinity;
        for (let r = -2; r < 14; r++) for (let c = -2; c < 14; c++) if (stands(c, r) && !(c > 4 && c < 8 && r > 4 && r < 8)) best = Math.min(best, octile(c, r, to));
        expect(way === undefined ? Infinity : octile(...(way.at(-1)! as [number, number]), to)).toBe(best <= ROUTE_NEAR ? best : Infinity);
        // Looking at every tile was `ROUTE_NODES` (4000) of them, some 68 000 tests.
        expect(tests).toBeLessThan(20_000);
      }
    }
  });
});

describe('chi dorme contro un muro', () => {
  it('si stende dove c’è posto, non attraverso il muro; senza posto, dove ce n’è di più', () => {
    // From the head to the feet (T832): the middle where they stood, or shuffled along by `slide`.
    const lies = ({ yaw, slide }: { yaw: number; slide: number }, x: number, y: number) => [-0.7, -0.35, 0, 0.35, 0.7].map((d) => ({ x: x + Math.sin(yaw) * (d + slide), y: y + Math.cos(yaw) * (d + slide) }));
    // A wall to the west (x < 0): facing east or west the body would go through it.
    const free = (x: number) => x > 0;
    for (const yaw of [0, 0.5, Math.PI / 2, Math.PI]) {
      const down = roomToLie(free, 0.3, 5, yaw);
      expect(lies(down, 0.3, 5).every((q) => free(q.x))).toBe(true);
      expect(down.slide).toBe(0);
    }
    // Room already: they stay turned as they are.
    expect(roomToLie(() => true, 0, 0, 1.3)).toEqual({ yaw: 1.3, slide: 0 });
    // In a corner: along a wall, the head in it, nothing of them beyond.
    const corner = (x: number, y: number) => x > 0 && y > 0;
    const down = roomToLie(corner, 0.25, 0.25, 0);
    expect(lies(down, 0.25, 0.25).every((q) => corner(q.x, q.y))).toBe(true);
    expect(Math.abs(down.slide)).toBeGreaterThan(0.3);
    // A cell too short for a body: the way with the most room.
    const cell = (x: number, y: number) => Math.abs(x) < 0.2 && y > -0.3 && y < 0.9;
    const best = lies(roomToLie(cell, 0, 0, Math.PI / 2), 0, 0);
    expect(best.filter((q) => cell(q.x, q.y)).length).toBeGreaterThanOrEqual(3);
  });
});

describe('dentro e fuori da una casa piccola', () => {
  // A house 3 × 3 around (10, 10): walls a third of a tile thick, a door a body and a bit wide in the south wall, off the middle of every tile; a chest
  // fills the middle of the room, so that no tile of it has its middle free.
  const R = 0.22, half = 1.5, door = { x: 10.25, half: 0.3 };
  const solid = (x: number, y: number) => {
    const dx = Math.abs(x - 10), dy = Math.abs(y - 10);
    if (Math.abs(x - 10) < 0.45 && Math.abs(y - 10) < 0.45) return true;
    if (dx > half || dy > half || (dx < half - 0.35 && dy < half - 0.35)) return false;
    return !(y > 10 && Math.abs(x - door.x) <= door.half);
  };
  const free = (x: number, y: number) => {
    for (let dx = -R; dx <= R + 1e-9; dx += R / 4) for (let dy = -R; dy <= R + 1e-9; dy += R / 4) if (solid(x + dx, y + dy)) return false;
    return true;
  };
  const clear = (a: Point, b: Point) => {
    const n = Math.max(1, Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) / 0.05));
    return Array.from({ length: n + 1 }, (_, i) => free(a.x + ((b.x - a.x) * i) / n, a.y + ((b.y - a.y) * i) / n)).every(Boolean);
  };
  const box = { key: 'casa', x: 10, y: 10, half };

  it('da ogni punto della stanza si esce per la porta, girando attorno a ciò che c’è; la via è fatta di passi che un corpo fa', () => {
    let tests = 0;
    const ways = new HouseWays(box, { free: (x, y) => (tests++, free(x, y)), floor: () => 0 });
    // Behind the chest, on the side away from the door.
    for (const from of [{ x: 9.15, y: 9.15 }, { x: 10.8, y: 9.1 }, { x: 9.2, y: 10.8 }]) {
      const way = ways.out(from.x, from.y, clear)!;
      expect(way.length).toBeGreaterThan(3);
      expect(clear(from, way[0])).toBe(true);
      for (let i = 1; i < way.length; i++) expect(clear(way[i - 1], way[i])).toBe(true);
      // By the door, and out in the open.
      expect(way.some((p) => Math.abs(p.x - door.x) < 0.1 && Math.abs(p.y - 11.3) < 0.15)).toBe(true);
      expect(ways.holds(way.at(-1)!.x, way.at(-1)!.y)).toBe(false);
    }
    expect(tests).toBeLessThan(1500);
  });

  it('una casa senza porta non ha via, e un punto nel muro nemmeno', () => {
    const shut = new HouseWays(box, { free: (x, y) => free(x, y) && !(y > 11 && y < 11.6 && Math.abs(x - 10) < 1.4), floor: () => 0 });
    expect(shut.out(9.2, 9.2, clear)).toBeUndefined();
    const ways = new HouseWays(box, { free, floor: () => 0 });
    expect(ways.out(8.6, 10, clear)).toBeUndefined();
  });
});

describe('ciò che uno ha scelto di indossare si indossa', () => {
  it('a tasche piene il capo ha un posto suo; toglierlo non perde altro, e vestirsi di nuovo non lo raddoppia', () => {
    const inv = newInventory(3);
    for (const item of ['item.pane', 'item.mela', 'item.moneta']) addItem(inv, item, 1, undefined);
    expect(dressInventory(inv, { head: 'item.cappello', torso: 'item.grembiule' }, () => undefined)).toEqual(['head', 'torso']);
    expect(inv.slots.map((s) => s?.item)).toEqual(['item.pane', 'item.mela', 'item.moneta', 'item.cappello', 'item.grembiule']);
    expect(inv.worn).toEqual({ head: 3, torso: 4 });
    // Dressed again (the same outfit): the same things, once.
    expect(dressInventory(inv, { head: 'item.cappello', torso: 'item.grembiule' }, () => undefined)).toEqual(['head', 'torso']);
    expect(inv.slots).toHaveLength(5);
    // Taken from them, given away: it goes, its mark with it, the rest stays; what comes in its place is not on.
    expect(removeItem(inv, 'item.cappello', 1)).toBe(1);
    expect(inv.worn).toEqual({ torso: 4 });
    expect(['item.pane', 'item.mela', 'item.moneta', 'item.grembiule'].map((i) => countItem(inv, i))).toEqual([1, 1, 1, 1]);
    expect(addItem(inv, 'item.ciocco', 1, undefined)).toBe(1);
    expect(inv.worn).toEqual({ torso: 4 });
  });

  it('nel mondo: una fornaia con otto cose in tasca porta il grembiule del suo mestiere, tutte le altre restano, e dopo che il luogo si è scaricato è lo stesso', async () => {
    const pockets = ['item.pane', 'item.moneta', 'item.coltello', 'item.mela', 'item.cappello-paglia', 'item.scissors'].filter((i) => Object.values(bundledFiles).some((s) => s.includes(`"${i}"`)));
    const m = councilTrade('npc.fornaia-antica');
    const people: Individual[] = [{ name: 'Tazio', kind: m.id, species: 'person', gender: 'male', job: 'fabbro', family: [], routine: [], origin: 'test#fabbro', carries: [] }];
    // Eight different things: the ones of the seed there are, then the same ones that do not stack.
    const probe = await worldOf(withModule(m));
    const single = [...probe.content.items.values()].filter((d) => !pockets.includes(d.id) && !probe.wornZone(d.id)).map((d) => d.id);
    const eight = [...pockets.filter((i) => probe.content.get(i) && !probe.wornZone(i)), ...single].slice(0, 9);
    expect(eight).toHaveLength(9);
    const k = await worldOf(withModule({ ...m, inventory: eight }, { 'world/people.json': JSON.stringify({ people, expected: [] }) }));
    const meet = async (): Promise<Inventory> => {
      const spot = openSpot(k);
      const id = k.spawnModuleEntity(k.modules.get(m.id)!, spot.x, spot.y, undefined, 'test#fabbro')!;
      const full = structuredClone(k.ecs.get(id, 'inventory')) as Inventory;
      expect(full.slots.every(Boolean)).toBe(true);
      expect((await k.ensureIdentity(id))!.name).toBe('Tazio');
      const inv: Inventory = k.ecs.get(id, 'inventory');
      expect(wornItems(inv, (item) => k.wornZone(item)).torso).toBe('item.grembiule-cuoio');
      expect(countItem(inv, 'item.grembiule-cuoio')).toBe(1);
      expect(inv.slots.slice(0, full.slots.length)).toEqual(full.slots);
      const seen = structuredClone(inv);
      k.ecs.destroy(id);
      return seen;
    };
    expect(await meet()).toEqual(await meet());
  }, 120_000);
});
