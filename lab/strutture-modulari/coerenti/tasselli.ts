// The structural set of the fifth trial of the modular structures (T568, docs/design/strutture-modulari.md § 14): T543's bricks with what
// was the detail taken out of them. The author found T559's sets incoherent (bricks of different models mixed bay by bay, with nothing that
// holds for a building) and keeps T543's districts as the reference: here the wave of T543 (the way A) stays, but it decides only the
// structure — rooms, corridors, doors, stairs, cores, porticoes, yards, gardens, terraces — and the look is decided once per building
// (edifici.ts) and drawn by passes of their own over the mass: the facades (facciate.ts) and the roofs (tetti.ts), MarkovJunior programs.
//
// What changes from T543's set (grande/tasselli.ts):
// - the walls are plain: no window, balcony, loggia, niche or string course in a brick (the facade program draws them, in rhythm, for the
//   whole building); a room bay is a wall, a door or the portone on its sides, nothing else, so a set is one per setting, not one per style;
// - the letters of a building are neutral (wall, slab, trim, frame, tread, pillar, terrace): the kernel writes every bay of a building in its
//   palette (voxel.ts), and the facades and the roofs in its palette too;
// - the stair core has a top without the turret (`nucleo-cima`), for the buildings whose roof is pitched: the turret, and its terrace, stay
//   only where the stairs lead (the rule 10 of the reachable roofs);
// - gardens with a low fence and a gate, and lanes, for the settings whose buildings stand apart (aurora);
// - the outdoor stair can lead to a door (the «profferlo» of a medieval house), not only to a roof.
//
// The faces are T543's (grande/facce.ts): read from the voxels, never declared; the same tables (inside and outside, the door in the middle
// of a side, the floor under the feet). T543's `Block` is reused with this file's codes.

import { Block, C, H, NX, NY, PX, PY, type Brick, type Family, type Side } from '../grande/tasselli';

export { C, H };
export const VPT = 16;

/**
 * The letters of the structure. Upper case and a few lower case letters are the building's own (neutral: voxel.ts writes them in the
 * building's palette); the others are shared or the setting's ground.
 */
export const STRUCTURE: Record<string, string> = {
  // the building's (neutral)
  W: 'muro',
  T: 'muro della scala',
  F: 'solaio',
  C: 'cornice',
  R: 'lastrico',
  N: 'telaio',
  k: 'gradino',
  Q: 'pilastro',
  // the setting's ground
  r: 'strada',
  c: 'cortile',
  l: 'vialetto',
  g: 'prato',
  f: 'recinto',
  // shared
  L: 'vetro',
  Y: 'ringhiera',
  A: 'antenna',
  p: 'panni stesi',
  q: 'panni bianchi',
  h: 'chioma',
  n: 'tronco',
  e: 'lampione',
  S: 'pietra',
  m: 'maiolica',
  w: 'legno',
  v: 'fiori',
  X: 'cotto',
  J: 'metallo',
  U: 'pannello',
};
/** The building's own letters: written in its palette. */
export const OWN = new Set(['W', 'T', 'F', 'C', 'R', 'N', 'k', 'Q']);
/** The setting's ground. */
export const GROUND = new Set(['r', 'c', 'l', 'g', 'f']);
export const ALPHABET = ['.', ...Object.keys(STRUCTURE)];
const CODE = new Map(ALPHABET.map((ch, i) => [ch, i]));
export const code = (ch: string): number => {
  const i = CODE.get(ch);
  if (i === undefined) throw new Error(`lettera sconosciuta ${ch}`);
  return i;
};

/** Draws on side `side` of a bay: u along the side (0-31), v the depth from the outer face. As T543's. */
const onSide = (b: Block, side: Side) => (u: number, v: number, z: number, ch: string) => {
  const [x, y] = side === NY ? [u, v] : side === PY ? [C - 1 - u, C - 1 - v] : side === NX ? [v, C - 1 - u] : [C - 1 - v, u];
  b.set(x, y, z, code(ch));
};
const fill = (b: Block, x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, ch: string) => b.fill(x0, x1, y0, y1, z0, z1, code(ch));
const bay = () => new Block(C, C, H);

