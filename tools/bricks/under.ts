// The builders of the structural set of the underground of the seed (T611, U1 of docs/design/sottosuolo-a-blocchi.md; ADR-0306): the bricks of
// the cellars, the sewers and the metro under the complexes of neapolis, from the trial of T598 (lab/strutture-modulari/sottosuolo/), and those
// of aurora (the cellars and the crypts) and of the steampunk (the sewers and the steam galleries; T614, ADR-0317), written
// once as parametric TypeScript. `seme.ts` turns every brick into a MarkovJunior program of boxes (rule 11) in
// universe/modules/bricks.<setting>/under/<name>.xml, and the manifest's `under` says the set (`layer: "under"`, the letters of the massing of
// the underground, `UNDER_ROLES`, and its tags, `UNDER_TAGS`, of src/kernel/bricks.ts). The kernel never imports this file.
//
// The bays are the surface's (32 × 32 voxels and a storey of 32 at 16 a tile), so the underground stacks under a complex bay on bay:
// - the earth (`terra`), solid, where nothing is dug;
// - the cellars (`cantina-*`), rooms of tufo, open to the cellars of their building, a door toward the foot of their stair, walls elsewhere;
// - the sewers (`fogna-*`), a brick vault with a channel of water between two walkways, the arms the massing opens (straight, bend, tee,
//   cross, end), and the manhole (`tombino`), a straight sewer with the rungs of a ladder up to the street;
// - the metro: the tunnel (`galleria`), the track and a service walkway along it; the station (`binario-stazione`, the track with the platform's
//   edge; `banchina`, the platform), the platform a step over the track's bed (the author's D1 A to T598: in the storey of 32);
// - the stairs in segments of 1 × 2 bays, the geometry of the stair core of T543 (two flights a storey, the landing at one end): the foot
//   (with its floor, the door at the landing) and the segment that passes a layer (`scala-metro-mezzo`, without a door), proved only stacked.

import { Block, C, H, type Setting, type Side, type ToolBrick, PX, PY, NX, NY } from './builders';

/** The letters of the underground of neapolis: name in the world's language, colour. */
export const UNDER_LETTERS: Record<string, { name: string; color: string }> = {
  E: { name: 'terra', color: '6b5442' },
  V: { name: 'tufo', color: 'c9b37a' },
  o: { name: 'mattoni della fogna', color: '8a4e3a' },
  a: { name: 'acqua di fogna', color: '4f6b4a' },
  F: { name: 'cemento', color: '9a978f' },
  T: { name: 'muro della scala', color: 'b8b2a6' },
  k: { name: 'gradino', color: '8d8a84' },
  N: { name: 'telaio', color: '5c5248' },
  b: { name: 'binario', color: '6f6f73' },
  i: { name: 'piastrelle', color: 'e9e4d8' },
  J: { name: 'ferro', color: '3e4247' },
  w: { name: 'legno delle botti', color: '7a5230' },
  Y: { name: 'ringhiera', color: '4a4d52' },
  S: { name: 'pietrisco', color: '7d776d' },
};

/**
 * The letters of the underground of every setting (T614, U4; D4 A to T598): aurora's cellars and crypts of stone under its houses, the
 * steampunk's sewers and steam galleries of dark brick, iron and copper pipes.
 */
export const UNDER_LETTERS_OF: Record<Setting, Record<string, { name: string; color: string }>> = {
  neapolis: UNDER_LETTERS,
  aurora: {
    E: { name: 'terra', color: '5e4a38' },
    V: { name: 'pietra', color: 'a99a7e' },
    T: { name: 'muro della scala', color: 'b5aa94' },
    k: { name: 'gradino', color: '8d8478' },
    N: { name: 'telaio', color: '5c4632' },
    // The iron of the cells (T837), last: the letters of before keep their place.
    J: { name: 'ferro', color: '3e4247' },
  },
  steampunk: {
    E: { name: 'terra', color: '4e3f33' },
    o: { name: 'mattoni', color: '6e3a2c' },
    a: { name: 'acqua di fogna', color: '3f5040' },
    F: { name: 'pietra', color: '6b655c' },
    T: { name: 'muro della scala', color: '7a5a4a' },
    k: { name: 'gradino', color: '5a5650' },
    N: { name: 'telaio', color: '2e2a26' },
    b: { name: 'binario', color: '5b5b60' },
    J: { name: 'ferro', color: '2f3337' },
    w: { name: 'assi', color: '6b4a2e' },
    R: { name: 'tubi di rame', color: 'b87333' },
    S: { name: 'pietrisco', color: '6a645a' },
  },
};

