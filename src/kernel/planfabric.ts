// The set dresses the plan (T724, C2 of the chain of docs/design/catena-delle-scale.md § 8.2; the study of T680,
// docs/design/planimetria-complessi.md § 5; the author's D1 A of 6/12: the plan decides all the inside of a building, the wave only dresses
// it). The plan of a complex (complexplan.ts) says of every bay of a room and of every landing of a stair core its four sides: open inside a
// room, a wall, a door (in the middle of the side, or at the end where the landing of the core lies). Here what the set gives to dress them:
//
//   - **the rooms by their walls**, composed by the kernel (the study's way B): a set says a room by three of its own bricks of one bay,
//     found by their faces, never by their names: the floor (four open sides), a blind wall (one wall, three open sides) and a wall with
//     a door (one door, three open sides). The kernel reads the wall and the door as strips of voxels and composes the bay the plan asks:
//     the floor and on every side nothing, the wall, or the door, moved to an end of the side where the landing of a core lies beyond it.
//     So a set never writes the dozens of rooms a plan may ask, and who writes a new set (the Council) writes three;
//   - **the stair core with the doors the plan says**: a segment of the set's core has one door, before its landing. The kernel composes
//     its variants: that door walled up (the unit before it is entered from elsewhere), a door on either flank of the landing (what stands
//     beside a stair is reached from its landing: before, those bays stayed sealed);
//   - **the set of a complex** (`dressPlan`): the set's own patterns of what the wave still decides (streets, yards, gardens, porticoes,
//     roofs and terraces, bridges, outdoor stairs, the turret), the rooms and the cores the plan of this complex asks, and nothing else: no
//     corridor (its bays were cells walled about: a corridor is a room one bay wide), no room nor stair the wave would place by itself;
//   - **the masks** from the plan: the hard ones of the wave (`cellMasks`: the letter, the party wall, a brick of more bays inside the grid
//     and one building, a garden's fence) and on every bay the plan decides the one pattern whose sides are the plan's.
//
// Everything is a function of the set and of the plan: the same patterns in the same order on every machine (the wave draws among them by
// their place). A set this file cannot read (no room of one bay with a wall, with a door; a core of another shape) dresses no plan: its
// complexes are woven as before (`planKit` undefined), plainer and never broken.

import { BAY, FACE_STEP, STOREY, BrickVoxels, bottomFace, faceKey, patternsOf, rolesOf, setOfPatterns, sideFace, type Brick, type BrickSet, type Face, type Pattern } from './bricks';
import { cellMasks, type Masks, type MassingView } from './brickfabric';
import type { ComplexPlan, PlanSide } from './complexplan';

const C = BAY, H = STOREY;

// ---------------------------------------------------------------- the sides of a bay as a key

/** A side as a letter: `P` open inside a room, `W` a wall, `D` a door in the middle, `l` a door at the low end of the side, `h` at the high end. */
export const sideLetter = (s: PlanSide): string => (s.kind === 'open' ? 'P' : s.kind === 'wall' ? 'W' : s.off === 'lo' ? 'l' : s.off === 'hi' ? 'h' : 'D');
/** The four sides of a bay (+x, +y, -x, -y) as a key. */
export const sidesKey = (s: readonly PlanSide[]): string => s.map(sideLetter).join('');

/** Where a door lies along its side, by the middle of its run: at the low end, in the middle, at the high end. */
export const doorPlace = (f: { u0: number; u1: number }): 'lo' | 'mid' | 'hi' => {
  const mid = (f.u0 + f.u1) / 2;
  return mid < C * 0.38 ? 'lo' : mid > C * 0.62 ? 'hi' : 'mid';
};

/** Whether a face is what a key's letter says of a side. */
export function faceIs(f: Face, letter: string): boolean {
  if (letter === 'P') return f.k === 'P' && f.io === 'i';
  if (letter === 'W') return f.k === 'W';
  if (f.k !== 'D') return false;
  return doorPlace(f) === (letter === 'l' ? 'lo' : letter === 'h' ? 'hi' : 'mid');
}

// ---------------------------------------------------------------- the kit: what a set gives to dress a plan

