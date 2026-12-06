// The plan of a storey of a complex as it is today (T680, docs/design/planimetria-complessi.md § 3): read from a complex of the game
// (`buildComplex`, the seed's modules), nothing of it changed. The author's 5/12, after ten complexes of neapolis: «doors as at the
// Colosseum», «too many storerooms, in a grid, square as car boxes». What is measured, building by building and storey by storey, on the
// woven grid (the record of the complex gives the brick of every bay, the kernel's set its faces):
//
// - the **doors**: every side where a body passes and a face is a door (`D`), once a side, by what it joins (two rooms, a room and the
//   landing of the stair core, a corridor, the street, a yard, a terrace, an outdoor stair);
// - the **rooms** (`fabricRooms`, the kernel's) with their function (`assignRoomUses`), their size and shape, their doors, whether a wall
//   of theirs gives onto the open (a window may stand there), and why a storeroom is one (the list of the storey was over, the rooms behind
//   a shop);
// - the **units**: the rooms of a storey joined by doors between rooms, and how each is entered (from the landing, from a corridor, from
//   outside): what one would call an apartment is a unit of two rooms or more with one way in;
// - the **terraces** and who reaches them (the turret of the stair, a door of a room, an outdoor stair).

import { goes, type BrickSet, type Fabric, type Pattern } from '../../../src/kernel/bricks';
import { assignRoomUses, builtRole, fabricRooms, type FabricRoom, type RoomUse } from '../../../src/kernel/brickfabric';
import type { ComplexBuilding, ComplexMassing, ComplexResult } from '../../../src/kernel/complex';
import { DX, DY } from '../../../src/mj/wfc';

/** The woven grid of a complex, from its record: the pattern of every bay (the air where the record says nothing). */
export function fabricOf(set: BrickSet, m: ComplexMassing, r: ComplexResult): Fabric {
  const { X, Y, Z } = m;
  const air = set.patterns.find((p) => p.brick.family === 'air');
  if (!air) throw new Error('il set non ha l\'aria');
  const at = new Int32Array(X * Y * Z).fill(air.index);
  // A variant (T595) wears its brick's pattern: the faces are the brick's.
  const baseOf = new Map<string, string>();
  for (const [base, vs] of set.variants) for (const v of vs) baseOf.set(v.name, base);
  for (const b of r.info.record.bays) {
    const name = set.byBrick.has(b.brick) ? b.brick : (baseOf.get(b.brick) ?? b.brick);
    const p = (set.byBrick.get(name) ?? []).find((q) => q.t === b.t && q.orig === b.cell);
    if (!p) throw new Error(`il set non ha il motivo ${b.brick} ${b.cell} simmetria ${b.t}`);
    at[b.at[0] + b.at[1] * X + b.at[2] * X * Y] = p.index;
  }
  return { set, X, Y, Z, at };
}

/** The families of bays inside a building. */
const INDOOR = new Set(['room', 'corridor', 'stair', 'core', 'turret']);
const COMMON = new Set(['corridor', 'core', 'turret']);

/** What a door joins, seen from the building. */
export const DOOR_KINDS = ['room-room', 'room-landing', 'cell', 'inner-stair', 'street', 'yard', 'portico', 'terrace', 'outdoor-stair', 'bridge'] as const;
export type DoorKind = (typeof DOOR_KINDS)[number];

export interface Door {
  /** The bay of the building it is a door of, the side (0 +x, 1 +y, 2 -x, 3 -y). */
  at: [number, number, number];
  d: number;
  kind: DoorKind;
  building: number;
  /** The wide door of an entrance (the set's «portone», the street door of a building). */
  main: boolean;
}

/** A room of a storey as the plan of today has it. */
export interface PlanRoom {
  building: number;
  storey: number;
  bays: number;
  /** Its box in bays. */
  w: number;
  h: number;
  use: RoomUse | undefined;
  /** Why it is a storeroom: the storey's list was over (`rest`), a room behind a shop or a hall (`back`), its typology says so (`typology`). */
  why?: 'rest' | 'back' | 'typology';
  doors: number;
  /** Doors onto the street, a yard, a portico. */
  doorsOut: number;
  /** Sides of its bays that are a wall onto the open: where a window may stand. */
  open: number;
  /** Sides on the street at the ground storey (a wall or a door there): a garage would open there. */
  street: number;
  unit: number;
}