/** What a setting's underground has (T614): the networks of its set, and the crypts beside the cellars (aurora). */
export const UNDER_NETS_OF: Record<Setting, { cellar: boolean; crypt: boolean; sewer: boolean; metro: boolean; cells?: boolean }> = {
  neapolis: { cellar: true, crypt: false, sewer: true, metro: true },
  aurora: { cellar: true, crypt: true, sewer: false, metro: false, cells: true },
  steampunk: { cellar: false, crypt: false, sewer: true, metro: true },
};

/**
 * How a setting's underground looks (T614): the letter of the tunnel's walls and of the station's, the platform's edge, the platform's deck,
 * the steam pipes along the sewers and the galleries (the steampunk's «gallerie del vapore»).
 */
interface Look {
  tunnel: string;
  tile: string;
  edge: string;
  deck?: string;
  pipes?: boolean;
}
const LOOKS: Record<Setting, Look> = {
  neapolis: { tunnel: 'F', tile: 'i', edge: 'i' },
  aurora: { tunnel: 'F', tile: 'i', edge: 'i' },
  steampunk: { tunnel: 'o', tile: 'o', edge: 'J', deck: 'w', pipes: true },
};

/** The platform's height over the floor of the metro's layer (voxels): what a body standing on it needs is 26 under the storey of 32. */
export const PLATFORM = 6;
/** The top of the track's bed: a step under the platform, so the track is walked from it (rule 10: what looks walkable is). */
export const BALLAST = 3;
/** The walkway of a sewer (its top) and the water in its channel. */
export const WALKWAY = 5;
export const WATER = 3;

/** Draws on side `side` of a bay: u along the side, v the depth from the outer face (as the seed's builders). */
const onSide = (b: Block, side: Side, oy = 0) => (u: number, v: number, z: number, ch: string) => {
  const [x, y] = side === NY ? [u, v] : side === PY ? [C - 1 - u, C - 1 - v] : side === NX ? [v, C - 1 - u] : [C - 1 - v, u];
  b.set(x, y + oy, z, ch);
};
const SIDES: Side[] = [PX, PY, NX, NY];

/** A wall of `ch` on a side, two voxels thick, full height; a doorway 12 wide in the middle from `floor` if asked (framed). */
function wall(b: Block, side: Side, ch: string, door = false, floor = 2): void {
  const put = onSide(b, side);
  for (let z = 0; z < H; z++) for (let u = 0; u < C; u++) for (let v = 0; v < 2; v++) put(u, v, z, ch);
  if (!door) return;
  for (let z = floor; z < floor + 27; z++) for (let u = 10; u <= 21; u++) for (let v = 0; v < 2; v++) put(u, v, z, '.');
  for (let z = floor; z <= floor + 27; z++) for (const u of [9, 22]) put(u, 0, z, 'N');
  for (let u = 9; u <= 22; u++) put(u, 0, floor + 27, 'N');
}

// ---------------------------------------------------------------- the bricks

type Kind = 'o' | 'w' | 'd';

/**
 * A cellar bay: floor and walls of tufo; each side open (`o`), a wall (`w`) or a door (`d`). Nothing stands in it: the things of a cellar
 * are the Scenografo's furniture (entities, T419), and a voxel barrel would be a floor the stair does not reach (the world's cellar rule, T417).
 */