/** A point of a bay from its place along a side (`u`, as the faces count it) and its depth from that side's outer face (`v`). */
const at = (side: number, u: number, v: number): [number, number] => (side === 0 ? [C - 1 - v, u] : side === 2 ? [v, u] : side === 1 ? [u, C - 1 - v] : [u, v]);

/** A strip of a side: the voxels of its outer layers, by place along the side, depth and height. */
interface Strip {
  depth: number;
  cells: Uint8Array;
}
const stripAt = (s: Strip, u: number, v: number, z: number) => s.cells[u + v * C + z * C * s.depth];

function stripOf(b: BrickVoxels, side: number, depth: number): Strip {
  const cells = new Uint8Array(C * depth * H);
  for (let z = 0; z < H; z++)
    for (let v = 0; v < depth; v++)
      for (let u = 0; u < C; u++) {
        const [x, y] = at(side, u, v);
        cells[u + v * C + z * C * depth] = b.get(x, y, z);
      }
  return { depth, cells };
}

/**
 * A segment of a stair core the kernel varies: its brick (1 × 2 bays, the landing at its front, the flights behind; or one bay, T837, the stair
 * winding behind the landing in the same bay), the letter of its landing.
 */
export interface KitCore {
  brick: Brick;
  /** The massing's letter of its landing (`q` the ground, `k` a storey, `j` the top under a roof; `i` `I` a winding stair's, T837). */
  letter: string;
  /** The columns of the door before its landing, frame included, along its front side. */
  cols: [number, number];
  /** Whether it goes on down (the shaft open below): what the joint of an underground lays on the ground's segment. */
  down: boolean;
}

/** What a set gives to dress a plan (`planKit`): read once a set. */
export interface PlanKit {
  base: BrickSet;
  /** The floor of a room: the set's bay of a room with four open sides. */
  floor: Brick;
  /** The thickness of a wall, in voxels. */
  depth: number;
  /** A blind wall and a wall with a door, as strips; the columns of the door, frame included. */
  wall: Strip;
  door: Strip;
  cols: [number, number];
  cores: KitCore[];
  /** The set's own patterns the wave still decides among (their place in `base.patterns`). */
  kept: number[];
  /** What it composed, kept: the rooms by their key, the patterns of the cores' variants by their brick. */
  rooms: Map<string, Pattern>;
  variants: Map<string, { brick: Brick; patterns: Pattern[] }>;
}

/** The families a plan decides or leaves out: no pattern of them is the wave's own on a planned complex. */
const PLANNED_FAMILIES = new Set(['room', 'corridor', 'stair']);
const LANDINGS = 'qkj';
/** The landings of a stair that winds in one bay (T837). */
const WINDING = 'iI';
/** The letters of the walls and the towers (T837): a brick that stands only on them is among a complex's patterns only where its massing has them. */
const WALL_LETTERS = new Set([...'iIWpo']);
/** The front of a core as written (its landing at `0,0,0`, its flights at `0,1,0`): -y; its flanks -x and +x. */
const FRONT = 3;
const FLANKS = [2, 0] as const;

const kits = new WeakMap<BrickSet, PlanKit | null>();

/**
 * What a set gives to dress a plan, or undefined where it cannot (its complexes are then woven as before): its floor of a room, its blind
 * wall and its wall with a door (bricks of the family `room` of one bay, by their faces), its stair cores of 1 × 2 bays with the door
 * before the landing. Read once a set.
 */
export function planKit(base: BrickSet): PlanKit | undefined {
  const known = kits.get(base);
  if (known !== undefined) return known ?? undefined;
  const made = readKit(base);
  kits.set(base, made ?? null);
  return made;
}