/** The rooms of a storey joined by doors between rooms. */
export interface Unit {
  building: number;
  storey: number;
  rooms: number;
  bays: number;
  /** Doors onto the landing of the stair core, or a corridor: the ways in from the common parts. */
  common: number;
  /** Doors onto the street, a yard, a portico, a terrace, an outdoor stair. */
  outside: number;
  /** Ways up or down inside it (a straight stair, a mezzanine). */
  stairs: number;
}

export interface Terrace {
  building: number;
  layer: number;
  bays: number;
  /** How one gets there: the turret of the stair core, a door of a room, an outdoor stair or a bridge; none of them, nobody. */
  turret: boolean;
  rooms: number;
  outdoor: boolean;
}

export interface StoreyPlan {
  building: number;
  storey: number;
  typology: string;
  use: string;
  /** Bays of rooms, of corridors, of the stair core, of straight stairs. */
  bays: { room: number; corridor: number; core: number; stair: number };
  doors: Record<DoorKind, number>;
  mainDoors: number;
  /** Sides of its bays on the open at this storey, and how many of them hold a door. */
  perimeter: number;
  perimeterDoors: number;
  /**
   * The bays the massing gives to rooms (`H`, `B`) that are in no square of 2 × 2 of them: where the set has no room a bay wide, only a
   * cell of corridor fits there. And the cells of corridor that stand where a room would have fitted.
   */
  narrow: number;
  roomRoles: number;
  cellsWide: number;
}

/** A bay of corridor: a cell of 2 × 2 tiles closed by its walls, an archway at each of its ends. */
export interface Cell {
  building: number;
  storey: number;
  /** Its archways and doors a body passes. */
  doors: number;
  /** The cells of corridor beside it through an archway: two or more, a grid of cells. */
  cells: number;
}

export interface TodayPlan {
  storeys: StoreyPlan[];
  rooms: PlanRoom[];
  units: Unit[];
  terraces: Terrace[];
  doors: Door[];
  cells: Cell[];
}

const ROOMS_OF_HALL = new Set(['shop', 'tavern', 'saloon', 'bar', 'restaurant', 'inn']);

