// What the kernel makes of a structural set around the wave (T591, ADR-0295; docs/design/strutture-modulari.md § 11 M1, § 14.2): the masks
// of every bay from the massing (T568's `cellMasks`, the map of the wave: the party wall, the shops, the door at the head of an outdoor stair,
// the fences, the edges of the grid), the rooms of a woven grid and the function of each (the author's 29/11, point 2: a dwelling's entrance,
// living room, bedrooms, kitchen, bathroom, storeroom; a public building's tavern, saloon, bar, dining hall, kitchen, hotel rooms), and the
// record of a complex: bay by bay its brick, what it is (tags), the props it carries with their box, its building and its room. The record
// is what M2 writes in the form and hands to the Sculptor and to the Scenografo (`interior.design`, `InteriorRule.use`): so the generation's
// later steps — the furniture, the props of the library in place of the set's (M5) — keep to what the wave made.

import { BAY, STOREY, goes, propBox, rolesOf, type BrickSet, type Face, type Pattern, type Fabric } from './bricks';
import { DX, DY } from '../mj/wfc';

// ---------------------------------------------------------------- the massing as the masks read it

/**
 * A massing as the kernel reads it (M2 runs the program, M4 has the Council write it): the letter of every bay (`MASSING_ROLES`; outside the
 * grid the street on the ground, the air above), the building of every column (-1 none), whether a building has shops on its ground storey.
 */
export interface MassingView {
  X: number;
  Y: number;
  Z: number;
  letter: (x: number, y: number, z: number) => string;
  building: (x: number, y: number) => number;
  shops?: (building: number) => boolean;
  /** Whether a building's bays may take a pattern (T593: its typology refuses the mezzanine); absent, any. */
  allows?: (building: number, p: Pattern) => boolean;
  /** Whether a building's terrace is one floor from edge to edge (T837: the way on the walls, the top of a keep): no parapet between two bays of it. */
  oneFloor?: (building: number) => boolean;
}

/** The massing's letters that are a building's bays: everything but streets, yards, gardens, the air, bridges and outdoor stairs. */
const BUILT = new Set([...'PHBRFqQkKTVjJiIWpo']);
export const builtRole = (r: string): boolean => BUILT.has(r);

const passage = (f: Face) => f.k === 'P' || f.k === 'D';

/** Whether a pattern's bay has a fence on side d (a garden's): its outer layer holds fence voxels at a body's knees. */
function fenced(set: BrickSet, p: Pattern, d: number): boolean {
  const f = set.alphabet.indexOf('f');
  if (f < 0 || !p.brick.tags.includes('fence')) return false;
  for (let u = 0; u < BAY; u++) {
    const [x, y] = d === 0 ? [BAY - 1, u] : d === 2 ? [0, u] : d === 1 ? [u, BAY - 1] : [u, 0];
    for (let z = 1; z < 7; z++) if (p.voxels.get(x, y, z) === f) return true;
  }
  return false;
}

/** What a plan says of the masks (T724, planfabric.ts). */
export interface MaskPlan {
  /** The patterns a bay the plan decides may hold (by their place in the set), or undefined where the wave is free. */
  decided: (i: number, x: number, y: number, z: number) => Uint8Array | undefined;
  /** What the wave may not place by itself on a bay of a letter. */
  banned?: (p: Pattern, letter: string) => boolean;
}

export interface Masks {
  /** The patterns every bay may hold (x + y·X + z·X·Y): the array of its distinct mask. */
  at: Uint8Array[];
  /** The index of the distinct mask of every bay: the composed letter the engine's map reads (T568). */
  index: Int32Array;
  distinct: Uint8Array[];
  /** What constrained the masks: party walls (sides), shop doors, stair doors, fences. */
  counts: { partyWalls: number; shopDoors: number; stairDoors: number; fences: number };
}

/**
 * The patterns every bay may hold (T568): those whose roles have the massing's letter, and on their sides what the building asks — never a
 * passage toward a bay of another building (the party wall: a building is one and is reached by itself), a door on every bay of a shop's
 * ground storey on the street, the door at the head of an outdoor stair — a garden's fence on the street and only there, and no brick of
 * more bays hanging out of the grid. A bay that cannot have the soft wishes (the doors) keeps the hard ones; one that nothing fits keeps
 * what its letter allows (the wave says no, and the seed is the next one). Throws if a letter of the massing has no brick in the set.
 *
 * With a plan (T724, planfabric.ts): a bay the plan decides holds only what `decided` says (the pattern whose sides are the plan's), and
 * throws where the hard wishes leave none of it; the soft wishes are the plan's own (the doors of the shops, of the outdoor stairs), so no
 * bay has them; and what the wave may not place by itself on a letter (`banned`) is left out of the free bays.
 */