function cellar(sides: Kind[], crypt = false): () => Block {
  return () => {
    const b = new Block(C, C, H);
    b.fill(0, C - 1, 0, C - 1, 0, 1, 'V');
    sides.forEach((k, s) => k !== 'o' && wall(b, SIDES[s], 'V', k === 'd'));
    // A low vault: the haunches along the walls, over a body's head.
    sides.forEach((k, s) => {
      if (k === 'o') return;
      const put = onSide(b, SIDES[s]);
      for (let u = 0; u < C; u++) for (let z = 29; z < H; z++) put(u, 2, z, 'V');
    });
    if (crypt) {
      // The crypt (T614, aurora): a pillar in the middle of the bay up to the vault, its capital spreading under it (no floor: the slab is
      // right over it), the ribs of the cross vault from the capital to the middle of every side, over a body's head.
      b.fill(14, 17, 14, 17, 2, H - 1, 'V');
      b.fill(12, 19, 12, 19, 28, H - 1, 'V');
      b.fill(2, C - 3, 15, 16, 30, H - 1, 'V');
      b.fill(15, 16, 2, C - 3, 30, H - 1, 'V');
    }
    return b;
  };
}

/**
 * A bay of a dungeon (T837): a cellar whose walls have a cell against them, shut by bars of iron from the floor to the vault with its gate open in the
 * middle, a plank low enough to step on at one end; a dead end is a cell whole, its bars across the way in. A bay with no wall but the stair's, or
 * none, is the way between the cells. The bars stand clear of the open sides, so its faces are a cellar's.
 */
function dungeon(sides: Kind[]): () => Block {
  return () => {
    const b = cellar(sides)();
    const walls = [0, 1, 2, 3].filter((s) => sides[s] === 'w');
    const bars = (put: (u: number, v: number, z: number, ch: string) => void, along: (k: number) => [number, number], from: number, to: number, gate?: [number, number]) => {
      for (let k = from; k <= to; k++) {
        if (gate && k >= gate[0] && k <= gate[1]) continue;
        const post = k === from || k === to || k % 3 === 0 || (gate && (k === gate[0] - 1 || k === gate[1] + 1));
        for (let z = 2; z < H; z++) if (post || z === 4 || z === 15 || z === 27) put(...along(k), z, 'J');
      }
    };
    if (walls.length === 3) {
      const put = onSide(b, SIDES[[0, 1, 2, 3].find((s) => sides[s] !== 'w')!]);
      bars(put, (k) => [k, 6], 2, C - 3, [10, 21]);
      const back = onSide(b, SIDES[([0, 1, 2, 3].find((s) => sides[s] !== 'w')! + 2) % 4]);
      for (let u = 4; u < 14; u++) for (let v = 2; v < 7; v++) for (let z = 2; z < 5; z++) back(u, v, z, 'V');
      return b;
    }
    // The wall whose cell shuts no door: the sides at its two ends are not the stair's.
    const s = walls.find((w) => sides[(w + 1) % 4] !== 'd' && sides[(w + 3) % 4] !== 'd');
    if (s === undefined) return b;
    const put = onSide(b, SIDES[s]);
    const u0 = sides[(s + 3) % 4] === 'w' ? 2 : 4, u1 = sides[(s + 1) % 4] === 'w' ? C - 3 : C - 5;
    bars(put, (k) => [k, 14], u0, u1, [11, 20]);
    if (u0 > 2) bars(put, (k) => [u0, k], 2, 14);
    if (u1 < C - 3) bars(put, (k) => [u1, k], 2, 14);
    for (let u = u0 + 1; u < u0 + 7; u++) for (let v = 2; v < 11; v++) for (let z = 2; z < 5; z++) put(u, v, z, 'V');
    return b;
  };
}