/** Today's plan of a complex: its doors, rooms, units and terraces (see the header). */
export function todayPlan(f: Fabric, m: ComplexMassing, buildings: readonly ComplexBuilding[]): TodayPlan {
  const { X, Y, Z, at, set } = f;
  const P = set.patterns;
  const idx = (x: number, y: number, z: number) => x + y * X + z * X * Y;
  const inside = (x: number, y: number, z: number) => x >= 0 && y >= 0 && z >= 0 && x < X && y < Y && z < Z;
  const pat = (x: number, y: number, z: number): Pattern | undefined => (inside(x, y, z) ? P[at[idx(x, y, z)]] : undefined);
  const indoor = (p: Pattern | undefined) => !!p && INDOOR.has(p.brick.family);

  // The rooms and their functions, as the complex's record has them.
  const rooms = fabricRooms(f, m.building);
  for (const b of new Set(rooms.map((r) => r.building))) if (b >= 0) assignRoomUses(rooms.filter((r) => r.building === b), buildings[b].typology.use, buildings[b].typology.rooms);
  const roomOf = new Int32Array(X * Y * Z).fill(-1);
  rooms.forEach((r, k) => r.bays.forEach((i) => (roomOf[i] = k)));

  // The doors, once a side: a body passes and one of the two faces is a door.
  const doors: Door[] = [];
  const roomDoors = rooms.map(() => ({ all: 0, out: 0 }));
  const links: Array<[number, number]> = [];
  const unitWays = rooms.map(() => ({ common: 0, outside: 0, stairs: 0 }));
  for (let z = 0; z < Z; z++)
    for (let y = 0; y < Y; y++)
      for (let x = 0; x < X; x++) {
        const p = pat(x, y, z)!;
        if (!indoor(p)) continue;
        const b = m.building(x, y);
        const i = idx(x, y, z);
        for (let d = 0; d < 4; d++) {
          const nx = x + DX[d], ny = y + DY[d];
          const q = pat(nx, ny, z);
          if (!q || !goes(p, q, d)) continue;
          const a = p.faces[d], o = q.faces[(d + 2) % 4];
          if (a.k !== 'D' && o.k !== 'D') continue;
          const j = idx(nx, ny, z);
          // Between two bays inside, once: from the lower index.
          if (indoor(q) && j < i) continue;
          const fam = q.brick.family;
          const mine = p.brick.family;
          let kind: DoorKind;
          if (indoor(q)) {
            const pair = new Set([mine, fam]);
            kind = pair.has('corridor') ? 'cell' : pair.has('core') || pair.has('turret') ? 'room-landing' : pair.has('stair') ? 'inner-stair' : 'room-room';
          } else kind = fam === 'roof' ? 'terrace' : fam === 'xstair' ? 'outdoor-stair' : fam === 'bridge' ? 'bridge' : fam === 'portico' ? 'portico' : fam === 'street' ? 'street' : 'yard';
          const main = p.brick.tags.includes('entrance') && a.k === 'D' && a.u1 - a.u0 >= 13;
          doors.push({ at: [x, y, z], d, kind, building: b, main });
          const out = !indoor(q);
          for (const k of [roomOf[i], indoor(q) ? roomOf[j] : -1]) {
            if (k < 0) continue;
            roomDoors[k].all++;
            if (out && (kind === 'street' || kind === 'yard' || kind === 'portico')) roomDoors[k].out++;
          }
          const ra = roomOf[i], rb = indoor(q) ? roomOf[j] : -1;
          if (ra >= 0 && rb >= 0) links.push([ra, rb]);
          else {
            const r = ra >= 0 ? ra : rb;
            if (r >= 0) {
              const other = ra >= 0 ? fam : mine;
              if (out) unitWays[r].outside++;
              else if (COMMON.has(other)) unitWays[r].common++;
              else unitWays[r].stairs++;
            }
          }
        }
      }
  // The ways up and down inside a room (the mezzanine's stair, the straight stair's seams): a room joined to a bay of a stair by a seam, or
  // two rooms one over the other through a brick's own seam, are one dwelling on two storeys.
  for (let i = 0; i < at.length; i++) {
    const p = P[at[i]];
    if (!indoor(p)) continue;
    const x = i % X, y = Math.floor(i / X) % Y, z = Math.floor(i / (X * Y));
    for (const d of [4, 5]) {
      const q = pat(x, y, z + (d === 4 ? 1 : -1));
      if (!q || !goes(p, q, d)) continue;
      if (roomOf[i] >= 0) unitWays[roomOf[i]].stairs++;
    }
  }

  // The cells of corridor: every bay of a corridor is closed by walls with an archway at its ends.
  const cells: Cell[] = [];
  for (let i = 0; i < at.length; i++) {
    const p = P[at[i]];
    if (p.brick.family !== 'corridor') continue;
    const x = i % X, y = Math.floor(i / X) % Y, z = Math.floor(i / (X * Y));
    const c: Cell = { building: m.building(x, y), storey: z, doors: 0, cells: 0 };
    for (let d = 0; d < 4; d++) {
      const q = pat(x + DX[d], y + DY[d], z);
      if (!q || !goes(p, q, d)) continue;
      c.doors++;
      if (q.brick.family === 'corridor') c.cells++;
    }
    cells.push(c);
  }

  // The units: rooms of one storey joined by doors between rooms.
  const parent = rooms.map((_r, k) => k);
  const find = (k: number): number => (parent[k] === k ? k : (parent[k] = find(parent[k])));
  for (const [a, b] of links) if (rooms[a].storey === rooms[b].storey) parent[find(a)] = find(b);
  const unitIndex = new Map<number, number>();
  const units: Unit[] = [];
  const unitOfRoom = rooms.map((r, k) => {
    const root = find(k);
    let u = unitIndex.get(root);
    if (u === undefined) {
      u = units.length;
      unitIndex.set(root, u);
      units.push({ building: r.building, storey: r.storey, rooms: 0, bays: 0, common: 0, outside: 0, stairs: 0 });
    }
    units[u].rooms++;
    units[u].bays += r.bays.length;
    units[u].common += unitWays[k].common;
    units[u].outside += unitWays[k].outside;
    units[u].stairs += unitWays[k].stairs;
    return u;
  });

  // The rooms of the plan: size, shape, doors, walls onto the open, why a storeroom.
  const exposedWall = (x: number, y: number, z: number, d: number): boolean => {
    const p = pat(x, y, z)!;
    const nx = x + DX[d], ny = y + DY[d];
    if (p.faces[d].k !== 'W') return false;
    return !(m.building(nx, ny) >= 0 && builtRole(m.letter(nx, ny, z)));
  };
  const byStoreyRank = new Map<string, FabricRoom[]>();
  for (const r of rooms) {
    const key = `${r.building}|${r.storey}`;
    byStoreyRank.set(key, [...(byStoreyRank.get(key) ?? []), r]);
  }
  const planRooms: PlanRoom[] = rooms.map((r, k) => {
    const xs = r.bays.map((i) => i % X), ys = r.bays.map((i) => Math.floor(i / X) % Y);
    let open = 0, street = 0;
    for (const i of r.bays) {
      const x = i % X, y = Math.floor(i / X) % Y, z = Math.floor(i / (X * Y));
      for (let d = 0; d < 4; d++) {
        if (exposedWall(x, y, z, d)) open++;
        if (z === 0 && m.letter(x + DX[d], y + DY[d], 0) === 'S' && (P[at[i]].faces[d].k === 'W' || P[at[i]].faces[d].k === 'D')) street++;
      }
    }
    const t = r.building >= 0 ? buildings[r.building].typology : undefined;
    const storeys = [...new Set(rooms.filter((q) => q.building === r.building).map((q) => q.storey))].sort((a, b) => a - b);
    const n = storeys.indexOf(r.storey);
    const said = n === 0 ? t?.rooms?.ground : t?.rooms?.upper;
    const why: PlanRoom['why'] = r.use !== 'storeroom' ? undefined : said?.length ? 'typology' : n === 0 && t && ROOMS_OF_HALL.has(t.use) ? 'back' : 'rest';
    return {
      building: r.building,
      storey: r.storey,
      bays: r.bays.length,
      w: Math.max(...xs) - Math.min(...xs) + 1,
      h: Math.max(...ys) - Math.min(...ys) + 1,
      use: r.use,
      ...(why ? { why } : {}),
      doors: roomDoors[k].all,
      doorsOut: roomDoors[k].out,
      open,
      street,
      unit: unitOfRoom[k],
    };
  });

  // Storey by storey: the bays, the doors by kind, the perimeter and its doors.
  const storeys: StoreyPlan[] = [];
  for (const b of buildings) {
    const top = Math.max(...b.columns.map((c) => c.top));
    for (let z = 0; z < top; z++) {
      const bays = { room: 0, corridor: 0, core: 0, stair: 0 };
      let perimeter = 0, perimeterDoors = 0;
      for (const c of b.columns) {
        const p = pat(c.x, c.y, z);
        if (!p || !indoor(p)) continue;
        const fam = p.brick.family;
        if (fam === 'room') bays.room++;
        else if (fam === 'corridor') bays.corridor++;
        else if (fam === 'stair') bays.stair++;
        else bays.core++;
        for (let d = 0; d < 4; d++) {
          const nx = c.x + DX[d], ny = c.y + DY[d];
          if (m.building(nx, ny) >= 0 && builtRole(m.letter(nx, ny, z))) continue;
          if (p.faces[d].k === 'L') continue;
          perimeter++;
          if (p.faces[d].k === 'D') perimeterDoors++;
        }
      }
      if (!bays.room && !bays.corridor && !bays.core && !bays.stair) continue;
      // Where a room fits: the bays of the roles of a room in a square of 2 × 2 of them, in this building at this storey.
      const role = (x: number, y: number) => m.building(x, y) === b.index && (m.letter(x, y, z) === 'H' || m.letter(x, y, z) === 'B');
      let narrow = 0, roomRoles = 0, cellsWide = 0;
      for (const c of b.columns) {
        if (!role(c.x, c.y)) continue;
        roomRoles++;
        let wide = false;
        for (const [ox, oy] of [[0, 0], [-1, 0], [0, -1], [-1, -1]]) if (role(c.x + ox, c.y + oy) && role(c.x + ox + 1, c.y + oy) && role(c.x + ox, c.y + oy + 1) && role(c.x + ox + 1, c.y + oy + 1)) wide = true;
        if (!wide) narrow++;
        else if (pat(c.x, c.y, z)?.brick.family === 'corridor') cellsWide++;
      }
      const count = Object.fromEntries(DOOR_KINDS.map((k) => [k, 0])) as Record<DoorKind, number>;
      let mainDoors = 0;
      for (const d of doors) {
        if (d.building !== b.index || d.at[2] !== z) continue;
        count[d.kind]++;
        if (d.main) mainDoors++;
      }
      storeys.push({ building: b.index, storey: z, typology: b.typology.id, use: b.typology.use, bays, doors: count, mainDoors, perimeter, perimeterDoors, narrow, roomRoles, cellsWide });
    }
  }

  // The terraces: the bays of a terrace of a building at one layer joined by side, and who reaches them.
  const terraces: Terrace[] = [];
  const seen = new Uint8Array(X * Y * Z);
  for (const b of buildings)
    for (const c of b.columns) {
      const z = c.top;
      const start = idx(c.x, c.y, z);
      const p0 = pat(c.x, c.y, z);
      if (seen[start] || !p0 || p0.brick.family !== 'roof' || m.letter(c.x, c.y, z) !== 'R') continue;
      const t: Terrace = { building: b.index, layer: z, bays: 0, turret: false, rooms: 0, outdoor: false };
      const stack = [start];
      seen[start] = 1;
      while (stack.length) {
        const i = stack.pop()!;
        t.bays++;
        const x = i % X, y = Math.floor(i / X) % Y;
        const p = P[at[i]];
        for (let d = 0; d < 4; d++) {
          const nx = x + DX[d], ny = y + DY[d];
          const q = pat(nx, ny, z);
          if (!q) continue;
          const j = idx(nx, ny, z);
          if (q.brick.family === 'roof' && m.building(nx, ny) === b.index && m.letter(nx, ny, z) === 'R') {
            if (!seen[j] && goes(p, q, d)) (seen[j] = 1), stack.push(j);
            continue;
          }
          if (!goes(p, q, d)) continue;
          if (q.brick.family === 'turret' || q.brick.family === 'core') t.turret = true;
          else if (q.brick.family === 'room' || q.brick.family === 'corridor') t.rooms++;
          else if (q.brick.family === 'xstair' || q.brick.family === 'bridge') t.outdoor = true;
        }
      }
      terraces.push(t);
    }
  return { storeys, rooms: planRooms, units, terraces, doors, cells };
}