export function cellMasks(set: BrickSet, m: MassingView, plan?: MaskPlan): Masks {
  const { X, Y, Z } = m;
  const P = set.patterns;
  const byRole = new Map<string, Uint8Array>();
  for (let z = 0; z < Z; z++)
    for (let y = 0; y < Y; y++)
      for (let x = 0; x < X; x++) {
        const L = m.letter(x, y, z);
        if (byRole.has(L)) continue;
        const mask = Uint8Array.from(P, (p) => (rolesOf(p).includes(L) ? 1 : 0));
        if (!mask.some((v) => v)) throw new Error(`nessun tassello del set ${set.spec.setting} sta su "${L}"`);
        byRole.set(L, mask);
      }
  const fences = P.map((p) => [0, 1, 2, 3].map((d) => fenced(set, p, d)));
  const counts = { partyWalls: 0, shopDoors: 0, stairDoors: 0, fences: 0 };
  const at: Uint8Array[] = [];
  const index = new Int32Array(X * Y * Z);
  const distinct: Uint8Array[] = [];
  const keyOf = new Map<string, number>();
  for (let z = 0; z < Z; z++)
    for (let y = 0; y < Y; y++)
      for (let x = 0; x < X; x++) {
        const L = m.letter(x, y, z);
        const want: Array<(p: Pattern) => boolean> = [];
        const soft: Array<(p: Pattern) => boolean> = [];
        const b = m.building(x, y);
        for (let d = 0; d < 4; d++) {
          const nx = x + DX[d], ny = y + DY[d];
          const nb = nx >= 0 && ny >= 0 && nx < X && ny < Y ? m.building(nx, ny) : -1;
          const nL = m.letter(nx, ny, z);
          // A gate through a building (T837): open where it looks on the open ground (or on a bay more of its passage), blind toward what stands beside.
          if (L === 'p') {
            const open = nb < 0 || nL === 'p';
            want.push((p) => passage(p.faces[d]) === open);
          }
          if (L === 'R' && nL === 'R' && b >= 0 && nb === b && m.oneFloor?.(b)) want.push((p) => p.faces[d].k === 'P');
          if (b >= 0 && nb >= 0 && nb !== b && builtRole(L)) {
            want.push((p) => !passage(p.faces[d]));
            counts.partyWalls++;
          }
          if (!plan && b >= 0 && z === 0 && L === 'H' && nL === 'S' && m.shops?.(b)) {
            soft.push((p) => p.faces[d].k === 'D');
            counts.shopDoors++;
          }
          if (!plan && b >= 0 && L === 'B' && nL === 'Z' && m.letter(nx, ny, z - 1) === 'u') {
            soft.push((p) => p.faces[d].k === 'D');
            counts.stairDoors++;
          }
        }
        if (!plan && b >= 0 && m.allows) {
          const allows = m.allows;
          soft.push((p) => allows(b, p));
        }
        want.push((p) => {
          const [sx, sy, sz] = p.brick.size;
          if (sx === 1 && sy === 1 && sz === 1) return true;
          const [TX, TY] = p.t % 2 ? [sy, sx] : [sx, sy];
          const [cx, cy, cz] = p.cell;
          if (!(x - cx >= 0 && y - cy >= 0 && z - cz >= 0 && x - cx + TX <= X && y - cy + TY <= Y && z - cz + sz <= Z)) return false;
          // A brick of more bays stays in one building (T615): its inner faces are passages, and across a party wall they would open
          // one building onto another (the masks see only a bay's outer faces).
          if (b >= 0) for (let j = 0; j < TY; j++) for (let i = 0; i < TX; i++) if (m.building(x - cx + i, y - cy + j) !== b) return false;
          return true;
        });
        const base = byRole.get(L)!;
        if (L === 'G') {
          const street = [0, 1, 2, 3].map((d) => m.letter(x + DX[d], y + DY[d], 0) === 'S');
          const exact = (p: Pattern) => [0, 1, 2, 3].every((d) => fences[p.index][d] === street[d]);
          const within = (p: Pattern) => [0, 1, 2, 3].every((d) => !fences[p.index][d] || street[d]);
          want.push(P.some((p) => base[p.index] && exact(p)) ? exact : within);
          if (street.some(Boolean)) counts.fences++;
        }
        let mask = base;
        const said = plan?.decided(x + y * X + z * X * Y, x, y, z);
        if (said) {
          mask = Uint8Array.from(P, (p) => (said[p.index] && base[p.index] && want.every((w) => w(p)) ? 1 : 0));
          if (!mask.some((v) => v)) throw new Error(`nessun tassello per "${L}" in ${x},${y},${z} come lo vuole la planimetria`);
        } else if (plan?.banned) {
          const banned = plan.banned;
          want.push((p) => !banned(p, L));
        }
        if (!said && (want.length || soft.length)) {
          mask = Uint8Array.from(P, (p) => (base[p.index] && want.every((w) => w(p)) && soft.every((w) => w(p)) ? 1 : 0));
          if (!mask.some((v) => v)) mask = Uint8Array.from(P, (p) => (base[p.index] && want.every((w) => w(p)) ? 1 : 0));
          if (!mask.some((v) => v)) mask = base;
        }
        let key = '';
        for (let i = 0; i < mask.length; i++) if (mask[i]) key += `${i},`;
        let k = keyOf.get(key);
        if (k === undefined) {
          k = distinct.length;
          keyOf.set(key, k);
          distinct.push(mask);
        }
        const i = x + y * X + z * X * Y;
        index[i] = k;
        at[i] = distinct[k];
      }
  return { at, index, distinct, counts };
}