/** A sewer bay: brick floor and walkways, the channel of water along the open arms, walls where it is closed; the ladder of a manhole. */
function sewer(open: boolean[], ladder: boolean, look: Look = LOOKS.neapolis): () => Block {
  return () => {
    const b = new Block(C, C, H);
    b.fill(0, C - 1, 0, C - 1, 0, 1, 'o');
    b.fill(0, C - 1, 0, C - 1, 2, WALKWAY - 1, 'o');
    // The channel, from the middle out along every open arm (to the middle, for an end).
    const lo = 11, hi = 20;
    b.fill(lo, hi, lo, hi, 2, WALKWAY - 1, '.');
    if (open[0]) b.fill(lo, C - 1, lo, hi, 2, WALKWAY - 1, '.');
    if (open[2]) b.fill(0, hi, lo, hi, 2, WALKWAY - 1, '.');
    if (open[1]) b.fill(lo, hi, lo, C - 1, 2, WALKWAY - 1, '.');
    if (open[3]) b.fill(lo, hi, 0, hi, 2, WALKWAY - 1, '.');
    for (let z = 2; z < WATER; z++)
      for (let y = 0; y < C; y++) for (let x = 0; x < C; x++) if (b.get(x, y, z) === '.' && b.get(x, y, 1) === 'o') b.set(x, y, z, 'a');
    // The corners are the vault's piers; the closed sides a wall with its haunch.
    for (const [x0, y0] of [[0, 0], [C - 2, 0], [0, C - 2], [C - 2, C - 2]]) b.fill(x0, x0 + 1, y0, y0 + 1, 0, H - 1, 'o');
    open.forEach((o, s) => {
      if (o) return;
      wall(b, SIDES[s], 'o');
      const put = onSide(b, SIDES[s]);
      for (let u = 0; u < C; u++) for (let z = 28; z < H; z++) put(u, 2, z, 'o');
      // The steam's pipe along a closed side (T614, the steampunk), at the height of the haunch, out of a body's way.
      if (look.pipes && !ladder) for (let u = 0; u < C; u++) for (let z = 24; z < 27; z++) for (let v = 2; v < 5; v++) put(u, v, z, 'R');
    });
    if (ladder) {
      // The rungs on the first closed side, from the walkway up to the slab of the street.
      const s = open.findIndex((o) => !o);
      const put = onSide(b, SIDES[s]);
      for (let z = WALKWAY + 2; z < H; z += 4) for (let u = 13; u <= 18; u++) put(u, 2, z, 'J');
      for (let z = WALKWAY; z < H; z++) for (const u of [13, 18]) put(u, 2, z, 'J');
    }
    return b;
  };
}

/** The tunnel of the metro along x: the track on its bed, the service walkway at the platform's height on the +y side, walls of concrete. */
function tunnel(look: Look = LOOKS.neapolis): () => Block {
  return () => {
    const b = new Block(C, C, H);
    b.fill(0, C - 1, 0, C - 1, 0, 1, 'F');
    b.fill(0, C - 1, 2, 21, 2, BALLAST - 1, 'S');
    for (const y of [7, 8, 15, 16]) b.fill(0, C - 1, y, y, BALLAST, BALLAST, 'b');
    b.fill(0, C - 1, 22, 29, 2, PLATFORM - 1, 'F');
    wall(b, NY, look.tunnel);
    wall(b, PY, look.tunnel);
    for (let x = 0; x < C; x++) for (let z = 28; z < H; z++) b.set(x, 2, z, look.tunnel);
    // The steam galleries (T614): two copper pipes along the wall over the track, out of a body's way.
    if (look.pipes) for (const z0 of [20, 24]) b.fill(0, C - 1, 2, 4, z0, z0 + 2, 'R');
    return b;
  };
}

/** The track of a station along x: the track, the edge of the platform on the +y side (to the bay's edge, so it meets the platform). */
function stationTrack(look: Look = LOOKS.neapolis): () => Block {
  return () => {
    const b = new Block(C, C, H);
    b.fill(0, C - 1, 0, C - 1, 0, 1, 'F');
    b.fill(0, C - 1, 2, 21, 2, BALLAST - 1, 'S');
    for (const y of [7, 8, 15, 16]) b.fill(0, C - 1, y, y, BALLAST, BALLAST, 'b');
    b.fill(0, C - 1, 22, C - 1, 2, PLATFORM - 1, 'F');
    if (look.deck) b.fill(0, C - 1, 23, C - 1, PLATFORM - 1, PLATFORM - 1, look.deck);
    b.fill(0, C - 1, 22, 22, PLATFORM - 1, PLATFORM - 1, look.edge);
    wall(b, NY, look.tile);
    if (look.pipes) for (const z0 of [20, 24]) b.fill(0, C - 1, 2, 4, z0, z0 + 2, 'R');
    return b;
  };
}

