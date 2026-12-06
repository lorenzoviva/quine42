// The plan of a storey as data, the proposal of T680 (docs/design/planimetria-complessi.md § 4): a pure function of the massing (the
// letter of every bay, the building of every column), of what each building is for (its typology) and of the seed, **before the wave**.
// It says, storey by storey:
//
// - the **units**: the common parts (the hall from the street door to the stair, the landing of the stair core is common by itself), the
//   dwellings, the shops and the public hall of a ground storey, a garage on the street, a storeroom (one a building at most);
// - the **rooms** of every unit with their function, the living room at the unit's door, a bathroom and at most one storeroom where a
//   bay has no wall onto the open;
// - **one door a unit** onto the common parts or the street, and inside a unit one door a room, on the way from the unit's door (a tree:
//   never two ways round); every other side between two rooms, two units, two buildings is a wall, the sides inside a room are open;
// - the **kind of every door**: the street door of a building (`main`, the «portone»), the door of a dwelling (`front`), a door between two rooms
//   (`inner`), a shop's (`shop`), a garage's (`garage`), a terrace's (`terrace`), the stair's own (`stair`);
// - the **terraces** and whose they are: the common one the stair's turret opens on, the one a dwelling has beside it.
//
// The landing of a stair core is common, and a dwelling may open on its front or on its flanks (today the set's core has the front door
// only: the flank doors are what the plan asks of the set, tessuto.ts makes them for the trial).

import type { BuildingUse, RoomUse } from '../../../src/kernel/brickfabric';
import type { ComplexBuilding, ComplexMassing } from '../../../src/kernel/complex';
import { hash32 } from '../../../src/kernel/rng';
import { DX, DY } from '../../../src/mj/wfc';

// `annex` (T696): a part too small for a dwelling under the least bays its setting asks (`PlanPremises.least`): never with T680's premises.
export const UNIT_KINDS = ['common', 'dwelling', 'shop', 'hall', 'lodging', 'garage', 'storage', 'unreached', 'annex'] as const;
export type UnitKind = (typeof UNIT_KINDS)[number];

export const DOOR_TYPES = ['main', 'front', 'inner', 'shop', 'garage', 'terrace', 'stair'] as const;
export type DoorType = (typeof DOOR_TYPES)[number];

/** What a room of the plan is for: the kernel's functions, and what the plan adds (a garage, the common hall; `void` where nobody gets). */
export type PlanUse = RoomUse | 'garage' | 'hall' | 'void' | 'fitting';

/** A side of a bay as the plan wants it: open inside a room, a wall, a door (in the middle of the side, or at the end where the landing of a stair core lies). */
export interface PlanSide {
  kind: 'open' | 'wall' | 'door';
  /** A door at an end of the side: `lo` the voxels 2-13 along it, `hi` 18-29 (the landing of a core is 12 voxels deep, at its front). */
  off?: 'lo' | 'hi';
}

export interface PlanDoor {
  /** The bay it is a door of (inside a building) and its side (0 +x, 1 +y, 2 -x, 3 -y). */
  at: [number, number, number];
  d: number;
  type: DoorType;
  off?: 'lo' | 'hi';
  building: number;
}

export interface PlanUnit {
  building: number;
  storey: number;
  kind: UnitKind;
  bays: number[];
  rooms: number[];
}

export interface PlanRoom {
  unit: number;
  use: PlanUse;
  bays: number[];
  /** Walls of its bays onto the open: where a window may stand. */
  open: number;
}

export interface PlanTerrace {
  building: number;
  layer: number;
  bays: number[];
  /** `common` the stair's turret opens on it; a unit, the dwelling beside it; `none` nobody reaches it (it is roofed). */
  owner: 'common' | 'none' | number;
}

export interface Plan {
  X: number;
  Y: number;
  Z: number;
  units: PlanUnit[];
  rooms: PlanRoom[];
  doors: PlanDoor[];
  terraces: PlanTerrace[];
  /** The unit and the room of every bay (-1 none). */
  unitOf: Int32Array;
  roomOf: Int32Array;
  /** The four sides of a bay the plan decides (a bay of a room, the landing of a stair core); undefined where the wave is free. */
  sides: (i: number) => PlanSide[] | undefined;
  /** What the plan could not do: bays of rooms nobody reaches. */
  problems: string[];
}