// ---------------------------------------------------------------- the rooms and their functions

/** What a building is for (its typology says it, M3): a dwelling, a shop with the dwelling above, a public building. */
export const BUILDING_USES = ['dwelling', 'shop', 'tavern', 'saloon', 'bar', 'restaurant', 'inn'] as const;
export type BuildingUse = (typeof BUILDING_USES)[number];

/**
 * The function of a room (the author's list of 29/11, and the shop of neapolis's ground storeys); and, since the furnishing reads the plan
 * (T727, C5), what the plan of a complex says besides: the common hall and the gallery (`hall`), where a vehicle or a mount stands
 * (`garage`), the fitting rooms of a clothes shop (`fitting`), the vending machines (`vending`); and what a house of many has (T837): the room one
 * prays in (`worship`), the one arms are kept in (`armoury`), the one many sleep in (`dormitory`), the hall
 * of whoever rules there (`great-hall`).
 */
export const ROOM_USES = ['entrance', 'living', 'bedroom', 'kitchen', 'bathroom', 'storeroom', 'shop', 'tavern', 'saloon', 'bar', 'dining-hall', 'hotel-room', 'hall', 'garage', 'fitting', 'vending', 'worship', 'armoury', 'dormitory', 'great-hall'] as const;
export type RoomUse = (typeof ROOM_USES)[number];

/** The functions of a building's rooms a typology says (T593, `TypologySpec.rooms`): on the ground and above, the largest room first. */
export interface RoomPlan {
  ground?: readonly RoomUse[];
  upper?: readonly RoomUse[];
}

/** The public hall of a public building: what its largest room on the ground is. */
const HALL: Partial<Record<BuildingUse, RoomUse>> = { tavern: 'tavern', saloon: 'saloon', bar: 'bar', restaurant: 'dining-hall', inn: 'tavern', shop: 'shop' };

/** A room of a woven grid: bays of rooms whose open sides meet inside one building (never through a door), as the wave made them. */
export interface FabricRoom {
  building: number;
  /** The storey of its lowest bay (a mezzanine's room spans two). */
  storey: number;
  /** Its bays (x + y·X + z·X·Y), in order. */
  bays: number[];
  /** Tiles of floor (a bay is 2 × 2 tiles; the void over a mezzanine's room does not count). */
  tiles: number;
  /** It has the door from the outside: the entrance's portone, or a door onto a street, a yard, a portico, a garden. */
  entrance: boolean;
  use?: RoomUse;
}

const OUTSIDE = new Set(['street', 'yard', 'portico', 'bridge', 'xstair', 'roof']);

/**
 * The rooms of a woven grid (bays of the family `room`, the mezzanine's too): those whose open sides inside meet, or that are one brick, in
 * the same building; a door divides two rooms, as a corridor does (corridors, stairs and cores are not rooms). `building` says the building
 * of a column, -1 none (then all the grid is one building).
 */