function readKit(base: BrickSet): PlanKit | undefined {
  const single = base.bricks.filter((b) => b.family === 'room' && b.size.every((n) => n === 1) && b.indoor);
  const faces = (b: Brick) => [0, 1, 2, 3].map((d) => sideFace(b.voxels, d, true));
  const open = (f: Face) => f.k === 'P' && f.io === 'i';
  const byWeight = (a: Brick, b: Brick) => b.weight - a.weight;
  // The floor: four open sides and nothing standing on it (the fewest voxels: a room with a pillar is not the floor).
  const count = (b: Brick) => b.voxels.cells.reduce((n, v) => n + (v ? 1 : 0), 0);
  const floor = single.filter((b) => faces(b).every(open)).sort((a, b) => count(a) - count(b) || byWeight(a, b))[0];
  const oneOf = (k: 'W' | 'D') => single.filter((b) => !b.tags.includes('entrance') && faces(b).filter((f) => f.k === k).length === 1 && faces(b).filter(open).length === 3).sort(byWeight)[0];
  const wallBrick = oneOf('W'), doorBrick = oneOf('D');
  if (!floor || !wallBrick || !doorBrick) return undefined;
  const wallSide = faces(wallBrick).findIndex((f) => f.k === 'W'), doorSide = faces(doorBrick).findIndex((f) => f.k === 'D');
  // The thickness of a wall: the layers of the blind wall's side that are not the floor's.
  let depth = 0;
  for (let v = 0; v < 8; v++) {
    let differs = false;
    for (let z = 0; z < H && !differs; z++)
      for (let u = 0; u < C && !differs; u++) {
        const [x, y] = at(wallSide, u, v);
        differs = wallBrick.voxels.get(x, y, z) !== floor.voxels.get(x, y, z);
      }
    if (!differs) break;
    depth = v + 1;
  }
  if (depth < 1 || depth > 6) return undefined;
  const wall = stripOf(wallBrick.voxels, wallSide, depth), door = stripOf(doorBrick.voxels, doorSide, depth);
  // The columns of the door: where its strip is not the blind wall's.
  let c0 = C, c1 = -1;
  for (let u = 0; u < C; u++)
    for (let z = 0; z < H; z++) for (let v = 0; v < depth; v++) if (stripAt(wall, u, v, z) !== stripAt(door, u, v, z)) (c0 = Math.min(c0, u)), (c1 = Math.max(c1, u));
  // A door that, moved to an end of its side, still leaves the wall of the next side standing.
  if (c1 < 0 || c0 < 1 || c1 > C - 2 || c1 - c0 + 1 > C - 2 * depth + 2) return undefined;
  const cores: KitCore[] = [];
  for (const b of base.bricks) {
    const letter = [...LANDINGS].find((l) => (b.roles['0,0,0'] ?? '').includes(l));
    if (!letter) continue;
    // The shape the kernel knows: 1 × 2 bays of one storey, the landing before the flights, its door on the front.
    if (b.size[0] !== 1 || b.size[1] !== 2 || b.size[2] !== 1) return undefined;
    const front = sideFace(cut(b.voxels, 0), FRONT, true);
    if (front.k !== 'D') return undefined;
    cores.push({ brick: b, letter, cols: [front.u0 - 1, front.u1 + 1], down: !!b.shaft?.bottom });
  }
  // The winding stairs of one bay (T837): the same door before the same landing; a set without them dresses its plans as before.
  for (const b of base.bricks) {
    const letter = [...WINDING].find((l) => Object.values(b.roles).some((r) => r.includes(l)));
    if (!letter || b.size.some((n) => n !== 1)) continue;
    const front = sideFace(b.voxels, FRONT, true);
    if (front.k === 'D') cores.push({ brick: b, letter, cols: [front.u0 - 1, front.u1 + 1], down: !!b.shaft?.bottom });
  }
  const kept: number[] = [];
  for (const p of base.patterns) if (!PLANNED_FAMILIES.has(p.brick.family) && !cores.some((c) => c.brick === p.brick)) kept.push(p.index);
  return { base, floor, depth, wall, door, cols: [c0, c1], cores, kept, rooms: new Map(), variants: new Map() };
}

/** A bay of a brick of 1 × n bays along y, as a block of its own. */
function cut(b: BrickVoxels, cy: number): BrickVoxels {
  const out = new BrickVoxels(C, C, H);
  for (let z = 0; z < H; z++) for (let y = 0; y < C; y++) out.cells.set(b.cells.subarray((cy * C + y) * b.X + z * b.X * b.Y, (cy * C + y) * b.X + z * b.X * b.Y + C), y * C + z * C * C);
  return out;
}

// ---------------------------------------------------------------- the rooms by their walls

/** Where the columns of a door go, moved to an end of its side: the frame against the wall of the next side. */
const shiftOf = (kit: Pick<PlanKit, 'cols' | 'depth'>, letter: string): number => (letter === 'l' ? kit.depth - 1 - kit.cols[0] : letter === 'h' ? C - kit.depth - kit.cols[1] : 0);