/** A wall of a room on `side`, two voxels thick inside the bay, plain; a doorway (12 × 27, framed) or the portone (14 × 28) if asked. */
function wall(b: Block, side: Side, kind: 'blind' | 'door' | 'portone'): void {
  const put = onSide(b, side);
  for (let z = 2; z < H; z++) for (let u = 0; u < C; u++) for (let v = 0; v < 2; v++) put(u, v, z, 'W');
  if (kind === 'blind') return;
  // T543's doorway: open, with its frame; the street door wider. In the middle of the side, as every door of the set (the faces read where
  // the passage lies, and two meet only where they overlap).
  const [u0, u1, top] = kind === 'portone' ? [9, 22, 28] : [10, 21, 27];
  for (let z = 2; z < 2 + top; z++) for (let u = u0; u <= u1; u++) for (let v = 0; v < 2; v++) put(u, v, z, '.');
  for (let z = 2; z <= 2 + top; z++) for (const u of [u0 - 1, u1 + 1]) put(u, 0, z, 'N');
  for (let u = u0 - 1; u <= u1 + 1; u++) put(u, 0, 2 + top, 'N');
}

/** A parapet on a side of a roof, 6 high, capped (T543's). */
function parapet(b: Block, side: Side): void {
  const put = onSide(b, side);
  for (let u = 0; u < C; u++) for (let v = 0; v < 2; v++) for (let z = 2; z < 8; z++) put(u, v, z, z === 7 ? 'C' : 'W');
}

/** The end of a corridor: two stubs of wall either side of a doorway 12 wide, a lintel over it (T543's). */
function corridorEnd(b: Block, side: Side): void {
  const put = onSide(b, side);
  for (let z = 2; z < H; z++) for (let u = 0; u < C; u++) for (let v = 0; v < 2; v++) if (u < 10 || u > 21 || z >= 29) put(u, v, z, 'W');
}

function room(walls: Partial<Record<Side, 'blind' | 'door' | 'portone'>>, extra?: (b: Block) => void): () => Block {
  return () => {
    const b = bay();
    fill(b, 0, C - 1, 0, C - 1, 0, 1, 'F');
    for (const [s, kind] of Object.entries(walls)) wall(b, Number(s) as Side, kind!);
    extra?.(b);
    return b;
  };
}

function corridor(walls: Side[], ends: Side[], doors: Side[] = []): () => Block {
  return () => {
    const b = bay();
    fill(b, 0, C - 1, 0, C - 1, 0, 1, 'F');
    for (const s of walls) wall(b, s, 'blind');
    for (const s of doors) wall(b, s, 'door');
    for (const s of ends) corridorEnd(b, s);
    return b;
  };
}