/** How a setting lays out its storeys (what the module would say beside its typologies). */
export interface PlanPremises {
  /** Bays a dwelling takes before a storey is cut in two, in three. */
  two: number;
  three: number;
  /** The share of the small ground rooms on the street that are a garage (a coach house, a cart shed). */
  garages: number;
  /** Whether a dwelling may open on a flank of a landing (false: the set's core of today, the front door only; to measure what it leaves out). */
  flanks?: boolean;
  /** T696: the fewest bays a dwelling takes (a kitchen, a bathroom and a bedroom are three); a part under it is an `annex`. Absent: T680's, any. */
  least?: number;
  /**
   * T696 (docs/design/catena-delle-scale.md): the rooms of a unit from a program of the library (programmi.ts) in place of the rule here.
   * It answers the rooms, each with its function and its bays, or undefined to leave the unit to the rule.
   */
  zone?: (ask: ZoneAsk) => ZoneRoom[] | undefined;
  /**
   * T696: the dwellings of a part of a storey from a program of the library (programmi.ts) in place of `share`: the bays of each, every
   * one with a bay where its door may stand and at least `least` bays; undefined to leave the part to the rule.
   */
  floor?: (ask: FloorAsk) => number[][] | undefined;
}

/** A part of a storey asked of a program (T696): its bays, those where the door of a unit may stand, the fewest bays a unit takes. */
export interface FloorAsk {
  bays: Array<{ i: number; x: number; y: number }>;
  entries: number[];
  least: number;
  /** The most units the premises of the setting give a part this large. */
  most: number;
  storey: number;
  seed: number;
}

/** What stands beyond a side of a bay of a unit, for a program that lays out its rooms. */
export type ZoneSide = 'in' | 'open' | 'street' | 'blind' | 'common';

/** A unit asked of a program (T696): its kind, its bays and the bay behind its door, what stands beyond every side. */
export interface ZoneAsk {
  kind: UnitKind;
  /** What its building is for, and what its ground storey is. */
  use: BuildingUse;
  ground: string;
  storey: number;
  bays: Array<{ i: number; x: number; y: number }>;
  entrance: number;
  side: (i: number, d: number) => ZoneSide;
  seed: number;
}

export interface ZoneRoom {
  use: PlanUse;
  bays: number[];
}
export const PLAN_PREMISES: Readonly<Record<string, PlanPremises>> = {
  neapolis: { two: 4, three: 9, garages: 0.6 },
  aurora: { two: 6, three: 12, garages: 0.25 },
  steampunk: { two: 5, three: 10, garages: 0.35 },
};

const PUBLIC: Partial<Record<BuildingUse, RoomUse>> = { tavern: 'tavern', saloon: 'saloon', bar: 'bar', restaurant: 'dining-hall', inn: 'tavern' };
const ROOM = new Set(['H', 'B']);
const LANDING: Record<string, string> = { q: 'Q', k: 'K', j: 'J' };
const OPEN_GROUND = new Set(['S', 'Y', 'G', 'P']);
const BUILT = new Set([...'PHBRFqQkKTVjJ']);