/**
 * The voxels of a bay of a room by its four sides (`sidesKey`): the set's floor, on every side that is not open the set's blind wall, and
 * where the side has a door the columns of the set's door, in the middle or moved to an end. The doors after every wall, so the wall of the
 * next side never closes one at its end.
 */
export function roomVoxels(kit: PlanKit, key: string): BrickVoxels {
  const v = new BrickVoxels(C, C, H, new Uint8Array(kit.floor.voxels.cells));
  const put = (side: number, u: number, d: number, z: number, code: number) => {
    const [x, y] = at(side, u, d);
    v.cells[x + y * C + z * C * C] = code;
  };
  [...key].forEach((ch, side) => {
    if (ch === 'P') return;
    for (let z = 0; z < H; z++) for (let d = 0; d < kit.depth; d++) for (let u = 0; u < C; u++) put(side, u, d, z, stripAt(kit.wall, u, d, z));
  });
  [...key].forEach((ch, side) => {
    if (ch === 'P' || ch === 'W') return;
    const s = shiftOf(kit, ch);
    for (let u = kit.cols[0]; u <= kit.cols[1]; u++) for (let z = 0; z < H; z++) for (let d = 0; d < kit.depth; d++) put(side, u + s, d, z, stripAt(kit.door, u, d, z));
  });
  return v;
}

/** The pattern of a bay of a room by its four sides: composed once a set, its faces read from its voxels as every brick's. */
export function roomPattern(kit: PlanKit, key: string): Pattern {
  let p = kit.rooms.get(key);
  if (p) return p;
  const voxels = roomVoxels(kit, key);
  const doors = [...key].some((ch) => ch !== 'P' && ch !== 'W');
  const brick: Brick = { name: `stanza~${key}`, family: 'room', size: [1, 1, 1], weight: 1, indoor: true, covered: true, roles: { '*': 'HB' }, tags: doors ? ['room', 'door'] : ['room'], program: kit.floor.program, voxels };
  const faces: Face[] = [0, 1, 2, 3].map((d) => sideFace(voxels, d, true));
  faces.push({ k: 'needs' }, bottomFace(voxels));
  p = { index: -1, brick, t: 0, cell: [0, 0, 0], orig: '0,0,0', faces, weight: 1, voxels };
  kit.rooms.set(key, p);
  return p;
}

// ---------------------------------------------------------------- the stair core with the doors the plan says

/** The doors of the landing of a core: before it (`D`) or walled up (`W`), and on its two flanks (-x and +x as the brick is written). */
export type CoreDoors = string;
export const CORE_DOORS: readonly CoreDoors[] = ['DWW', 'DDW', 'DWD', 'DDD', 'WWW', 'WDW', 'WWD', 'WDD'];
/** The set's own segment: the door before the landing, no door on its flanks. */
const OWN_DOORS = 'DWW';

/**
 * A segment of a stair core with other doors than its own: the door before its landing walled up with the wall beside it, the door carried
 * to a flank of the landing (at the end of the side where the landing lies, as wide and as tall as the segment's own, its frame with it),
 * the floor of the landing under it. The same brick otherwise (its flights, its shaft, its seams): a segment stacks on any other.
 */