/** The letters of an ASCII plan of a storey (a bay a cell of 3 × 3 characters): what stands in the bay and what its four sides are. */
export function asciiStorey(f: Fabric, m: ComplexMassing, z: number, roomUse: (i: number) => string | undefined): string[] {
  const { X, Y, at, set } = f;
  const out: string[] = [];
  const mark = (p: Pattern) => {
    const fam = p.brick.family;
    return fam === 'room' ? 'r' : fam === 'corridor' ? 'c' : fam === 'core' ? 'N' : fam === 'turret' ? 'T' : fam === 'stair' ? 's' : fam === 'roof' ? '=' : fam === 'street' ? '.' : fam === 'yard' ? ',' : fam === 'portico' ? 'p' : fam === 'xstair' ? 'x' : fam === 'bridge' ? 'b' : ' ';
  };
  const side = (k: string) => (k === 'W' ? '#' : k === 'D' ? 'D' : k === 'R' ? '~' : k === 'L' ? ':' : ' ');
  for (let y = Y - 1; y >= 0; y--) {
    const rows = ['', '', ''];
    for (let x = 0; x < X; x++) {
      const i = x + y * X + z * X * Y;
      const p = set.patterns[at[i]];
      const u = roomUse(i);
      const c = u ? u[0].toUpperCase() : mark(p);
      const b = m.building(x, y);
      const tag = b >= 0 && p.brick.family !== 'air' ? String(b % 10) : ' ';
      rows[0] += ` ${side(p.faces[1].k)}${tag}`;
      rows[1] += `${side(p.faces[2].k)}${c}${side(p.faces[0].k)}`;
      rows[2] += ` ${side(p.faces[3].k)} `;
    }
    out.push(...rows);
  }
  return out;
}