/** The plan of a complex from its massing (see the header). */
export function planOf(m: ComplexMassing, buildings: readonly ComplexBuilding[], seed: number, premises: PlanPremises): Plan {
  const { X, Y, Z } = m;
  const N = X * Y * Z;
  const idx = (x: number, y: number, z: number) => x + y * X + z * X * Y;
  const pos = (i: number): [number, number, number] => [i % X, Math.floor(i / X) % Y, Math.floor(i / (X * Y))];
  const inside = (x: number, y: number) => x >= 0 && y >= 0 && x < X && y < Y;
  const step = (i: number, d: number): number => {
    const [x, y, z] = pos(i);
    return inside(x + DX[d], y + DY[d]) ? idx(x + DX[d], y + DY[d], z) : -1;
  };
  const letterAt = (i: number) => m.letter(...pos(i));
  const buildingAt = (i: number) => m.building(pos(i)[0], pos(i)[1]);
  const isRoom = (i: number, b: number) => i >= 0 && buildingAt(i) === b && ROOM.has(letterAt(i));
  /** What stands beyond a side: the letter there (outside the grid the street on the ground, the air above). */
  const beyond = (i: number, d: number): string => {
    const [x, y, z] = pos(i);
    return m.letter(x + DX[d], y + DY[d], z);
  };
  /** A wall onto the open: beyond it no bay of a building. */
  const onOpen = (i: number, d: number): boolean => {
    const j = step(i, d);
    return j < 0 || !(buildingAt(j) >= 0 && BUILT.has(letterAt(j)));
  };

  const units: PlanUnit[] = [];
  const rooms: PlanRoom[] = [];
  const doors: PlanDoor[] = [];
  const problems: string[] = [];
  const unitOf = new Int32Array(N).fill(-1);
  const roomOf = new Int32Array(N).fill(-1);
  const doorAt = new Map<string, PlanDoor>();
  /** The landings of the stair cores: the sides the plan opens. */
  const landingSides = new Map<number, PlanSide[]>();

  const addDoor = (i: number, d: number, type: DoorType, off?: 'lo' | 'hi') => {
    const door: PlanDoor = { at: pos(i), d, type, ...(off ? { off } : {}), building: buildingAt(i) };
    doors.push(door);
    doorAt.set(`${i}|${d}`, door);
    const j = step(i, d);
    if (j >= 0) doorAt.set(`${j}|${(d + 2) % 4}`, door);
  };
  const addUnit = (building: number, storey: number, kind: UnitKind, bays: number[]): number => {
    const u = units.length;
    units.push({ building, storey, kind, bays: [...bays].sort((a, b) => a - b), rooms: [] });
    for (const i of bays) unitOf[i] = u;
    return u;
  };
  const addRoom = (unit: number, use: PlanUse, bays: number[]): number => {
    const r = rooms.length;
    let open = 0;
    for (const i of bays) for (let d = 0; d < 4; d++) if (onOpen(i, d)) open++;
    rooms.push({ unit, use, bays: [...bays].sort((a, b) => a - b), open });
    units[unit].rooms.push(r);
    for (const i of bays) roomOf[i] = r;
    return r;
  };

  /** The bays of `allowed` reached from `from` by side, nearest first. */
  const flood = (from: number, allowed: ReadonlySet<number>): number[] => {
    const out = [from];
    const seen = new Set([from]);
    for (let k = 0; k < out.length; k++)
      for (let d = 0; d < 4; d++) {
        const j = step(out[k], d);
        if (j >= 0 && allowed.has(j) && !seen.has(j)) seen.add(j), out.push(j);
      }
    return out;
  };
  const components = (bays: readonly number[]): number[][] => {
    const left = new Set(bays);
    const out: number[][] = [];
    for (const i of bays) {
      if (!left.has(i)) continue;
      const part = flood(i, left);
      for (const j of part) left.delete(j);
      out.push(part);
    }
    return out;
  };
  /** The bays shared out among the seeds, each seed's part grown a bay a turn from its own (a part is never cut in two). */
  const share = (seeds: readonly number[], bays: readonly number[]): number[][] => {
    const owner = new Map<number, number>();
    const parts = seeds.map((s) => [s]);
    seeds.forEach((s, k) => owner.set(s, k));
    const all = new Set(bays);
    for (let grew = true; grew; ) {
      grew = false;
      for (let k = 0; k < parts.length; k++) {
        let best = -1;
        for (const i of parts[k]) {
          for (let d = 0; d < 4 && best < 0; d++) {
            const j = step(i, d);
            if (j >= 0 && all.has(j) && !owner.has(j)) best = j;
          }
          if (best >= 0) break;
        }
        if (best < 0) continue;
        owner.set(best, k);
        parts[k].push(best);
        grew = true;
      }
    }
    return parts;
  };

  /**
   * The rooms of a unit one lives in, from the bay behind its door: the living room there (two bays in five of the unit, by side), then
   * rooms of one or two bays; the kitchen beside the living room, a bathroom (the smallest, a blind one first), a storeroom only where a
   * bay is blind and the unit is large, the rest bedrooms. One door a room, toward the room nearer to the unit's door.
   */
  const dwellingRooms = (u: number, entrance: number, lodging: boolean) => {
    const bays = units[u].bays;
    const all = new Set(bays);
    const order = flood(entrance, all);
    const want = bays.length <= 3 ? Math.min(2, bays.length) : Math.max(2, Math.min(4, Math.round(bays.length * 0.4)));
    // The living room: the entrance and the bays nearest to it, a square before a row.
    const living = [entrance];
    const taken = new Set(living);
    while (living.length < want) {
      let best = -1, score = -1;
      for (const j of order) {
        if (taken.has(j)) continue;
        let touch = 0;
        for (let d = 0; d < 4; d++) if (taken.has(step(j, d))) touch++;
        if (!touch) continue;
        // The bay that touches the room on more sides first (a square before a row), one with a wall onto the open before a blind one.
        const s = touch * 4 + (onOpen(j, 0) || onOpen(j, 1) || onOpen(j, 2) || onOpen(j, 3) ? 1 : 0);
        if (s > score) (score = s), (best = j);
      }
      if (best < 0) break;
      living.push(best);
      taken.add(best);
    }
    const made: Array<{ r: number; bays: number[] }> = [];
    made.push({ r: addRoom(u, lodging ? 'hotel-room' : 'living', living), bays: living });
    // The rest, part by part: rooms of two bays along a row, a bay alone where none is left beside it.
    for (const part of components(bays.filter((i) => !taken.has(i)))) {
      const left = new Set(part);
      const near = flood(part.reduce((a, b) => (order.indexOf(a) <= order.indexOf(b) ? a : b)), left);
      for (const i of near) {
        if (!left.has(i)) continue;
        left.delete(i);
        const room = [i];
        // A second bay where the part has more than two bays left, so a part of three is a room of two and one of one.
        if (left.size >= 1 && part.length >= 2) {
          const mate = [0, 1, 2, 3].map((d) => step(i, d)).find((j) => left.has(j));
          if (mate !== undefined) left.delete(mate), room.push(mate);
        }
        made.push({ r: -1, bays: room });
      }
    }
    // Their functions.
    const rest = made.slice(1);
    const blind = (b: number[]) => b.every((i) => [0, 1, 2, 3].every((d) => !onOpen(i, d)));
    const besideLiving = (b: number[]) => b.some((i) => [0, 1, 2, 3].some((d) => living.includes(step(i, d))));
    const uses = new Map<number[], PlanUse>();
    if (!lodging) {
      if (rest.length >= 2) {
        const kitchen = rest.find((x) => besideLiving(x.bays) && !blind(x.bays)) ?? rest.find((x) => besideLiving(x.bays));
        if (kitchen) uses.set(kitchen.bays, 'kitchen');
      }
      const free = () => rest.filter((x) => !uses.has(x.bays));
      if (rest.length >= 3 || free().some((x) => x.bays.length === 1 && blind(x.bays))) {
        const bath = free().sort((a, b) => a.bays.length - b.bays.length || Number(blind(b.bays)) - Number(blind(a.bays)))[0];
        if (bath && (bath.bays.length === 1 || rest.length >= 4)) uses.set(bath.bays, 'bathroom');
      }
      if (rest.length >= 4) {
        const store = free().find((x) => x.bays.length === 1 && blind(x.bays));
        if (store) uses.set(store.bays, 'storeroom');
      }
    }
    for (const x of rest) x.r = addRoom(u, uses.get(x.bays) ?? (lodging ? 'hotel-room' : 'bedroom'), x.bays);
    linkRooms(made, order);
  };

  /**
   * One door a room, toward the room reached before it from the unit's door: the first room first, never through a bathroom or a
   * storeroom if another way is there.
   */
  const linkRooms = (made: Array<{ r: number; bays: number[] }>, order: number[]) => {
    const rest = made.slice(1);
    const reachedRooms = new Set([made[0].r]);
    const through = (r: number) => (rooms[r].use === 'bathroom' || rooms[r].use === 'storeroom' || rooms[r].use === 'fitting' ? 1 : 0);
    for (let guard = 0; guard < made.length && reachedRooms.size < made.length; guard++) {
      let best: { i: number; d: number; r: number; cost: number } | undefined;
      for (const x of rest) {
        if (reachedRooms.has(x.r)) continue;
        for (const i of x.bays)
          for (let d = 0; d < 4; d++) {
            const j = step(i, d);
            if (j < 0 || roomOf[j] < 0 || !reachedRooms.has(roomOf[j])) continue;
            const cost = through(roomOf[j]) * 100 + (roomOf[j] === made[0].r ? 0 : 10) + order.indexOf(j);
            if (!best || cost < best.cost) best = { i, d, r: x.r, cost };
          }
      }
      if (!best) break;
      addDoor(best.i, best.d, 'inner');
      reachedRooms.add(best.r);
    }
  };

  /** What stands beyond a side of a bay of a unit (T696): for the programs that lay out its rooms. */
  const sideOf = (u: number, i: number, d: number): ZoneSide => {
    const j = step(i, d);
    if (j >= 0 && unitOf[j] === u) return 'in';
    if (onOpen(i, d)) return pos(i)[2] === 0 && beyond(i, d) === 'S' ? 'street' : 'open';
    if (j >= 0 && (landingSides.has(j) || (unitOf[j] >= 0 && units[unitOf[j]].kind === 'common'))) return 'common';
    return 'blind';
  };

  /** The rooms of a unit from the program of the library its premises give (T696), with the doors of the tree; false where it gives none. */
  const zoned = (u: number, entrance: number, typology: { use: BuildingUse; ground: string }): boolean => {
    if (!premises.zone) return false;
    const unit = units[u];
    const got = premises.zone({ kind: unit.kind, use: typology.use, ground: typology.ground, storey: unit.storey, bays: unit.bays.map((i) => ({ i, x: pos(i)[0], y: pos(i)[1] })), entrance, side: (i, d) => sideOf(u, i, d), seed: hash32(seed, 7103, unit.bays[0]) });
    if (!got?.length) return false;
    // The room of the entrance first: the tree of the doors starts there.
    const sorted = [...got].sort((a, b) => Number(b.bays.includes(entrance)) - Number(a.bays.includes(entrance)));
    const made = sorted.map((room) => ({ r: addRoom(u, room.use, room.bays), bays: room.bays }));
    linkRooms(made, flood(entrance, new Set(unit.bays)));
    return true;
  };

  /** A door of a unit onto the open ground: on the street first, then a yard, a garden, a portico; the side nearest to the middle of the unit's front. */
  const outsideDoor = (bays: readonly number[], prefer: readonly string[] = ['S', 'Y', 'G', 'P']): { i: number; d: number; letter: string } | undefined => {
    for (const L of prefer) {
      const list: Array<{ i: number; d: number; letter: string }> = [];
      for (const i of bays) for (let d = 0; d < 4; d++) if (pos(i)[2] === 0 && onOpen(i, d) && beyond(i, d) === L) list.push({ i, d, letter: L });
      if (list.length) return list[hash32(seed, 61, bays[0], L.charCodeAt(0)) % list.length];
    }
    return undefined;
  };

  for (const b of buildings) {
    const use = b.typology.use;
    const top = Math.max(...b.columns.map((c) => c.top));
    let garages = 0, stores = 0;
    for (let z = 0; z < top; z++) {
      const roomBays = b.columns.filter((c) => ROOM.has(m.letter(c.x, c.y, z))).map((c) => idx(c.x, c.y, z));
      // The landings of the stair cores of the storey: the front (opposite the flights) and the two flanks.
      interface Way { landing: number; d: number; to: number; flank: boolean; off?: 'lo' | 'hi' }
      const ways: Way[] = [];
      for (const c of b.columns) {
        const L = m.letter(c.x, c.y, z);
        if (!(L in LANDING)) continue;
        const i = idx(c.x, c.y, z);
        const flights = [0, 1, 2, 3].find((d) => step(i, d) >= 0 && buildingAt(step(i, d)) === b.index && letterAt(step(i, d)) === LANDING[L]);
        if (flights === undefined) continue;
        const front = (flights + 2) % 4;
        // The landing lies at the front of its bay: along a flank it is the low end where the front is -x or -y, the high end otherwise.
        const off = front >= 2 ? 'lo' : 'hi';
        landingSides.set(i, [0, 1, 2, 3].map(() => ({ kind: 'wall' as const })));
        landingSides.get(i)![flights] = { kind: 'open' };
        landingSides.get(i)![front] = { kind: 'door' };
        for (const d of premises.flanks === false ? [front] : [front, (flights + 1) % 4, (flights + 3) % 4]) {
          const j = step(i, d);
          if (isRoom(j, b.index)) ways.push({ landing: i, d, to: j, flank: d !== front, ...(d !== front ? { off } : {}) });
          else if (d === front && z === 0 && OPEN_GROUND.has(beyond(i, d))) addDoor(i, d, 'main');
        }
      }
      const openLanding = (w: Way, type: DoorType) => {
        addDoor(w.landing, w.d, type, w.off);
        landingSides.get(w.landing)![w.d] = { kind: 'door', ...(w.off ? { off: w.off } : {}) };
      };

      for (const comp of components(roomBays)) {
        let parts: number[][] = [comp];
        let commonBays = new Set<number>();
        const mine = new Set(comp);
        const front = ways.find((w) => !w.flank && mine.has(w.to));
        const hall = PUBLIC[use];
        // The ground storey of a building with a stair: a common hall from the stair's door to the street, unless the building is one
        // public hall (the stair is then inside it).
        if (z === 0 && front && !hall) {
          const order = flood(front.to, mine);
          const prev = new Map<number, number>();
          const seen = new Set([front.to]);
          const queue = [front.to];
          for (let k = 0; k < queue.length; k++)
            for (let d = 0; d < 4; d++) {
              const j = step(queue[k], d);
              if (j >= 0 && mine.has(j) && !seen.has(j)) seen.add(j), prev.set(j, queue[k]), queue.push(j);
            }
          let end: { i: number; d: number } | undefined;
          for (const L of ['S', 'Y', 'P', 'G']) {
            for (const i of order) {
              const d = [0, 1, 2, 3].find((e) => onOpen(i, e) && beyond(i, e) === L);
              if (d !== undefined) {
                end = { i, d };
                break;
              }
            }
            if (end) break;
          }
          if (end) {
            const path = [end.i];
            while (path[path.length - 1] !== front.to) path.push(prev.get(path[path.length - 1])!);
            commonBays = new Set(path);
            const u = addUnit(b.index, z, 'common', path);
            addRoom(u, 'hall', path);
            addDoor(end.i, end.d, 'main');
            openLanding(front, 'stair');
            parts = components(comp.filter((i) => !commonBays.has(i)));
          }
        }
        for (const part of parts) {
          plannedPart(part);
          // The front of a landing is always a door (the set's core has it): the bay before it has one too, whatever it became.
          for (const w of ways) if (!w.flank && part.includes(w.to) && !doorAt.has(`${w.landing}|${w.d}`)) openLanding(w, 'stair');
        }
        function plannedPart(part: number[]): void {
          const set = new Set(part);
          const into = ways.filter((w) => set.has(w.to) && !doorAt.has(`${w.landing}|${w.d}`));
          /** A side of the part on the common hall: where its door may stand. */
          const onHall = (): { i: number; d: number } | undefined => {
            for (const i of part) for (let d = 0; d < 4; d++) if (commonBays.has(step(i, d))) return { i, d };
            return undefined;
          };
          const street = part.some((i) => pos(i)[2] === 0 && [0, 1, 2, 3].some((d) => onOpen(i, d) && beyond(i, d) === 'S'));
          const out = z === 0 ? outsideDoor(part) : undefined;

          // A public building's ground: its hall with the kitchen and one storeroom behind, the door on the street.
          if (z === 0 && hall && out) {
            const u = addUnit(b.index, z, 'hall', part);
            const order = flood(out.i, set);
            // The kitchen at the far end of the hall, behind it one storeroom where the building is large: the hall stays in one piece.
            const last = order[order.length - 1];
            let kitchenBays = part.length >= 4 ? [last] : [];
            let storeBays: number[] = [];
            if (part.length >= 7) {
              const k = [0, 1, 2, 3].map((d) => step(last, d)).find((j) => j >= 0 && set.has(j) && j !== out.i);
              const hallLeft = new Set(part.filter((i) => i !== last && i !== k));
              if (k !== undefined && flood(out.i, hallLeft).length === hallLeft.size) (kitchenBays = [k]), (storeBays = [last]);
            }
            addRoom(u, hall, order.filter((i) => !kitchenBays.includes(i) && !storeBays.includes(i)));
            if (kitchenBays.length) addRoom(u, 'kitchen', kitchenBays);
            if (storeBays.length) addRoom(u, 'storeroom', storeBays);
            addDoor(out.i, out.d, 'shop');
            // The doors behind: the kitchen from the hall, the storeroom from the kitchen; the stair from the hall.
            for (const r of units[u].rooms.slice(1)) {
              const target = r === units[u].rooms[1] ? units[u].rooms[0] : units[u].rooms[1];
              let done = false;
              for (const i of rooms[r].bays) {
                for (let d = 0; d < 4 && !done; d++)
                  if (step(i, d) >= 0 && (roomOf[step(i, d)] === target || (r !== units[u].rooms[1] && roomOf[step(i, d)] === units[u].rooms[0]))) (addDoor(i, d, 'inner'), (done = true));
                if (done) break;
              }
              if (!done) problems.push(`la stanza ${rooms[r].use} dell'edificio ${b.index} non ha una porta`);
            }
            for (const w of into) if (!w.flank || roomOf[w.to] === units[u].rooms[0]) openLanding(w, 'stair');
            return;
          }
          // A ground of shops: a shop every two bays of its front, each with its door on the street; what has no street is the back room
          // of the building (one storeroom, from the hall).
          if (z === 0 && b.typology.ground === 'shops' && !hall && out && (street || !commonBays.size)) {
            const frontBays = part.filter((i) => [0, 1, 2, 3].some((d) => onOpen(i, d) && beyond(i, d) === out.letter));
            const seeds = frontBays.filter((_i, k) => k % 2 === 0).slice(0, Math.max(1, Math.floor(part.length / 2)));
            for (const shop of share(seeds, part)) {
              const u = addUnit(b.index, z, 'shop', shop);
              const d = [0, 1, 2, 3].find((e) => onOpen(shop[0], e) && beyond(shop[0], e) === out.letter)!;
              if (zoned(u, shop[0], b.typology)) {
                addDoor(shop[0], d, 'shop');
                continue;
              }
              const far = flood(shop[0], new Set(shop));
              const back = shop.length >= 4 ? far.slice(-1) : [];
              addRoom(u, 'shop', far.slice(0, far.length - back.length));
              if (back.length) {
                const r = addRoom(u, 'storeroom', back);
                const e = [0, 1, 2, 3].find((x) => step(back[0], x) >= 0 && roomOf[step(back[0], x)] === units[u].rooms[0]);
                if (e !== undefined) addDoor(back[0], e, 'inner');
                else problems.push(`il retrobottega ${r} non ha una porta`);
              }
              addDoor(shop[0], d, 'shop');
            }
            return;
          }
          // Small rooms of a ground storey nobody lives in: a garage where a street passes, one storeroom a building from the common hall.
          const small = part.length <= 2;
          if (z === 0 && small && !hall && street && !into.length && (hash32(seed, 67, part[0]) % 100) / 100 < premises.garages && garages < 2) {
            const door = outsideDoor(part, ['S'])!;
            const u = addUnit(b.index, z, 'garage', part);
            addRoom(u, 'garage', part);
            addDoor(door.i, door.d, 'garage');
            garages++;
            return;
          }
          if (z === 0 && part.length === 1 && !into.length && onHall() && !stores && part.every((i) => [0, 1, 2, 3].every((d) => !onOpen(i, d)))) {
            const h = onHall()!;
            const u = addUnit(b.index, z, 'storage', part);
            addRoom(u, 'storeroom', part);
            addDoor(h.i, h.d, 'inner');
            stores++;
            return;
          }
          // Dwellings (the rooms of an inn above its hall): one a way in, as many as the part is large.
          const lodging = use === 'inn' && z > 0;
          const kind: UnitKind = lodging ? 'lodging' : 'dwelling';
          interface Entry { bay: number; open: () => void }
          const entries: Entry[] = [];
          const firsts = new Set<number>();
          for (const w of into) {
            if (firsts.has(w.to)) continue;
            firsts.add(w.to);
            entries.push({ bay: w.to, open: () => openLanding(w, 'front') });
          }
          const h = onHall();
          if (h && !firsts.has(h.i)) (firsts.add(h.i), entries.push({ bay: h.i, open: () => addDoor(h.i, h.d, 'front') }));
          // T696: the ways in from the common parts come first; a program of the storey starts its units on them where there are any.
          const inside = entries.length;
          // The head of an outdoor stair (the massing's: `u` under `Z` beside a room).
          if (z > 0)
            for (const i of part)
              for (let d = 0; d < 4; d++) {
                const [x, y] = pos(i);
                if (beyond(i, d) === 'Z' && m.letter(x + DX[d], y + DY[d], z - 1) === 'u' && !firsts.has(i)) (firsts.add(i), entries.push({ bay: i, open: () => addDoor(i, d, 'front') }));
              }
          if (!entries.length && out) entries.push({ bay: out.i, open: () => addDoor(out.i, out.d, 'front') });
          if (!entries.length) {
            addRoom(addUnit(b.index, z, 'unreached', part), 'void', part);
            problems.push(`edificio ${b.index} piano ${z}: ${part.length} vani che nessuno raggiunge (${part.map((i) => pos(i).slice(0, 2).join(',')).join(' ')})`);
            return;
          }
          // T696: a part under the least bays of a dwelling is not one (an annex of the dwelling beside or below it: the chain's task).
          const least = lodging ? 1 : (premises.least ?? 1);
          if (part.length < least) {
            const u = addUnit(b.index, z, 'annex', part);
            entries[0].open();
            addRoom(u, 'bedroom', part);
            return;
          }
          let n = Math.min(entries.length, part.length >= premises.three ? 3 : part.length >= premises.two ? 2 : 1, Math.max(1, Math.floor(part.length / least)));
          // The bays shared out; a share under the least takes one way in less and is shared again.
          let chosen = entries.slice(0, n);
          let shares = share(chosen.map((e) => e.bay), part);
          while (n > 1 && shares.some((bays) => bays.length < least)) {
            n--;
            chosen = entries.slice(0, n);
            shares = share(chosen.map((e) => e.bay), part);
          }
          // T696: the program of the storey, where the premises give one and it holds (every share with its way in).
          const programmed = premises.floor?.({ bays: part.map((i) => ({ i, x: pos(i)[0], y: pos(i)[1] })), entries: entries.slice(0, inside || entries.length).map((e) => e.bay), least, most: n, storey: z, seed: hash32(seed, 7219, part[0]) });
          if (programmed?.length && programmed.every((bays) => entries.some((e) => bays.includes(e.bay)))) {
            shares = programmed;
            chosen = programmed.map((bays) => entries.find((e) => bays.includes(e.bay))!);
          }
          shares.forEach((bays, k) => {
            const u = addUnit(b.index, z, kind, bays);
            chosen[k].open();
            if (!zoned(u, chosen[k].bay, b.typology)) dwellingRooms(u, chosen[k].bay, lodging);
          });
        }
      }
    }
  }

  // The terraces: whose they are. The turret of a stair core opens on the common one; a terrace beside a room of the same building at
  // its level is that dwelling's, through one door; any other is nobody's (the roofs' pass roofs it).
  const terraces: PlanTerrace[] = [];
  const seenRoof = new Set<number>();
  for (const b of buildings)
    for (const c of b.columns) {
      const z = c.top;
      if (z >= Z || m.letter(c.x, c.y, z) !== 'R') continue;
      const start = idx(c.x, c.y, z);
      if (seenRoof.has(start)) continue;
      const mineRoof = new Set(b.columns.filter((k) => k.top === z && m.letter(k.x, k.y, z) === 'R').map((k) => idx(k.x, k.y, z)));
      const bays = flood(start, mineRoof);
      for (const i of bays) seenRoof.add(i);
      let owner: PlanTerrace['owner'] = 'none';
      let door: { i: number; d: number } | undefined;
      for (const i of bays)
        for (let d = 0; d < 4; d++) {
          const j = step(i, d);
          if (j < 0 || buildingAt(j) !== b.index) continue;
          if (letterAt(j) === 'T') owner = 'common';
          else if (owner === 'none' && unitOf[j] >= 0 && (units[unitOf[j]].kind === 'dwelling' || units[unitOf[j]].kind === 'lodging') && !door) door = { i: j, d: (d + 2) % 4 };
        }
      if (owner === 'none' && door && rooms[roomOf[door.i]]?.use !== 'bathroom' && rooms[roomOf[door.i]]?.use !== 'storeroom') {
        owner = unitOf[door.i];
        addDoor(door.i, door.d, 'terrace');
      }
      terraces.push({ building: b.index, layer: z, bays, owner });
    }

  const sides = (i: number): PlanSide[] | undefined => {
    const landing = landingSides.get(i);
    if (landing) return landing;
    if (unitOf[i] < 0) return undefined;
    return [0, 1, 2, 3].map((d): PlanSide => {
      const door = doorAt.get(`${i}|${d}`);
      if (door) return { kind: 'door', ...(door.off ? { off: door.off } : {}) };
      const j = step(i, d);
      return j >= 0 && roomOf[j] >= 0 && roomOf[j] === roomOf[i] ? { kind: 'open' } : { kind: 'wall' };
    });
  };
  return { X, Y, Z, units, rooms, doors, terraces, unitOf, roomOf, sides, problems };
}