export function coreVariant(kit: PlanKit, core: KitCore, doors: CoreDoors): Brick {
  if (doors === OWN_DOORS) return core.brick;
  const b = core.brick.voxels;
  const v = new BrickVoxels(b.X, b.Y, b.Z, new Uint8Array(b.cells));
  const get = (x: number, y: number, z: number) => b.cells[x + y * b.X + z * b.X * b.Y];
  const set = (x: number, y: number, z: number, code: number) => (v.cells[x + y * v.X + z * v.X * v.Y] = code);
  const [c0, c1] = core.cols;
  const depth = kit.depth;
  // The landing: its floor just inside the door, as deep as it goes on level (the flights start where it ends).
  const mid = Math.floor((c0 + c1) / 2);
  const floorZ = (x: number, y: number) => {
    let z = 0;
    while (z < H && get(x, y, z)) z++;
    return z;
  };
  const level = floorZ(mid, depth);
  for (const [k, side] of FLANKS.entries()) {
    if (doors[1 + k] !== 'D') continue;
    // The door of the front, column by column, on the flank: its frame against the front wall.
    const s = depth - 1 - c0;
    for (let u = c0; u <= c1; u++)
      for (let z = 0; z < H; z++)
        for (let d = 0; d < depth; d++) {
          const [fx, fy] = at(FRONT, u, d);
          const [x, y] = at(side, u + s, d);
          set(x, y, z, get(fx, fy, z));
        }
  }
  if (doors[1] === 'D' || doors[2] === 'D') {
    // The landing as deep as the door is wide, from a flank to the other (a body as wide as the door crosses it): under the rows of the
    // door its floor where the flights leave none (the foot of the well), and nothing standing in it (the end of the spine between the
    // flights, taller than a step). The flights start at the landing's level, so no tread goes.
    const s = depth - 1 - c0;
    const last = c1 - 1 + s;
    for (let y = c0 + 1 + s; y <= last; y++)
      for (let x = depth; x < C - depth; x++) {
        const fz = floorZ(x, y);
        if (fz < level) {
          for (let z = 0; z < level; z++) set(x, y, z, get(x, depth, z) || get(mid, depth, z));
          // What stood over the well's edge there (the railing at the top of a stair) stands past the door, where the well now begins.
          for (let z = level; z < H; z++) {
            const c = get(x, y, z);
            if (!c) continue;
            set(x, y, z, 0);
            if (last + 1 < b.Y && !get(x, last + 1, z) && floorZ(x, last + 1) < level) set(x, last + 1, z, c);
          }
        } else if (fz > level + FACE_STEP) for (let z = level; z < H; z++) set(x, y, z, 0);
      }
  }
  if (doors[0] === 'W') {
    // The door walled up: the columns of the wall beside its frame.
    for (let u = c0; u <= c1; u++)
      for (let z = 0; z < H; z++)
        for (let d = 0; d < depth; d++) {
          const [x, y] = at(FRONT, u, d);
          const [wx, wy] = at(FRONT, c0 - 1, d);
          set(x, y, z, get(wx, wy, z));
        }
  }
  return { ...core.brick, name: `${core.brick.name}~${doors}`, voxels: v };
}

/** The patterns of a variant of a core (its bays in their symmetries), composed once a set. */
function corePatterns(kit: PlanKit, core: KitCore, doors: CoreDoors): { brick: Brick; patterns: Pattern[] } {
  const name = `${core.brick.name}~${doors}`;
  let got = kit.variants.get(name);
  if (!got) {
    const brick = coreVariant(kit, core, doors);
    got = { brick, patterns: patternsOf(kit.base.spec, [brick]) };
    kit.variants.set(name, got);
  }
  return got;
}

/** The side a winding stair's landing looks to (T837) in a symmetry of its brick: its front as written, mirrored on x, then turned. */
const frontAt = (t: number): number => (FRONT + (t % 4)) % 4;

/** The doors of a landing as the plan says them, in the frame of a pattern of a core's landing: before it, on its flanks. */
function doorsOf(sides: readonly PlanSide[], flights: number): { front: boolean; flanks: [boolean, boolean] } {
  const door = (d: number) => sides[d].kind === 'door';
  return { front: door((flights + 2) % 4), flanks: [door((flights + 1) % 4), door((flights + 3) % 4)] };
}

// ---------------------------------------------------------------- the set and the masks of a complex

/** A complex's plan dressed: the set its wave runs on, the masks of every bay, and what was composed for it. */
export interface Dressed {
  set: BrickSet;
  masks: Masks;
  /** The rooms by their walls it asks (distinct keys), the variants of the cores. */
  rooms: number;
  cores: number;
  /** Bays of rooms the plan left undecided (walled about: nobody lives there), if any. */
  sealed: number;
}

/**
 * The set and the masks of a complex from its plan (the header): the patterns of the set's own the wave still decides among, a pattern for
 * every room by its walls the plan asks, the variants of the cores its landings ask (in both hands: a stair is one from its foot to its
 * top, whatever doors each storey has), and with them, for a core of the ground, the segment that goes on down with the same doors (what
 * the joint of an underground lays in its place). Throws where the plan asks what the set cannot give (the seed is the next one).
 */