export function fabricRooms(w: Fabric, building: (x: number, y: number) => number = () => 0): FabricRoom[] {
  const { X, Y, Z, at, set } = w;
  const roomOf = new Int32Array(X * Y * Z).fill(-1);
  const isRoom = (p: Pattern) => p.brick.family === 'room';
  const out: FabricRoom[] = [];
  for (let s = 0; s < X * Y * Z; s++) {
    if (roomOf[s] >= 0 || !isRoom(set.patterns[at[s]])) continue;
    const sx = s % X, sy = Math.floor(s / X) % Y;
    const b = building(sx, sy);
    const room: FabricRoom = { building: b, storey: Math.floor(s / (X * Y)), bays: [], tiles: 0, entrance: false };
    const id = out.length;
    roomOf[s] = id;
    const stack = [s];
    while (stack.length) {
      const i = stack.pop()!;
      room.bays.push(i);
      const x = i % X, y = Math.floor(i / X) % Y, z = Math.floor(i / (X * Y));
      const p = set.patterns[at[i]];
      room.storey = Math.min(room.storey, z);
      if (!(p.brick.void ?? []).includes(p.orig)) room.tiles += 4;
      if (p.brick.tags.includes('entrance')) room.entrance = true;
      for (let d = 0; d < 6; d++) {
        const nx = x + DX[d], ny = y + DY[d], nz = z + (d === 4 ? 1 : d === 5 ? -1 : 0);
        if (nx < 0 || ny < 0 || nz < 0 || nx >= X || ny >= Y || nz >= Z) continue;
        const j = nx + ny * X + nz * X * Y;
        const q = set.patterns[at[j]];
        const a = p.faces[d], o = q.faces[d < 4 ? (d + 2) % 4 : d === 4 ? 5 : 4];
        if (d < 4 && a.k === 'D' && OUTSIDE.has(q.brick.family) && goes(p, q, d)) room.entrance = true;
        if (d < 4 && a.k === 'P' && a.io === 'o' && OUTSIDE.has(q.brick.family)) room.entrance = true;
        if (roomOf[j] >= 0 || !isRoom(q) || building(nx, ny) !== b) continue;
        // One brick (its seams), or open sides inside that meet: the same room. A door is between two rooms.
        const sameBrick = a.k === 'L' && o.k === 'L' && a.label === o.label;
        const open = d < 4 && a.k === 'P' && o.k === 'P' && a.io === 'i' && o.io === 'i';
        if (!sameBrick && !open) continue;
        roomOf[j] = id;
        stack.push(j);
      }
    }
    room.bays.sort((a, b2) => a - b2);
    out.push(room);
  }
  return out;
}

/**
 * The function of every room of one building, by what it is for (deterministic: by storey, size and the door from outside). A dwelling: on
 * the ground the entrance (when there are three rooms or more), the living room, the kitchen, the bathroom, the storeroom; above, bedrooms
 * and a bathroom (the smallest of a storey of three rooms or more). A shop: the shop on the ground, storerooms behind it, the dwelling above.
 * A public building: its hall on the ground (the tavern, the saloon, the bar, the dining hall), the kitchen, the storerooms; above, an inn's
 * hotel rooms, the others the keeper's dwelling. A typology that says its rooms (`plan`, T593) has them on the storeys it says.
 */
export function assignRoomUses(rooms: FabricRoom[], use: BuildingUse, plan?: RoomPlan): void {
  const storeys = [...new Set(rooms.map((r) => r.storey))].sort((a, b) => a - b);
  const bySize = (rs: FabricRoom[]) => [...rs].sort((a, b) => b.tiles - a.tiles || a.bays[0] - b.bays[0]);

  const single = storeys.length === 1;
  storeys.forEach((s, n) => {
    const rs = bySize(rooms.filter((r) => r.storey === s));
    const hall = HALL[use];
    if (n === 0 && hall) {
      rs.forEach((r, k) => (r.use = k === 0 ? hall : k === 1 && use !== 'shop' ? 'kitchen' : 'storeroom'));
      return;
    }
    // The first storey a dwelling lives on: the ground of a house, the one over a shop or a public building's hall.
    const living = (n === 0 && !hall) || (n === 1 && !!hall && use !== 'inn');
    if (living) {
      const order: RoomUse[] = single ? ['living', 'bedroom', 'kitchen', 'bathroom'] : ['living', 'kitchen', 'bathroom'];
      const entrance = rs.length >= 3 ? rs.find((r) => r.entrance) : undefined;
      if (entrance) entrance.use = 'entrance';
      let k = 0;
      for (const r of rs) if (!r.use) r.use = order[k++] ?? 'storeroom';
      return;
    }
    if (use === 'inn') {
      rs.forEach((r, k) => (r.use = rs.length >= 4 && k === rs.length - 1 ? 'bathroom' : 'hotel-room'));
      return;
    }
    rs.forEach((r, k) => (r.use = rs.length >= 3 && k === rs.length - 1 ? 'bathroom' : 'bedroom'));
  });
  // The typology's own (T593): its list for the storey, the largest room first, the rest the list's last; a storey it does not say keeps ours.
  if (plan)
    storeys.forEach((s, n) => {
      const list = n === 0 ? plan.ground : plan.upper;
      if (list?.length) bySize(rooms.filter((r) => r.storey === s)).forEach((r, k) => (r.use = list[Math.min(k, list.length - 1)]));
    });
}