/**
 * Rule 10 on the plan, before any voxel: from the open ground every bay of a room is reached through the plan's doors, the open sides of
 * the rooms, the landings and the flights of the stair cores. The bays that are not, and the units entered by more than one door.
 */
export function checkPlan(p: Plan, m: ComplexMassing): { unreached: number; twoDoors: number } {
  const { X, Y, Z } = p;
  const N = X * Y * Z;
  const seen = new Uint8Array(N);
  const stack: number[] = [];
  const letter = (i: number) => m.letter(i % X, Math.floor(i / X) % Y, Math.floor(i / (X * Y)));
  for (let i = 0; i < X * Y; i++) if (OPEN_GROUND.has(letter(i))) (seen[i] = 1), stack.push(i);
  const core = new Set([...'qQkKjJTV']);
  while (stack.length) {
    const i = stack.pop()!;
    const [x, y, z] = [i % X, Math.floor(i / X) % Y, Math.floor(i / (X * Y))];
    const s = p.sides(i);
    for (let d = 0; d < 4; d++) {
      const nx = x + DX[d], ny = y + DY[d];
      if (nx < 0 || ny < 0 || nx >= X || ny >= Y) continue;
      const j = nx + ny * X + z * X * Y;
      if (seen[j]) continue;
      const t = p.sides(j);
      const mine = s ? s[d].kind !== 'wall' : true;
      const theirs = t ? t[(d + 2) % 4].kind !== 'wall' : OPEN_GROUND.has(letter(j)) || letter(j) === 'R' || core.has(letter(j));
      // The open ground goes on by itself; a planned bay only through what the plan opens, on both sides.
      if (!s && !t && !(OPEN_GROUND.has(letter(i)) && OPEN_GROUND.has(letter(j))) && !(core.has(letter(i)) && core.has(letter(j)))) continue;
      if (mine && theirs) (seen[j] = 1), stack.push(j);
    }
    // The stair core climbs: its landing and its flights, a storey to the next.
    if (core.has(letter(i)))
      for (const dz of [1, -1]) {
        const j = i + dz * X * Y;
        if (j >= 0 && j < N && !seen[j] && core.has(letter(j))) (seen[j] = 1), stack.push(j);
      }
  }
  let unreached = 0;
  for (let i = 0; i < N; i++) if (p.unitOf[i] >= 0 && !seen[i]) unreached++;
  const ways = p.units.map(() => 0);
  for (const d of p.doors) {
    if (d.type === 'inner' || d.type === 'terrace' || d.type === 'stair') continue;
    const i = d.at[0] + d.at[1] * X + d.at[2] * X * Y;
    const j = i + DX[d.d] + DY[d.d] * X;
    for (const k of [p.unitOf[i], p.unitOf[j] ?? -1]) if (k >= 0 && p.units[k].kind !== 'common') ways[k]++;
  }
  return { unreached, twoDoors: ways.filter((n) => n > 1).length };
}