export function dressPlan(kit: PlanKit, m: MassingView, plan: ComplexPlan): Dressed {
  const { X, Y, Z } = m;
  const plane = X * Y;
  const roomKeys = new Map<number, string>();
  const landings = new Map<number, { letter: string; sides: PlanSide[]; flights: number; winding?: true }>();
  const letters = new Set<string>();
  const wanted = new Set<string>();
  let sealed = 0;
  const coreOf = (letter: string) => kit.cores.find((c) => c.letter === letter);
  const want = (letter: string, front: boolean, a: boolean, b: boolean) => {
    const f = front ? 'D' : 'W';
    wanted.add(`${letter}|${f}${a ? 'D' : 'W'}${b ? 'D' : 'W'}`);
    wanted.add(`${letter}|${f}${b ? 'D' : 'W'}${a ? 'D' : 'W'}`);
  };
  for (let i = 0; i < plane * Z; i++) {
    const x = i % X, y = Math.floor(i / X) % Y, z = Math.floor(i / plane);
    const L = m.letter(x, y, z);
    letters.add(L);
    const sides = plan.sides(i);
    // A winding stair (T837): the side it looks to is the plan's, behind it the stair in the same bay.
    if (WINDING.includes(L)) {
      const front = plan.fronts?.get(i % plane);
      if (!sides || front === undefined) throw new Error(`la scala a chiocciola in ${x},${y},${z} non ha un verso`);
      const flights = (front + 2) % 4;
      const doors = doorsOf(sides, flights);
      want(L, doors.front, doors.flanks[0], doors.flanks[1]);
      landings.set(i, { letter: L, sides, flights, winding: true });
      continue;
    }
    if (L === 'H' || L === 'B') {
      // A bay of a room no unit holds is walled about: the plan could lay nothing there.
      if (!sides || plan.unitOf[i] < 0) sealed++;
      roomKeys.set(i, sides && plan.unitOf[i] >= 0 ? sidesKey(sides) : 'WWWW');
      continue;
    }
    if (!LANDINGS.includes(L)) continue;
    // Every core of the massing has its own segment; a landing of the plan the one with its doors.
    want(L, true, false, false);
    if (!sides || plan.unitOf[i] >= 0) continue;
    const flights = sides.findIndex((s) => s.kind === 'open');
    if (flights < 0) continue;
    const doors = doorsOf(sides, flights);
    want(L, doors.front, doors.flanks[0], doors.flanks[1]);
    // Under the ground the segment that goes on down, with the doors of the ground's.
    if (L === 'q') for (const c of kit.cores) if (c.down && c.letter !== 'q') want(c.letter, doors.front, doors.flanks[0], doors.flanks[1]);
    landings.set(i, { letter: L, sides, flights });
  }
  const patterns: Pattern[] = [];
  const bricks: Brick[] = [];
  const seen = new Set<Brick>();
  const add = (p: Pattern): Pattern => {
    const q = { ...p, index: patterns.length };
    patterns.push(q);
    if (!seen.has(p.brick)) (seen.add(p.brick), bricks.push(p.brick));
    return q;
  };
  // The bricks of the walls and the towers (T837) only where the massing has their letters: the patterns of any other complex are those of before.
  const late = new Map<Brick, boolean>();
  const absent = (b: Brick): boolean => {
    let v = late.get(b);
    if (v === undefined) {
      const on = [...new Set(Object.values(b.roles).join(''))];
      late.set(b, (v = on.length > 0 && on.every((l) => WALL_LETTERS.has(l) && !letters.has(l))));
    }
    return v;
  };
  for (const k of kit.kept) if (!absent(kit.base.patterns[k].brick)) add(kit.base.patterns[k]);
  const roomAt = new Map<string, number>();
  for (const key of [...new Set(roomKeys.values())].sort()) roomAt.set(key, add(roomPattern(kit, key)).index);
  let cores = 0;
  const coreAt: Pattern[] = [];
  for (const entry of [...wanted].sort()) {
    const [letter, doors] = entry.split('|');
    const core = coreOf(letter);
    if (!core) continue;
    cores++;
    for (const p of corePatterns(kit, core, doors).patterns) coreAt.push(add(p));
  }
  const set = setOfPatterns(kit.base.spec, bricks, patterns, kit.base.variants, [], [], false);
  const P = patterns.length;
  const decided = (i: number, x: number, y: number, z: number): Uint8Array | undefined => {
    const key = roomKeys.get(i);
    if (key !== undefined) {
      const mask = new Uint8Array(P);
      mask[roomAt.get(key)!] = 1;
      return mask;
    }
    const l = landings.get(i);
    if (!l) return undefined;
    const mask = new Uint8Array(P);
    let any = false;
    for (const p of coreAt) {
      if (p.orig !== '0,0,0' || !rolesOf(p).includes(l.letter)) continue;
      if (l.winding ? frontAt(p.t) !== (l.flights + 2) % 4 : p.faces[l.flights].k !== 'L') continue;
      if (![0, 1, 2, 3].every((d) => (d === l.flights && !l.winding) || faceIs(p.faces[d], sideLetter(l.sides[d])))) continue;
      mask[p.index] = 1;
      any = true;
    }
    if (!any) throw new Error(`nessun nucleo per "${l.letter}" in ${x},${y},${z} coi lati ${sidesKey(l.sides)}`);
    return mask;
  };
  // What the wave does not place by itself on a planned complex: an outdoor stair anywhere but where the massing says one (its foot and
  // its head): a stair the plan gave no door to would climb to a blind wall.
  // And in a complex with a court (T837: a building one enters from it) a bay of yard is paved as a yard, never as a lane: the court is one floor.
  const banned = (p: Pattern, letter: string) => (p.brick.family === 'xstair' && !'xuzZ'.includes(letter)) || (!!plan.court && letter === 'Y' && p.brick.family === 'street');
  const masks = cellMasks(set, { X, Y, Z, letter: m.letter, building: m.building, ...(m.oneFloor ? { oneFloor: m.oneFloor } : {}) }, { decided, banned });
  return { set, masks, rooms: roomAt.size, cores, sealed };
}