/** What stands on a terrace: T543's, the things that make a terrace lived in. A pitched roof's bay has none (`plain`). */
type RoofThing = 'antenna' | 'laundry' | 'tank' | 'pergola' | 'skylight' | 'solar' | 'plants';
function roof(edges: Side[], thing?: RoofThing): () => Block {
  return () => {
    const b = bay();
    fill(b, 0, C - 1, 0, C - 1, 0, 1, 'R');
    for (const s of edges) parapet(b, s);
    if (thing === 'antenna') fill(b, 22, 23, 22, 23, 2, 22, 'A'), fill(b, 17, 27, 22, 23, 20, 20, 'A'), fill(b, 22, 23, 17, 27, 16, 16, 'A');
    // The laundry along the edge of the parapet, its poles in the corners, over the head (T543's hung at 14-15 across the middle: a wall to
    // the body, and its poles in front of a door; the kernel's walk found it, rule 10).
    if (thing === 'laundry') {
      for (const x of [3, 28]) fill(b, x, x, 4, 4, 2, 29, 'n');
      for (let x = 4; x < 28; x += 2) b.set(x, 4, 28, code(x % 4 === 0 ? 'p' : 'q')), b.set(x, 4, 27, code(x % 4 === 0 ? 'p' : 'q'));
    }
    if (thing === 'tank') fill(b, 10, 21, 10, 21, 2, 3, 'T'), fill(b, 11, 20, 11, 20, 4, 13, 'J');
    if (thing === 'pergola') {
      for (const [x, y] of [[5, 5], [5, 25], [25, 5], [25, 25]]) fill(b, x, x + 1, y, y + 1, 2, 26, 'w');
      for (let y = 5; y <= 26; y += 3) fill(b, 5, 26, y, y, 27, 27, 'w');
      for (let x = 6; x < 26; x += 2) b.set(x, 12 + (x % 5), 28, code('v'));
    }
    if (thing === 'skylight') fill(b, 9, 22, 9, 22, 2, 3, 'C'), fill(b, 10, 21, 10, 21, 4, 4, 'L');
    // The panels on a frame over the head (T543's lay at the knees across the terrace).
    if (thing === 'solar') {
      for (const [x, y] of [[6, 8], [6, 23], [25, 8], [25, 23]]) fill(b, x, x, y, y, 2, 26, 'J');
      for (let x = 6; x < 26; x += 5) fill(b, x, x + 3, 8, 23, 27, 28, 'U');
    }
    if (thing === 'plants') for (const [x, y] of [[6, 6], [6, 22], [22, 22]]) fill(b, x, x + 3, y, y + 3, 2, 4, 'X'), fill(b, x, x + 3, y, y + 3, 5, 8, 'h');
    return b;
  };
}

/** Street, yard, garden, lane: the paving, and what stands on it, four voxels inside (T543's). */
type GroundThing = 'lamp' | 'tree' | 'well' | 'bench' | 'grass' | 'fountain' | 'laundry' | 'bush' | 'cart';
function ground(paving: string, thing?: GroundThing): () => Block {
  return () => {
    const b = bay();
    fill(b, 0, C - 1, 0, C - 1, 0, 0, paving);
    if (thing === 'lamp') fill(b, 25, 26, 25, 26, 1, 26, 'J'), fill(b, 23, 28, 23, 28, 27, 28, 'e');
    // The crown over the head (T543's from 19 up stopped a body under it: a yard with a tree was a wall to who walked to its door).
    if (thing === 'tree') fill(b, 14, 17, 14, 17, 1, 26, 'n'), fill(b, 6, 25, 6, 25, 27, 31, 'h');
    if (thing === 'well') fill(b, 11, 20, 11, 20, 1, 6, 'S'), fill(b, 13, 18, 13, 18, 6, 6, '.'), fill(b, 15, 16, 11, 11, 7, 18, 'w'), fill(b, 15, 16, 20, 20, 7, 18, 'w'), fill(b, 15, 16, 11, 20, 18, 18, 'w');
    // In a corner, never across the middle of a side (where a door may give onto it).
    if (thing === 'bench') fill(b, 1, 8, 25, 28, 1, 4, 'w');
    if (thing === 'grass') fill(b, 4, 27, 4, 27, 0, 0, 'g'), fill(b, 8, 11, 8, 11, 1, 6, 'h'), fill(b, 20, 23, 18, 21, 1, 5, 'v');
    if (thing === 'fountain') fill(b, 9, 22, 9, 22, 1, 4, 'S'), fill(b, 10, 21, 10, 21, 3, 4, 'm'), fill(b, 15, 16, 15, 16, 5, 12, 'S');
    // Along an edge, the poles in its corners, over the head (T543's hung at 20-21 across the middle, its poles in front of a door).
    if (thing === 'laundry') {
      for (const x of [2, 29]) fill(b, x, x, 2, 2, 1, 30, 'n');
      for (let x = 3; x < 29; x += 2) b.set(x, 2, 29, code('q')), b.set(x, 2, 28, code('p'));
    }
    if (thing === 'bush') fill(b, 5, 10, 20, 25, 1, 7, 'h'), fill(b, 21, 25, 6, 10, 1, 5, 'h'), fill(b, 22, 24, 7, 9, 6, 6, 'v');
    if (thing === 'cart') fill(b, 8, 23, 12, 19, 4, 9, 'w'), fill(b, 8, 9, 10, 11, 1, 6, 'J'), fill(b, 22, 23, 10, 11, 1, 6, 'J'), fill(b, 8, 9, 20, 21, 1, 6, 'J'), fill(b, 22, 23, 20, 21, 1, 6, 'J');
    return b;
  };
}