/** A bay of the platform: the floor at the platform's height, tiled walls where the massing closes it, a door toward a stair. */
function platform(sides: Kind[], look: Look = LOOKS.neapolis): () => Block {
  return () => {
    const b = new Block(C, C, H);
    b.fill(0, C - 1, 0, C - 1, 0, PLATFORM - 1, 'F');
    if (look.deck) b.fill(0, C - 1, 0, C - 1, PLATFORM - 1, PLATFORM - 1, look.deck);
    sides.forEach((k, s) => k !== 'o' && wall(b, SIDES[s], look.tile, k === 'd', PLATFORM));
    return b;
  };
}

/**
 * A segment of a stair of 1 × 2 bays and a storey, the geometry of the stair core of T543 (tools/bricks/builders.ts, `core`): the landing at
 * -y, two flights to the landing of the segment above. `foot` the bottom segment (a floor under all of it, the landing at `rise` voxels, its
 * door), otherwise the segment that passes a layer (the arrival of the flight from below, the flights hanging), with or without the door.
 * Underground the walls have no windows.
 */
function stair(kind: 'foot' | 'pass', o: { rise?: number; door: boolean }): () => Block {
  return () => {
    const L = 2 * C;
    const b = new Block(C, L, H);
    const r = o.rise ?? 2;
    b.fill(0, 1, 0, L - 1, 0, H - 1, 'T');
    b.fill(C - 2, C - 1, 0, L - 1, 0, H - 1, 'T');
    b.fill(0, C - 1, 0, 1, 0, H - 1, 'T');
    b.fill(0, C - 1, L - 2, L - 1, 0, H - 1, 'T');
    if (o.door) {
      b.fill(10, 21, 0, 1, r, r + 26, '.');
      for (const x of [9, 22]) b.fill(x, x, 0, 0, r, r + 27, 'N');
      b.fill(9, 22, 0, 0, r + 27, r + 27, 'N');
    }
    // The foot stands on a floor at its landing's height all over, so nothing under its flights is a floor the landing does not reach.
    if (kind === 'foot') b.fill(2, C - 3, 2, L - 3, 0, r - 1, 'k');
    b.fill(2, C - 3, 2, 13, 0, r - 1, 'k');
    if (kind === 'pass') b.fill(17, C - 3, 14, 15, 0, 1, 'k'), b.fill(17, C - 3, 16, 17, 0, 0, 'k');
    b.fill(15, 16, 14, 49, 0, H - 1, 'T');
    const mid = r + Math.round((34 - r) / 2);
    for (let y = 14; y <= 49; y++) {
      const up = r + Math.round(((mid - r) * (y - 14)) / 35);
      b.fill(2, 14, y, y, kind === 'foot' ? 0 : up - 2, up - 1, 'k');
      const back = mid + Math.round(((34 - mid) * (49 - y)) / 35);
      b.fill(17, C - 3, y, y, back - 2, Math.min(H - 1, back - 1), 'k');
    }
    b.fill(2, C - 3, 50, L - 3, mid - 2, mid - 1, 'k');
    return b;
  };
}

/** The earth: solid. */
const earth = (): Block => {
  const b = new Block(C, C, H);
  b.fill(0, C - 1, 0, C - 1, 0, H - 1, 'E');
  return b;
};

/** The kinds of the four sides up to the eight symmetries: the smallest of the rotations and the mirrors, as text. */
function canonical(k: Kind[]): string {
  const rots = [0, 1, 2, 3].map((r) => [0, 1, 2, 3].map((i) => k[(i + r) % 4]).join(''));
  const m = [k[2], k[1], k[0], k[3]];
  const mirrored = [0, 1, 2, 3].map((r) => [0, 1, 2, 3].map((i) => m[(i + r) % 4]).join(''));
  return [...rots, ...mirrored].sort()[0];
}