/**
 * The segment of a core that goes on down with the doors of a pattern of a core's landing (what the joint of an underground lays in its
 * place, complexunder.ts): of the same hand, with the same faces on the landing's three sides. Undefined where the set has none.
 */
export function downTwin(set: BrickSet, p: Pattern): [Pattern, Pattern] | undefined {
  const same = (q: Pattern) => [0, 1, 2, 3].every((d) => (p.faces[d].k === 'L') === (q.faces[d].k === 'L') && (p.faces[d].k === 'L' || faceKey(p.faces[d]) === faceKey(q.faces[d])));
  const seg = set.patterns.find((q) => q.brick.family === 'core' && q.orig === '0,0,0' && q.t === p.t && q.brick.size[1] === 2 && !!q.brick.shaft?.bottom && rolesOf(q).includes('k') && same(q));
  const flights = seg && set.patterns.find((q) => q.brick === seg.brick && q.t === p.t && q.orig === '0,1,0');
  return seg && flights ? [seg, flights] : undefined;
}

// ---------------------------------------------------------------- what a balcony takes of the kit (T728)

/** A point of a bay from its place along a side and its depth from that side's outer face (0 +x, 1 +y, 2 -x, 3 -y). */
export const sidePoint = at;

/**
 * The voxels of the set's door on a side of a bay, in the middle of the side as a room's (T728, the French window of a walkable balcony): the
 * bay-local x, y, z and the set's code, frame included, through the wall's thickness.
 */
export function doorVoxels(kit: PlanKit, side: number): Array<[number, number, number, number]> {
  const out: Array<[number, number, number, number]> = [];
  for (let u = kit.cols[0]; u <= kit.cols[1]; u++)
    for (let z = 0; z < H; z++)
      for (let d = 0; d < kit.depth; d++) {
        const [x, y] = at(side, u, d);
        out.push([x, y, z, stripAt(kit.door, u, d, z)]);
      }
  return out;
}

/** The height of the floor of a room in the set (T728): the solid voxels of the kit's floor at the middle of its bay, from the bottom. */
export function floorHeight(kit: PlanKit): number {
  let f = 0;
  while (f < H && kit.floor.voxels.get(C >> 1, C >> 1, f)) f++;
  return f;
}