/**
 * A garden: grass, and on `fenced` sides a low fence (6 high: it reads as a parapet, a wall that does not let one through) with a gate in the
 * middle (12 open: the faces read a passage there, as a door's); what grows in it.
 */
function garden(fenced: Side[], thing?: GroundThing): () => Block {
  return () => {
    const b = ground('g', thing)();
    for (const s of fenced) {
      const put = onSide(b, s);
      for (let u = 0; u < C; u++) if (u < 10 || u > 21) for (let z = 1; z < 7; z++) put(u, 0, z, z === 6 || u % 4 === 0 ? 'f' : u % 2 ? '.' : 'f');
    }
    return b;
  };
}

/** The portico of the ground storey (T543's): paving and four pillars, the room above its ceiling; arches across two sides. */
function portico(arches: boolean): () => Block {
  return () => {
    const b = ground('r')();
    for (const [x, y] of [[0, 0], [C - 3, 0], [0, C - 3], [C - 3, C - 3]]) fill(b, x, x + 2, y, y + 2, 1, H - 1, 'Q');
    if (arches)
      for (const side of [NY, PY] as Side[]) {
        const put = onSide(b, side);
        for (let u = 3; u < C - 3; u++) for (let z = 28; z < H; z++) if (z >= 28 + Math.round(3 * (1 - Math.abs(u - 15.5) / 12.5))) put(u, 0, z, 'C');
      }
    return b;
  };
}

/**
 * The straight stair (T522, T543): 1 × 2 bays and two storeys, a voxel up every two, solid under it. Inside, walls on its sides; outside,
 * the ramp the whole width of the bay with a railing, its top landing over the last bay: it gives onto what is beyond its top, a storey
 * up — a roof (T543) or the door of a room (the «profferlo» of a medieval house, the outdoor stair of a villa).
 */
function stair(outdoor: boolean): () => Block {
  return () => {
    const b = new Block(C, 2 * C, 2 * H);
    const [x0, x1] = outdoor ? [0, C - 1] : [2, C - 3];
    for (let y = 0; y < 2 * C; y++) {
      const top = 2 + Math.floor((y * 32) / (2 * C - 1));
      fill(b, x0, x1, y, y, 0, top - 1, outdoor ? 'Q' : 'k');
      if (outdoor) for (const x of [x0, x1]) fill(b, x, x, y, y, top, top + 5, 'Y');
    }
    if (outdoor) {
      fill(b, x0, x1, 2 * C - 4, 2 * C - 1, 32, 33, 'k');
      return b;
    }
    for (const xw of [0, C - 2]) {
      fill(b, xw, xw + 1, 0, 2 * C - 1, 0, 2 * H - 1, 'T');
      for (const z0 of [12, 12 + H]) fill(b, xw, xw + 1, 26, 37, z0, z0 + 10, '.');
    }
    fill(b, 0, C - 1, 0, 1, H, 2 * H - 1, 'T');
    return b;
  };
}

/**
 * A segment of the stair core (T543's): one storey of 1 × 2 bays, the landing at -y with its door in the middle of the end wall, two flights
 * to the landing of the segment above. `ground`, `storey`, `turret` as T543; `top` (T568) is the last storey of a building whose roof is
 * pitched: the landing and the arrival of the flight from below, a ceiling over it, the door onto the storey's rooms.
 */