// ---------------------------------------------------------------- the record of a complex

/** A prop of a bay: its kind and its box in voxels of the complex (inclusive). */
export interface PropRecord {
  kind: string;
  box: [number, number, number, number, number, number];
  /** The model of the library it wears (T595, complexprops.ts), if one took the place of the set's prop. */
  model?: string;
  /** Nothing stands in its place (T645): the set's voxels of the prop are not drawn, the place stays tagged. */
  none?: true;
}

/** A bay as the record says it: where, which brick and bay of it, what it is, what it carries, its building and its room. */
export interface BayRecord {
  at: [number, number, number];
  brick: string;
  cell: string;
  t: number;
  tags: string[];
  props?: PropRecord[];
  building?: number;
  room?: number;
}

export interface FabricRecord {
  bays: BayRecord[];
  /** Its rooms: `unit` the unit of the plan a room is of (T724, a place in `ComplexInfo.plan.units`), where the complex was woven on one. */
  rooms: Array<{ building: number; storey: number; tiles: number; use?: RoomUse; bays: Array<[number, number, number]>; unit?: number }>;
}

/**
 * The record of a woven grid: every bay but the air, with its brick's tags, its props found in its voxels (by their letters, the box placed
 * in the complex), its building and its room; and the rooms with their function, where `useOf` says what each building is for.
 */
export function fabricRecord(w: Fabric, building: (x: number, y: number) => number = () => 0, useOf?: (building: number) => BuildingUse, planOf?: (building: number) => RoomPlan | undefined): FabricRecord {
  const { X, Y, at, set } = w;
  const rooms = fabricRooms(w, building);
  if (useOf) for (const b of new Set(rooms.map((r) => r.building))) assignRoomUses(rooms.filter((r) => r.building === b), useOf(b), planOf?.(b));
  const roomAt = new Map<number, number>();
  rooms.forEach((r, k) => r.bays.forEach((i) => roomAt.set(i, k)));
  const pos = (i: number): [number, number, number] => [i % X, Math.floor(i / X) % Y, Math.floor(i / (X * Y))];
  const bays: BayRecord[] = [];
  for (let i = 0; i < at.length; i++) {
    const p = set.patterns[at[i]];
    if (p.brick.family === 'air') continue;
    const [x, y, z] = pos(i);
    const props = (p.brick.props ?? []).flatMap((pr) => {
      const b = propBox(set.spec, p.voxels, pr.letters);
      if (!b) return [];
      const [ox, oy, oz] = [x * BAY, y * BAY, z * STOREY];
      return [{ kind: pr.kind, box: [b[0] + ox, b[1] + oy, b[2] + oz, b[3] + ox, b[4] + oy, b[5] + oz] as PropRecord['box'] }];
    });
    const b = building(x, y);
    bays.push({ at: [x, y, z], brick: p.brick.name, cell: p.orig, t: p.t, tags: [...p.brick.tags], ...(props.length ? { props } : {}), ...(b >= 0 ? { building: b } : {}), ...(roomAt.has(i) ? { room: roomAt.get(i)! } : {}) });
  }
  return { bays, rooms: rooms.map((r) => ({ building: r.building, storey: r.storey, tiles: r.tiles, ...(r.use ? { use: r.use } : {}), bays: r.bays.map(pos) })) };
}

/** The rooms of a record as the Sculptor and the Scenografo read them (one line each: building, storey, function, size, bays). */
export function describeRooms(r: FabricRecord): string[] {
  return r.rooms.map((m) => `- building ${m.building}, storey ${m.storey}: ${m.use ?? 'room'}, ${m.tiles} tiles², bays ${m.bays.map((b) => b.join(',')).join(' ')}`);
}