/** Notes of the bricks the steampunk says otherwise (T614): its sewers with the steam's pipes, its galleries and station of the steam. */
const STEAM_NOTES: Record<string, string> = {
  sewer: 'fogna a volta di mattoni col canale e il tubo del vapore',
  galleria: 'galleria del vapore coi tubi di rame e il camminamento di servizio',
  'binario-stazione': 'binario della stazione del vapore col ciglio di ferro',
  banchina: 'banchina di assi della stazione del vapore',
};

/**
 * The bricks of the underground of a setting (the earth's family is `air`: nobody stands in it): neapolis's cellars, sewers and metro (T611);
 * aurora's cellars and crypts (T614: the crypt a cellar of the same faces with a pillar and a cross vault, drawn by its weight); the
 * steampunk's sewers and steam galleries (T614: the metro's letters, of dark brick with the copper pipes of the steam, a platform of boards).
 */
export function underBricks(setting: Setting = 'neapolis'): ToolBrick[] {
  const look = LOOKS[setting];
  const has = UNDER_NETS_OF[setting];
  const steam = setting === 'steampunk';
  const B: ToolBrick[] = [];
  B.push({ name: 'terra', family: 'air', size: [1, 1, 1], weight: 1, indoor: false, covered: true, roles: { '*': 'E' }, tags: ['earth'], note: 'terra piena', build: earth });
  const kinds: Kind[] = ['o', 'w', 'd'];
  // The cellars: every side open, wall or door (one door at most), one brick for each up to the symmetries.
  if (has.cellar) {
    const seen = new Set<string>();
    for (const a of kinds) for (const b of kinds) for (const c of kinds) for (const d of kinds) {
      const k = [a, b, c, d];
      const key = canonical(k);
      if (seen.has(key)) continue;
      seen.add(key);
      if (k.filter((x) => x === 'd').length > 1) continue;
      const door = k.includes('d') ? ['door'] : [];
      B.push({ name: `cantina-${key}`, family: 'room', size: [1, 1, 1], weight: 1, indoor: true, covered: true, roles: { '*': 'C' }, tags: ['room', 'cellar', ...door], note: setting === 'aurora' ? 'cantina di pietra' : 'cantina di tufo', build: cellar(k) });
      if (has.crypt) B.push({ name: `cripta-${key}`, family: 'room', size: [1, 1, 1], weight: 0.5, indoor: true, covered: true, roles: { '*': 'C' }, tags: ['room', 'cellar', 'crypt', ...door], note: 'cripta di pietra col pilastro e la volta a crociera', build: cellar(k, true) });
    }
  }
  // The sewers: the arms open (end, straight, bend, tee, cross); the manhole on a straight one.
  if (has.sewer) {
    const arms: Array<[string, boolean[], number]> = [
      ['fogna-fondo', [true, false, false, false], 0.3],
      ['fogna', [true, false, true, false], 1],
      ['fogna-curva', [true, true, false, false], 0.6],
      ['fogna-t', [true, true, true, false], 0.5],
      ['fogna-croce', [true, true, true, true], 0.4],
    ];
    for (const [name, open, weight] of arms) B.push({ name, family: 'corridor', size: [1, 1, 1], weight, indoor: false, covered: true, roles: { '*': 'W' }, tags: ['sewer'], note: steam ? STEAM_NOTES.sewer : 'fogna a volta di mattoni col canale', build: sewer(open, false, look) });
    B.push({ name: 'tombino', family: 'corridor', size: [1, 1, 1], weight: 1, indoor: false, covered: true, roles: { '*': 'M' }, tags: ['sewer', 'manhole'], note: 'fogna col tombino e la scala alla marinara', build: sewer([true, false, true, false], true, look) });
  }
  // The metro (the steampunk's steam galleries).
  if (has.metro) {
    B.push({ name: 'galleria', family: 'corridor', size: [1, 1, 1], weight: 1, indoor: false, covered: true, roles: { '*': 'G' }, tags: ['tunnel'], note: steam ? STEAM_NOTES.galleria : 'galleria della metropolitana col camminamento di servizio', build: tunnel(look) });
    B.push({ name: 'binario-stazione', family: 'corridor', size: [1, 1, 1], weight: 1, indoor: false, covered: true, roles: { '*': 'I' }, tags: ['tunnel', 'station'], note: steam ? STEAM_NOTES['binario-stazione'] : 'binario della stazione col ciglio della banchina', build: stationTrack(look) });
    const seenP = new Set<string>();
    for (const a of kinds) for (const b of kinds) for (const c of kinds) for (const d of kinds) {
      const k = [a, b, c, d];
      if (k.filter((x) => x === 'd').length > 1 || k.filter((x) => x === 'o').length < 1) continue;
      const key = canonical(k);
      if (seenP.has(key)) continue;
      seenP.add(key);
      B.push({ name: `banchina-${key}`, family: 'room', size: [1, 1, 1], weight: 1, indoor: false, covered: true, roles: { '*': 'P' }, tags: ['platform', 'station'], note: steam ? STEAM_NOTES.banchina : 'banchina della stazione, a piastrelle', build: platform(k, look) });
    }
  }
  // The stairs in segments: the walk of the kernel climbs the flights; the shaft joins the segments of one stair.
  const walk: Array<[string, string]> = [['0,0,0', '0,1,0']];
  if (has.cellar) B.push({ name: 'scala-cantina', family: 'core', size: [1, 2, 1], weight: 1, indoor: true, covered: true, shaft: { top: true }, roles: { '0,0,0': 'q', '0,1,0': 'Q' }, walk, tags: ['stair', 'stairwell', 'cellar'], note: 'piede della tromba delle scale, in cantina', build: stair('foot', { door: true }) });
  if (has.sewer) B.push({ name: 'scala-servizio', family: 'core', size: [1, 2, 1], weight: 1, indoor: false, covered: true, shaft: { top: true }, roles: { '0,0,0': 's', '0,1,0': 'Z' }, walk, tags: ['stair', 'sewer'], note: 'scala di servizio della fogna, dalla strada', build: stair('foot', { door: true }) });
  if (has.metro) {
    B.push({ name: 'scala-metro-fondo', family: 'core', size: [1, 2, 1], weight: 1, indoor: false, covered: true, shaft: { top: true }, roles: { '0,0,0': 'p', '0,1,0': 'X' }, walk, tags: ['stair', 'station'], note: steam ? 'scala della stazione del vapore, sulla banchina' : 'scala della metropolitana, sulla banchina', build: stair('foot', { rise: PLATFORM, door: true }) });
    B.push({ name: 'scala-metro-mezzo', family: 'core', size: [1, 2, 1], weight: 1, indoor: false, covered: true, shaft: { top: true, bottom: true }, roles: { '0,0,0': 'k', '0,1,0': 'K' }, walk, tags: ['stair', 'station'], note: steam ? 'scala della stazione del vapore, sotto la bocca' : 'scala della metropolitana, sotto la bocca', build: stair('pass', { door: false }) });
  }
  // The cells of a dungeon (T837), last of all: only a building that asks them has them under it (`TypologySpec.cellar`), the cellars of every other
  // are drawn among the bricks of before.
  if (has.cells) {
    const seen = new Set<string>();
    for (const a of kinds) for (const b of kinds) for (const c of kinds) for (const d of kinds) {
      const k = [a, b, c, d];
      const key = canonical(k);
      if (seen.has(key)) continue;
      seen.add(key);
      if (k.filter((x) => x === 'd').length > 1) continue;
      B.push({ name: `segreta-${key}`, family: 'room', size: [1, 1, 1], weight: 1, indoor: true, covered: true, roles: { '*': 'C' }, tags: ['room', 'cellar', 'cell', ...(k.includes('d') ? ['door'] : [])], note: 'segreta di pietra con le celle e le sbarre di ferro', build: dungeon(k) });
    }
  }
  return B;
}