function core(kind: 'ground' | 'storey' | 'turret' | 'top'): () => Block {
  return () => {
    const L = 2 * C;
    const b = new Block(C, L, H);
    fill(b, 0, 1, 0, L - 1, 0, H - 1, 'T');
    fill(b, C - 2, C - 1, 0, L - 1, 0, H - 1, 'T');
    fill(b, 0, C - 1, 0, 1, 0, H - 1, 'T');
    fill(b, 0, C - 1, L - 2, L - 1, 0, H - 1, 'T');
    fill(b, 0, 1, 30, 33, 12, 24, '.');
    fill(b, C - 2, C - 1, 30, 33, 12, 24, '.');
    fill(b, 14, 17, L - 2, L - 1, 12, 24, '.');
    fill(b, 10, 21, 0, 1, 2, 28, '.');
    for (const x of [9, 22]) fill(b, x, x, 0, 0, 2, 29, 'N');
    fill(b, 9, 22, 0, 0, 29, 29, 'N');
    fill(b, 2, C - 3, 2, 13, 0, 1, 'k');
    if (kind !== 'ground') fill(b, 17, C - 3, 14, 15, 0, 1, 'k'), fill(b, 17, C - 3, 16, 17, 0, 0, 'k');
    if (kind === 'turret' || kind === 'top') {
      fill(b, 2, 14, 14, 14, 2, 7, 'Y');
      fill(b, 15, 16, 14, 49, 0, 7, 'T');
      fill(b, 0, C - 1, 0, L - 1, H - 2, H - 1, kind === 'turret' ? 'C' : 'F');
      return b;
    }
    fill(b, 15, 16, 14, 49, 0, H - 1, 'T');
    for (let y = 14; y <= 49; y++) {
      const up = 2 + Math.round((16 * (y - 14)) / 35);
      fill(b, 2, 14, y, y, kind === 'ground' ? 0 : up - 2, up - 1, 'k');
      const back = 18 + Math.round((16 * (49 - y)) / 35);
      fill(b, 17, C - 3, y, y, back - 2, Math.min(H - 1, back - 1), 'k');
    }
    fill(b, 2, C - 3, 50, L - 3, 16, 17, 'k');
    return b;
  };
}

/** A bridge over a street (T543's): the walkway, a railing on its two sides, open at its ends. */
function bridge(): () => Block {
  return () => {
    const b = bay();
    fill(b, 0, C - 1, 0, C - 1, 0, 1, 'F');
    for (const s of [PX, NX] as Side[]) {
      const put = onSide(b, s);
      for (let u = 0; u < C; u++) for (let z = 2; z < 8; z++) put(u, 0, z, z === 7 ? 'C' : 'Y');
    }
    fill(b, 0, 2, 0, C - 1, 0, 0, 'C');
    fill(b, C - 3, C - 1, 0, C - 1, 0, 0, 'C');
    return b;
  };
}

/** What a setting puts on its ground (the rest of the set is the same everywhere). */
export interface GroundKit {
  street: 'r' | 'l';
  /** Things of the streets, the yards, the gardens; the weights as T543's. */
  streetThings: Array<[GroundThing, number]>;
  yardThings: Array<[GroundThing, number]>;
  gardenThings: Array<[GroundThing, number]>;
  /** Terraces lived in: what stands on them. */
  roofThings: Array<[RoofThing, number]>;
}

export const KITS: Record<'neapolis' | 'aurora' | 'steampunk', GroundKit> = {
  neapolis: { street: 'r', streetThings: [['lamp', 0.5], ['bench', 0.3]], yardThings: [['tree', 0.6], ['well', 0.5], ['laundry', 0.4]], gardenThings: [['tree', 0.8], ['fountain', 0.3], ['bush', 0.6]], roofThings: [['antenna', 0.5], ['laundry', 0.6], ['tank', 0.6], ['skylight', 0.3], ['plants', 0.4], ['pergola', 0.3], ['solar', 0.2]] },
  aurora: { street: 'l', streetThings: [['cart', 0.15], ['well', 0.1]], yardThings: [['tree', 0.6], ['well', 0.4], ['laundry', 0.3]], gardenThings: [['tree', 1], ['bush', 0.8], ['grass', 0.6], ['well', 0.2]], roofThings: [] },
  steampunk: { street: 'r', streetThings: [['lamp', 0.6], ['cart', 0.2]], yardThings: [['laundry', 0.3], ['tree', 0.2], ['well', 0.2]], gardenThings: [['tree', 0.6], ['bush', 0.5]], roofThings: [['tank', 0.8], ['antenna', 0.4], ['solar', 0.3]] },
};

/**
 * The massing's letters a brick may stand on (`roles`), as T543's with the new ones: G a garden, F the bay over a building's top whose roof
 * is pitched (the slab; the roof pass draws the roof), j J the top of a core without the turret, x u the outdoor stair that the massing places
 * (its foot and its head, the head against the building it climbs to), z Z the two bays over them, a storey up.
 */
export const ROLES = 'ASYGPHBRFqQkKTVjJNxuzZ';

/** The structural set of a setting: one set, whatever the style of its buildings. */
export function structuralSet(kit: GroundKit): Brick[] {
  const B: Brick[] = [];
  const all = (letters: string) => ({ '*': letters });
  const add = (n: string, family: Family, weight: number, build: () => Block, more: Partial<Brick> = {}) =>
    B.push({ name: n, style: 'shared', family, size: [1, 1, 1], weight, indoor: false, covered: false, roles: all(''), build, ...more });
  // The ground outside: streets, yards, gardens, porticoes.
  add('strada', 'street', 3, ground(kit.street), { roles: all('SY') });
  for (const [t, w] of kit.streetThings) if (w > 0) add(`strada-${t}`, 'street', w, ground(kit.street, t), { roles: all('S') });
  add('cortile', 'yard', 2, ground('c'), { roles: all('Y') });
  for (const [t, w] of kit.yardThings) if (w > 0) add(`cortile-${t}`, 'yard', w, ground('c', t), { roles: all('Y') });
  // Gardens: grass; a fence with its gate on one side, two, three (on a street, on a lane, on another garden: the faces decide).
  add('giardino', 'yard', 2, garden([]), { roles: all('G') });
  for (const [t, w] of kit.gardenThings) add(`giardino-${t}`, 'yard', w, garden([], t), { roles: all('G') });
  add('giardino-recinto', 'yard', 1.2, garden([NY]), { roles: all('G') });
  add('giardino-recinto-angolo', 'yard', 1, garden([NY, PX]), { roles: all('G') });
  add('giardino-recinto-albero', 'yard', 0.6, garden([NY], 'tree'), { roles: all('G') });
  add('portico', 'portico', 1, portico(false), { roles: all('P'), covered: true });
  add('portico-archi', 'portico', 1, portico(true), { roles: all('P'), covered: true });
  // The rooms: T543's nine slices, plain; the doors are structure (in the middle of a side), the windows are the facade's.
  const R = { indoor: true, covered: true, roles: all('HB') };
  const down = { ...R, roles: all('H') };
  add('sala', 'room', 2, room({}), R);
  add('sala-pilastro', 'room', 0.3, room({}, (b) => fill(b, 14, 17, 14, 17, 2, H - 1, 'Q')), R);
  add('stanza', 'room', 4.5, room({ [NY]: 'blind' }), R);
  add('angolo', 'room', 3.8, room({ [NY]: 'blind', [PX]: 'blind' }), R);
  add('ingresso', 'room', 1, room({ [NY]: 'portone' }), down);
  add('ingresso-angolo', 'room', 0.8, room({ [NY]: 'portone', [PX]: 'blind' }), down);
  add('porta', 'room', 2, room({ [NY]: 'door' }), R);
  add('porta-angolo', 'room', 2.5, room({ [NY]: 'door', [PX]: 'blind' }), R);
  // The corridors (T543's): their ends are doorways.
  const Co = { indoor: true, covered: true, roles: all('HB') };
  add('corridoio', 'corridor', 0.6, corridor([PX, NX], [PY, NY]), Co);
  add('corridoio-curva', 'corridor', 0.5, corridor([PX, NY], [PY, NX]), Co);
  add('corridoio-t', 'corridor', 0.4, corridor([NY], [PX, PY, NX]), Co);
  add('corridoio-croce', 'corridor', 0.2, corridor([], [PX, PY, NX, NY]), Co);
  add('corridoio-porta', 'corridor', 0.5, corridor([NX], [PY, NY], [PX]), Co);
  add('corridoio-fondo', 'corridor', 0.2, corridor([PX, NX, NY], [PY]), Co);
  // The stairs: inside a building; outside, to a roof (T543) or to a door a storey up (x z: where the massing puts it).
  B.push({ name: 'scala', style: 'shared', family: 'stair', size: [1, 2, 2], weight: 0.3, indoor: true, covered: true, roles: { '0,0,0': 'HB', '0,1,0': 'HB', '0,0,1': 'B', '0,1,1': 'B' }, walk: [['0,0,0', '0,1,0'], ['0,1,0', '0,1,1']], build: stair(false) });
  B.push({ name: 'scala-esterna', style: 'shared', family: 'xstair', size: [1, 2, 2], weight: 0.2, indoor: false, covered: false, roles: { '0,0,0': 'YRx', '0,1,0': 'YRu', '0,0,1': 'Az', '0,1,1': 'AZ' }, walk: [['0,0,0', '0,1,0'], ['0,1,0', '0,1,1']], build: stair(true) });
  // The core in segments (T543's), and its top without the turret.
  const shaftWalk: Array<[string, string]> = [['0,0,0', '0,1,0']];
  B.push({ name: 'nucleo-terra', style: 'shared', family: 'core', size: [1, 2, 1], weight: 1, indoor: true, covered: true, shaft: { top: true }, roles: { '0,0,0': 'q', '0,1,0': 'Q' }, walk: shaftWalk, build: core('ground') });
  B.push({ name: 'nucleo-piano', style: 'shared', family: 'core', size: [1, 2, 1], weight: 1, indoor: true, covered: true, shaft: { top: true, bottom: true }, roles: { '0,0,0': 'k', '0,1,0': 'K' }, walk: shaftWalk, build: core('storey') });
  B.push({ name: 'torrino', style: 'shared', family: 'turret', size: [1, 2, 1], weight: 1, indoor: true, covered: false, shaft: { bottom: true }, roles: { '0,0,0': 'T', '0,1,0': 'V' }, walk: shaftWalk, build: core('turret') });
  // The top without the turret is of the turret's family: its second bay is the well over the flights below, where no one stands.
  B.push({ name: 'nucleo-cima', style: 'shared', family: 'turret', size: [1, 2, 1], weight: 1, indoor: true, covered: true, shaft: { bottom: true }, roles: { '0,0,0': 'j', '0,1,0': 'J' }, walk: shaftWalk, build: core('top') });
  // The terraces (R: lived in, where a stair leads) and the slab of a pitched roof (F: parapets only, the roof pass draws over them).
  const Ro = { roles: all('RF') };
  add('tetto', 'roof', 2, roof([]), Ro);
  add('tetto-bordo', 'roof', 1, roof([NY]), Ro);
  add('tetto-angolo', 'roof', 1, roof([NY, PX]), Ro);
  add('tetto-corridoio', 'roof', 0.3, roof([NY, PY]), Ro);
  add('tetto-testa', 'roof', 0.4, roof([NY, PX, PY]), Ro);
  add('tetto-isola', 'roof', 0.2, roof([NY, PX, PY, NX]), Ro);
  for (const [t, w] of kit.roofThings) add(`tetto-${t}`, 'roof', w, roof(t === 'laundry' ? [NY] : t === 'antenna' || t === 'plants' ? [NY, PX] : [], t), { roles: all('R') });
  add('ponte', 'bridge', 1, bridge(), { roles: all('N'), spans: true });
  return B;
}

/** The air (T543's). */
export const AIR: Brick = { name: 'aria', style: 'shared', family: 'air', size: [1, 1, 1], weight: 1, indoor: false, covered: false, roles: { '*': 'A' }, build: bay };
