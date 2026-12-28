// The builders of the structural sets of the seed (T591, ADR-0295; docs/design/strutture-modulari.md § 11 M1, § 14). They are the bricks of
// the fifth trial (lab/strutture-modulari/coerenti/tasselli.ts, T568), which were T543's without windows nor decoration, written here as
// parametric TypeScript once: `seme.ts` turns every brick into a MarkovJunior program of boxes (rule 11) and writes the module of a
// setting into universe/modules/bricks.<setting>/. The kernel never imports this file: it reads the programs, runs them, and reads the faces
// from the voxels (src/kernel/bricks.ts).
//
// What T591 adds to the fifth trial: every brick says what it is (`tags`) and the props it carries (`props`, by their letters: the kernel
// finds them in the voxels, so the Scenografo and whoever comes after know what stands there and may replace it with a model of the library,
// M5); the bays where nobody stands (`void`, the well of a stair); the mezzanine (a room two storeys high with a gallery reached by its own
// stair, metal in the steampunk set, wood in aurora, concrete in neapolis); the fire escape of the steampunk set (an outdoor stair of dark
// iron in place of the medieval «profferlo»).

export const C = 32;
export const H = 32;

/** A block of voxels of letters, x fastest, then y, then z from the bottom ('.' or 0 the air). */
export class Block {
  readonly cells: string[];
  constructor(readonly X: number, readonly Y: number, readonly Z: number) {
    this.cells = new Array(X * Y * Z).fill('.');
  }
  get(x: number, y: number, z: number): string {
    return this.cells[x + y * this.X + z * this.X * this.Y];
  }
  set(x: number, y: number, z: number, ch: string): void {
    if (x < 0 || y < 0 || z < 0 || x >= this.X || y >= this.Y || z >= this.Z) return;
    this.cells[x + y * this.X + z * this.X * this.Y] = ch;
  }
  fill(x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, ch: string): void {
    for (let z = Math.max(0, z0); z <= Math.min(this.Z - 1, z1); z++)
      for (let y = Math.max(0, y0); y <= Math.min(this.Y - 1, y1); y++) for (let x = Math.max(0, x0); x <= Math.min(this.X - 1, x1); x++) this.cells[x + y * this.X + z * this.X * this.Y] = ch;
  }
}

/** The sides as the solver's directions: +x, +y, -x, -y. */
export type Side = 0 | 1 | 2 | 3;
export const PX: Side = 0, PY: Side = 1, NX: Side = 2, NY: Side = 3;

export type Family = 'street' | 'yard' | 'portico' | 'room' | 'corridor' | 'stair' | 'core' | 'turret' | 'roof' | 'bridge' | 'xstair' | 'air';

/** A brick as the module says it (src/kernel/bricks.ts, `BrickSpec`), with the builder of its voxels. */
export interface ToolBrick {
  name: string;
  family: Family;
  size: [number, number, number];
  weight: number;
  indoor: boolean;
  covered: boolean;
  spans?: boolean;
  shaft?: { top?: boolean; bottom?: boolean };
  roles: Record<string, string>;
  walk?: Array<[string, string]>;
  void?: string[];
  tags: string[];
  props?: Array<{ kind: string; letters: string }>;
  /** What it says in the world's language (the module's own notes, for whoever reads the set). */
  note: string;
  build: () => Block;
}

/** The letters of the structure (T568's), what each is called and which part of a building's palette repaints it. */
export const LETTERS: Record<string, { name: string; own?: string; color: string }> = {
  W: { name: 'muro', own: 'wall', color: 'cbbfae' },
  T: { name: 'muro della scala', own: 'core', color: 'c9a86a' },
  F: { name: 'solaio', own: 'slab', color: 'a89880' },
  C: { name: 'cornice', own: 'trim', color: 'e6cf96' },
  R: { name: 'lastrico', own: 'terrace', color: 'cbbfae' },
  N: { name: 'telaio', own: 'frame', color: '2e2a26' },
  k: { name: 'gradino', own: 'tread', color: '6e6a64' },
  Q: { name: 'pilastro', own: 'pillar', color: '6e6a64' },
  r: { name: 'strada', color: '8e8a84' },
  c: { name: 'cortile', color: '9a948a' },
  l: { name: 'vialetto', color: 'a59e90' },
  g: { name: 'prato', color: '6f9a4a' },
  f: { name: 'recinto', color: '3a3a3a' },
  L: { name: 'vetro', color: '4f7fa8' },
  Y: { name: 'ringhiera', color: '2a2a2a' },
  A: { name: 'antenna', color: 'e8e8e8' },
  p: { name: 'panni stesi', color: 'd8443a' },
  q: { name: 'panni bianchi', color: 'f4f1e8' },
  h: { name: 'chioma', color: '3f7a3a' },
  n: { name: 'tronco', color: '6b4a2e' },
  e: { name: 'lampione', color: 'f6d878' },
  S: { name: 'pietra', color: 'b8ad98' },
  m: { name: 'maiolica', color: '3a7ab8' },
  w: { name: 'legno', color: '8a5a32' },
  v: { name: 'fiori', color: 'b0407a' },
  X: { name: 'cotto', color: 'c0683e' },
  J: { name: 'metallo', color: '4a4a4a' },
  U: { name: 'pannello', color: '5b8aa0' },
};

const onSide = (b: Block, side: Side) => (u: number, v: number, z: number, ch: string) => {
  const [x, y] = side === NY ? [u, v] : side === PY ? [C - 1 - u, C - 1 - v] : side === NX ? [v, C - 1 - u] : [C - 1 - v, u];
  b.set(x, y, z, ch);
};
const bay = () => new Block(C, C, H);

function wall(b: Block, side: Side, kind: 'blind' | 'door' | 'portone'): void {
  const put = onSide(b, side);
  for (let z = 2; z < H; z++) for (let u = 0; u < C; u++) for (let v = 0; v < 2; v++) put(u, v, z, 'W');
  if (kind === 'blind') return;
  // A door as wide as the portone (T710): 14 voxels, so a person of the world (`PERSON_R`, 0,7 tiles) goes through; the portone is taller.
  const [u0, u1, top] = kind === 'portone' ? [9, 22, 28] : [9, 22, 27];
  for (let z = 2; z < 2 + top; z++) for (let u = u0; u <= u1; u++) for (let v = 0; v < 2; v++) put(u, v, z, '.');
  for (let z = 2; z <= 2 + top; z++) for (const u of [u0 - 1, u1 + 1]) put(u, 0, z, 'N');
  for (let u = u0 - 1; u <= u1 + 1; u++) put(u, 0, 2 + top, 'N');
}

function parapet(b: Block, side: Side): void {
  const put = onSide(b, side);
  for (let u = 0; u < C; u++) for (let v = 0; v < 2; v++) for (let z = 2; z < 8; z++) put(u, v, z, z === 7 ? 'C' : 'W');
}

/**
 * The iron railing of a terrace (T616, the author's «terrazzino in metallo» of the steampunk): posts every four voxels and a rail at the knee,
 * the handrail of brass on top (`A`, a colour of the set's own, never a typology's). As high as the parapet, so the face reads the same
 * (`R`: nobody passes it).
 */
function railing(b: Block, side: Side): void {
  const put = onSide(b, side);
  for (let u = 0; u < C; u++)
    for (let z = 2; z < 8; z++) {
      if (z === 7) put(u, 0, z, 'A'), put(u, 1, z, 'A');
      else if (u % 4 === 1 || u === C - 1 || z === 4) put(u, 0, z, 'Y');
    }
}

function corridorEnd(b: Block, side: Side): void {
  const put = onSide(b, side);
  // The opening of a corridor's end as wide as a door (T710: 14 voxels, a person of the world goes through).
  for (let z = 2; z < H; z++) for (let u = 0; u < C; u++) for (let v = 0; v < 2; v++) if (u < 9 || u > 22 || z >= 29) put(u, v, z, 'W');
}

function room(walls: Partial<Record<Side, 'blind' | 'door' | 'portone'>>, extra?: (b: Block) => void): () => Block {
  return () => {
    const b = bay();
    b.fill(0, C - 1, 0, C - 1, 0, 1, 'F');
    for (const [s, kind] of Object.entries(walls)) wall(b, Number(s) as Side, kind!);
    extra?.(b);
    return b;
  };
}

function corridor(walls: Side[], ends: Side[], doors: Side[] = []): () => Block {
  return () => {
    const b = bay();
    b.fill(0, C - 1, 0, C - 1, 0, 1, 'F');
    for (const s of walls) wall(b, s, 'blind');
    for (const s of doors) wall(b, s, 'door');
    for (const s of ends) corridorEnd(b, s);
    return b;
  };
}

type RoofThing = 'antenna' | 'laundry' | 'tank' | 'pergola' | 'skylight' | 'solar' | 'plants' | 'boiler' | 'vane' | 'stack';
/** What a roof thing is as a prop (its kind for the library, its letters in the voxels); the iron stack is structure, no prop. */
const ROOF_PROPS: Record<RoofThing, { kind: string; letters: string } | undefined> = {
  antenna: { kind: 'antenna', letters: 'A' },
  laundry: { kind: 'laundry', letters: 'npq' },
  tank: { kind: 'tank', letters: 'TJ' },
  pergola: { kind: 'pergola', letters: 'wv' },
  skylight: { kind: 'skylight', letters: 'CL' },
  solar: { kind: 'solar-panel', letters: 'JU' },
  plants: { kind: 'planter', letters: 'Xh' },
  boiler: { kind: 'tank', letters: 'UJ' },
  vane: { kind: 'antenna', letters: 'A' },
  stack: undefined,
};

function roof(edges: Side[], thing?: RoofThing, edge: 'wall' | 'iron' = 'wall'): () => Block {
  return () => {
    const b = bay();
    b.fill(0, C - 1, 0, C - 1, 0, 1, 'R');
    for (const s of edges) (edge === 'iron' ? railing : parapet)(b, s);
    if (thing === 'antenna') b.fill(22, 23, 22, 23, 2, 22, 'A'), b.fill(17, 27, 22, 23, 20, 20, 'A'), b.fill(22, 23, 17, 27, 16, 16, 'A');
    if (thing === 'laundry') {
      for (const x of [3, 28]) b.fill(x, x, 4, 4, 2, 29, 'n');
      for (let x = 4; x < 28; x += 2) b.set(x, 4, 28, x % 4 === 0 ? 'p' : 'q'), b.set(x, 4, 27, x % 4 === 0 ? 'p' : 'q');
    }
    if (thing === 'tank') b.fill(10, 21, 10, 21, 2, 3, 'T'), b.fill(11, 20, 11, 20, 4, 13, 'J');
    if (thing === 'pergola') {
      for (const [x, y] of [[5, 5], [5, 25], [25, 5], [25, 25]]) b.fill(x, x + 1, y, y + 1, 2, 26, 'w');
      for (let y = 5; y <= 26; y += 3) b.fill(5, 26, y, y, 27, 27, 'w');
      for (let x = 6; x < 26; x += 2) b.set(x, 12 + (x % 5), 28, 'v');
    }
    if (thing === 'skylight') b.fill(9, 22, 9, 22, 2, 3, 'C'), b.fill(10, 21, 10, 21, 4, 4, 'L');
    if (thing === 'solar') {
      for (const [x, y] of [[6, 8], [6, 23], [25, 8], [25, 23]]) b.fill(x, x, y, y, 2, 26, 'J');
      for (let x = 6; x < 26; x += 5) b.fill(x, x + 3, 8, 23, 27, 28, 'U');
    }
    if (thing === 'plants') for (const [x, y] of [[6, 6], [6, 22], [22, 22]]) b.fill(x, x + 3, y, y + 3, 2, 4, 'X'), b.fill(x, x + 3, y, y + 3, 5, 8, 'h');
    // The steampunk's (T616): the copper boiler on its iron saddles, the brass weather vane, the iron stack with its copper bands.
    if (thing === 'boiler') {
      for (const x of [9, 22]) b.fill(x, x + 1, 11, 20, 2, 6, 'J');
      for (let x = 7; x <= 24; x++)
        for (let y = 10; y <= 21; y++)
          for (let z = 5; z <= 16; z++) if ((y - 15.5) ** 2 + (z - 10.5) ** 2 <= 30) b.set(x, y, z, x === 7 || x === 24 || x === 15 ? 'J' : 'U');
      b.fill(15, 16, 15, 16, 17, 22, 'J');
    }
    if (thing === 'vane') {
      b.fill(23, 24, 23, 24, 2, 26, 'A');
      b.fill(18, 29, 23, 24, 22, 22, 'A'), b.fill(23, 24, 18, 29, 19, 19, 'A');
      b.fill(22, 25, 22, 25, 27, 29, 'A');
    }
    if (thing === 'stack')
      for (let z = 2; z < H; z++)
        for (let y = 11; y <= 20; y++)
          for (let x = 11; x <= 20; x++) {
            const r = (x - 15.5) ** 2 + (y - 15.5) ** 2;
            const band = z <= 3 || z % 9 === 0 || z >= H - 3;
            if (r <= (band ? 20.5 : 12.5) && !(z >= H - 3 && r <= 6.5)) b.set(x, y, z, band ? 'U' : 'J');
          }
    return b;
  };
}

type GroundThing = 'lamp' | 'tree' | 'well' | 'bench' | 'grass' | 'fountain' | 'laundry' | 'bush' | 'cart';
const GROUND_PROPS: Record<GroundThing, Array<{ kind: string; letters: string }>> = {
  lamp: [{ kind: 'lamp', letters: 'Je' }],
  tree: [{ kind: 'tree', letters: 'nh' }],
  well: [{ kind: 'well', letters: 'Sw' }],
  bench: [{ kind: 'bench', letters: 'w' }],
  grass: [{ kind: 'bush', letters: 'h' }, { kind: 'flowers', letters: 'v' }],
  fountain: [{ kind: 'fountain', letters: 'Sm' }],
  laundry: [{ kind: 'laundry', letters: 'npq' }],
  bush: [{ kind: 'bush', letters: 'hv' }],
  cart: [{ kind: 'cart', letters: 'wJ' }],
};

function ground(paving: string, thing?: GroundThing): () => Block {
  return () => {
    const b = bay();
    b.fill(0, C - 1, 0, C - 1, 0, 0, paving);
    if (thing === 'lamp') b.fill(25, 26, 25, 26, 1, 26, 'J'), b.fill(23, 28, 23, 28, 27, 28, 'e');
    if (thing === 'tree') b.fill(14, 17, 14, 17, 1, 26, 'n'), b.fill(6, 25, 6, 25, 27, 31, 'h');
    if (thing === 'well') b.fill(11, 20, 11, 20, 1, 6, 'S'), b.fill(13, 18, 13, 18, 6, 6, '.'), b.fill(15, 16, 11, 11, 7, 18, 'w'), b.fill(15, 16, 20, 20, 7, 18, 'w'), b.fill(15, 16, 11, 20, 18, 18, 'w');
    if (thing === 'bench') b.fill(1, 8, 25, 28, 1, 4, 'w');
    if (thing === 'grass') b.fill(4, 27, 4, 27, 0, 0, 'g'), b.fill(8, 11, 8, 11, 1, 6, 'h'), b.fill(20, 23, 18, 21, 1, 5, 'v');
    if (thing === 'fountain') b.fill(9, 22, 9, 22, 1, 4, 'S'), b.fill(10, 21, 10, 21, 3, 4, 'm'), b.fill(15, 16, 15, 16, 5, 12, 'S');
    if (thing === 'laundry') {
      for (const x of [2, 29]) b.fill(x, x, 2, 2, 1, 30, 'n');
      for (let x = 3; x < 29; x += 2) b.set(x, 2, 29, 'q'), b.set(x, 2, 28, 'p');
    }
    if (thing === 'bush') b.fill(5, 10, 20, 25, 1, 7, 'h'), b.fill(21, 25, 6, 10, 1, 5, 'h'), b.fill(22, 24, 7, 9, 6, 6, 'v');
    if (thing === 'cart') b.fill(8, 23, 12, 19, 4, 9, 'w'), b.fill(8, 9, 10, 11, 1, 6, 'J'), b.fill(22, 23, 10, 11, 1, 6, 'J'), b.fill(8, 9, 20, 21, 1, 6, 'J'), b.fill(22, 23, 20, 21, 1, 6, 'J');
    return b;
  };
}

function garden(fenced: Side[], thing?: GroundThing): () => Block {
  return () => {
    const b = ground('g', thing)();
    for (const s of fenced) {
      const put = onSide(b, s);
      // The gate as wide as a door (T710).
      for (let u = 0; u < C; u++) if (u < 9 || u > 22) for (let z = 1; z < 7; z++) put(u, 0, z, z === 6 || u % 4 === 0 ? 'f' : u % 2 ? '.' : 'f');
    }
    return b;
  };
}

function portico(arches: boolean): () => Block {
  return () => {
    const b = ground('r')();
    for (const [x, y] of [[0, 0], [C - 3, 0], [0, C - 3], [C - 3, C - 3]]) b.fill(x, x + 2, y, y + 2, 1, H - 1, 'Q');
    if (arches)
      for (const side of [NY, PY] as Side[]) {
        const put = onSide(b, side);
        for (let u = 3; u < C - 3; u++) for (let z = 28; z < H; z++) if (z >= 28 + Math.round(3 * (1 - Math.abs(u - 15.5) / 12.5))) put(u, 0, z, 'C');
      }
    return b;
  };
}

/** The straight stair (T522, T543): inside with its walls, outside with railings (the profferlo, or the fire escape of dark iron). */
function stair(kind: 'inside' | 'outside' | 'iron'): () => Block {
  return () => {
    const b = new Block(C, 2 * C, 2 * H);
    const outdoor = kind !== 'inside';
    const [x0, x1] = outdoor ? [0, C - 1] : [2, C - 3];
    const body = kind === 'iron' ? 'J' : outdoor ? 'Q' : 'k';
    for (let y = 0; y < 2 * C; y++) {
      const top = 2 + Math.floor((y * 32) / (2 * C - 1));
      // The fire escape is a frame of iron: a tread two voxels thick on a solid flight (rule 10: the first flight never hangs over the
      // ground, T522), its posts at the railings.
      b.fill(x0, x1, y, y, 0, top - 1, body);
      if (outdoor) for (const x of [x0, x1]) b.fill(x, x, y, y, top, top + 5, 'Y');
    }
    if (outdoor) {
      // The landing at its head, at the storey's slab: two rows, so the last step onto it is of two voxels (T592: a step of three, the most
      // a body climbs at 32 a storey, would be four in a universe whose storeys are taller, D3 A).
      b.fill(x0, x1, 2 * C - 2, 2 * C - 1, 32, 33, kind === 'iron' ? 'J' : 'k');
      return b;
    }
    for (const xw of [0, C - 2]) {
      b.fill(xw, xw + 1, 0, 2 * C - 1, 0, 2 * H - 1, 'T');
      for (const z0 of [12, 12 + H]) b.fill(xw, xw + 1, 26, 37, z0, z0 + 10, '.');
    }
    b.fill(0, C - 1, 0, 1, H, 2 * H - 1, 'T');
    return b;
  };
}

/** A segment of the stair core, T543's stairwell (the «tromba delle scale» the author liked): two flights a storey round the well. */
function core(kind: 'ground' | 'storey' | 'turret' | 'top', lid = 'C'): () => Block {
  return () => {
    const L = 2 * C;
    const b = new Block(C, L, H);
    b.fill(0, 1, 0, L - 1, 0, H - 1, 'T');
    b.fill(C - 2, C - 1, 0, L - 1, 0, H - 1, 'T');
    b.fill(0, C - 1, 0, 1, 0, H - 1, 'T');
    b.fill(0, C - 1, L - 2, L - 1, 0, H - 1, 'T');
    b.fill(0, 1, 30, 33, 12, 24, '.');
    b.fill(C - 2, C - 1, 30, 33, 12, 24, '.');
    b.fill(14, 17, L - 2, L - 1, 12, 24, '.');
    // The door of the landing as wide as a room's (T710: 14 voxels, a person of the world goes through).
    b.fill(9, 22, 0, 1, 2, 28, '.');
    for (const x of [8, 23]) b.fill(x, x, 0, 0, 2, 29, 'N');
    b.fill(8, 23, 0, 0, 29, 29, 'N');
    b.fill(2, C - 3, 2, 13, 0, 1, 'k');
    if (kind !== 'ground') b.fill(17, C - 3, 14, 15, 0, 1, 'k'), b.fill(17, C - 3, 16, 17, 0, 0, 'k');
    if (kind === 'turret' || kind === 'top') {
      b.fill(2, 14, 14, 14, 2, 7, 'Y');
      b.fill(15, 16, 14, 49, 0, 7, 'T');
      b.fill(0, C - 1, 0, L - 1, H - 2, H - 1, kind === 'turret' ? lid : 'F');
      return b;
    }
    b.fill(15, 16, 14, 49, 0, H - 1, 'T');
    for (let y = 14; y <= 49; y++) {
      const up = 2 + Math.round((16 * (y - 14)) / 35);
      b.fill(2, 14, y, y, kind === 'ground' ? 0 : up - 2, up - 1, 'k');
      const back = 18 + Math.round((16 * (49 - y)) / 35);
      b.fill(17, C - 3, y, y, back - 2, Math.min(H - 1, back - 1), 'k');
    }
    b.fill(2, C - 3, 50, L - 3, 16, 17, 'k');
    return b;
  };
}

/** The winding stair of a tower (T837): the radius of its newel, the thickness of its treads, the first row of the stair behind the landing. */
export const WINDING = { newel: 4, tread: 3, back: 16 } as const;

/**
 * A segment of the winding stair of a tower, one bay a side (T837; the fort's towers are two tiles across, as a bay is): the front half of the
 * bay is the landing of the storey, from a flank to the other, so a walk on the walls passes the tower and the stair is entered from any of
 * three sides; behind it the stair turns half round its newel, a storey a half turn (32 voxels), and comes out on the other half of the landing
 * above: going up one leaves the landing at +x and comes back at -x. Its height at a point is a function of the angle alone, so every line from
 * the newel is level and two voxels side by side are never more than a step apart (the kernel's walk climbs it); a storey over it leaves a
 * body its height. Under the ground's treads, where they are high enough that no foot on them is nearer to the floor below, there is a closet nobody
 * enters, shut by a wall on the landing's side: hollow and with its floor, so that a tower cut over the head of who stands in it shows stone and not the
 * grass through it. The top is a platform open to the sky round the well of the stair, with its
 * parapet: the lookout of the tower. Its door is the set's (the front as written, the flanks composed by the kernel, planfabric.ts).
 */
function winding(kind: 'ground' | 'storey' | 'top'): () => Block {
  return () => {
    const b = bay();
    const { newel, tread, back } = WINDING;
    const top = kind === 'top';
    // The walls of the tower, in the colour of the stair core's; over the platform a parapet, its cap the trim.
    const wallTop = top ? 7 : H - 1;
    for (let z = 0; z <= wallTop; z++) {
      const ch = top && z === wallTop ? 'C' : 'T';
      b.fill(0, 1, 0, C - 1, z, z, ch), b.fill(C - 2, C - 1, 0, C - 1, z, z, ch), b.fill(0, C - 1, 0, 1, z, z, ch), b.fill(0, C - 1, C - 2, C - 1, z, z, ch);
    }
    // The landing, or the platform.
    b.fill(2, C - 3, 2, back - 1, 0, 1, top ? 'R' : 'k');
    /** The height of the flight at a column behind the landing. */
    const height = (x: number, y: number) => 2 + Math.round((H * Math.atan2(y - (back - 0.5), x - (C - 1) / 2)) / Math.PI);
    // The kernel stands a body on the floor of a column nearest to its feet: the closet only where that is the flight for whoever has the column under them.
    const closet = (x: number, y: number) => {
      if (y < back + 2) return false;
      for (let q = Math.max(back, y - 5); q <= Math.min(C - 3, y + 5); q++) for (let p = Math.max(2, x - 5); p <= Math.min(C - 3, x + 5); p++) if (Math.abs(height(x, y) - height(p, q)) + 3 >= height(p, q)) return false;
      return true;
    };
    for (let y = back; y <= C - 3; y++)
      for (let x = 2; x <= C - 3; x++) {
        const dx = x - (C - 1) / 2, dy = y - (back - 0.5);
        if (Math.hypot(dx, dy) < newel) {
          b.fill(x, x, y, y, 0, top ? 7 : H - 1, 'T');
          continue;
        }
        const up = height(x, y);
        if (!top) b.fill(x, x, y, y, kind === 'ground' && !closet(x, y) ? 0 : up - tread, Math.min(H - 1, up - 1), 'k');
        if (kind === 'ground') b.fill(x, x, y, y, 0, 1, 'k');
        // The end of the flight that comes up from the storey below, past its slab.
        if (kind !== 'ground' && up - H > 0) b.fill(x, x, y, y, Math.max(0, up - H - tread), up - H - 1, 'k');
      }
    // The railing round the well, from the newel to the wall: the stair comes up on the other side of it.
    if (top) b.fill((C >> 1) - newel, C - 3, back - 1, back - 1, 2, 7, 'Y');
    if (!top) {
      b.fill(9, 22, 0, 1, 2, 28, '.');
      for (const x of [8, 23]) b.fill(x, x, 0, 0, 2, 29, 'N');
      b.fill(8, 23, 0, 0, 29, 29, 'N');
    }
    return b;
  };
}

/**
 * The gate through a building (T837), a bay wide and two storeys high, as the fort's is: a covered passage between two blind walls, a round arch at each
 * of its ends, and behind the first the grating of iron, drawn up over the head of who passes, its teeth down.
 */
function gate(paving: string): () => Block {
  return () => {
    const b = new Block(C, C, 2 * H);
    b.fill(0, C - 1, 0, C - 1, 0, 0, paving);
    for (const x of [0, C - 2]) b.fill(x, x + 1, 0, C - 1, 1, 2 * H - 1, 'W');
    // The arch: straight jambs to its springing, then a half round; its ring of the trim.
    const R = 12, spring = H;
    const crown = (x: number) => {
      const dx = Math.abs(x - (C - 1) / 2);
      return dx >= R ? 0 : spring + Math.round(Math.sqrt(R * R - dx * dx));
    };
    for (const [y0, y1] of [[0, 1], [C - 2, C - 1]])
      for (let x = 2; x < C - 2; x++) {
        const c = crown(x);
        for (let z = 1; z < 2 * H; z++) if (z > c) b.fill(x, x, y0, y1, z, z, (c > 0 && z <= c + 2) || (c === 0 && x > 2 && x < C - 3 && z <= spring) ? 'C' : 'W');
      }
    // The grating: bars every four voxels, a rail every five, the teeth of the bars a voxel under the last.
    for (let x = 4; x < C - 4; x++)
      for (let z = 29; z <= spring + R + 1; z++) if (x % 4 === 1 || (z > 29 && (z - 30) % 5 === 0)) b.set(x, 2, z, 'J');
    return b;
  };
}

/**
 * The mezzanine (T591, the author's «soppalco»): 2 × 1 bays and two storeys, a room the height of both with a gallery over the bay at +x,
 * reached by a straight stair along the -y wall (a voxel up every two, solid under it, as the stair of T522 the kernel's walk climbs). Walls
 * on -x, -y, +x and above the ground storey on +y; the room goes on at +y on the ground storey (an open side inside). The gallery is `deck`:
 * iron in the steampunk set, wood in aurora, the slab in neapolis; a railing on its edge over the room.
 */
function mezzanine(deck: string): () => Block {
  return () => {
    const X = 2 * C, Y = C, Z = 2 * H;
    const b = new Block(X, Y, Z);
    b.fill(0, X - 1, 0, Y - 1, 0, 1, 'F');
    b.fill(0, X - 1, 0, 1, 2, Z - 1, 'W');
    b.fill(0, 1, 0, Y - 1, 2, Z - 1, 'W');
    b.fill(X - 2, X - 1, 0, Y - 1, 2, Z - 1, 'W');
    b.fill(0, X - 1, Y - 2, Y - 1, H, Z - 1, 'W');
    // The stair: 12 wide against the -y wall, its foot on the floor at x 10 (a body walks onto a flight along it, never from its side: the
    // kernel's walk found it, T591), up to 34 at x 53, a voxel up at most for one along; solid under it.
    const foot = 10, head = X - 11;
    for (let x = foot; x <= head; x++) {
      const top = 2 + Math.floor(((x - foot) * 32) / (head - foot));
      b.fill(x, x, 2, 13, 0, top - 1, 'k');
    }
    // The landing at the head of the flight and the gallery over the bay at +x, both at the storey's slab (nothing over the flight: a body
    // on it keeps its head clear); a railing toward the room and along the flight.
    b.fill(head + 1, X - 3, 2, 13, H, H + 1, deck);
    b.fill(head + 1, X - 3, 2, 13, 0, H - 1, 'k');
    b.fill(C + 8, X - 3, 14, Y - 3, H, H + 1, deck);
    b.fill(C + 8, C + 8, 14, Y - 3, H + 2, H + 7, 'Y');
    b.fill(C + 8, head, 14, 14, H + 2, H + 7, 'Y');
    return b;
  };
}

function bridge(): () => Block {
  return () => {
    const b = bay();
    b.fill(0, C - 1, 0, C - 1, 0, 1, 'F');
    for (const s of [PX, NX] as Side[]) {
      const put = onSide(b, s);
      for (let u = 0; u < C; u++) for (let z = 2; z < 8; z++) put(u, 0, z, z === 7 ? 'C' : 'Y');
    }
    b.fill(0, 2, 0, C - 1, 0, 0, 'C');
    b.fill(C - 3, C - 1, 0, C - 1, 0, 0, 'C');
    return b;
  };
}

/**
 * The bridge of wrought iron (T616, the author's «ponti ad arco in ferro battuto» of the steampunk): a deck of iron plates, its railings, and
 * over each railing an arch of brass that rises from the two ends to the middle with its hangers (a through arch). The ends stay open at the
 * deck's height, so a body crosses from a terrace to the other (rule 10, the kernel's walk); the railings are as high as a parapet.
 */
function ironBridge(): () => Block {
  return () => {
    const b = bay();
    b.fill(0, C - 1, 0, C - 1, 0, 1, 'J');
    for (const s of [PX, NX] as Side[]) {
      const put = onSide(b, s);
      for (let u = 0; u < C; u++) {
        const top = 3 + Math.round(11 * Math.sin((Math.PI * (u + 0.5)) / C));
        for (let z = 2; z <= top + 1; z++) {
          const arch = z >= top;
          if (arch || z === 4 || z === 7 || u % 4 === 1) put(u, 0, z, arch || z === 7 ? 'A' : 'Y');
        }
        put(u, 1, 7, 'A');
      }
    }
    return b;
  };
}

/** What a setting puts on its ground and its terraces, its gallery and its outdoor stair. */
export interface GroundKit {
  street: 'r' | 'l';
  streetThings: Array<[GroundThing, number]>;
  yardThings: Array<[GroundThing, number]>;
  gardenThings: Array<[GroundThing, number]>;
  roofThings: Array<[RoofThing, number]>;
  /** The deck of the mezzanine's gallery. */
  deck: string;
  /** The outdoor stair: the stone flight of a profferlo, or the fire escape of dark iron. */
  outdoorStair: 'outside' | 'iron';
  /**
   * How often the wave takes the mezzanine, the straight stair inside and the outdoor stair (T593, the author's 29/11: in aurora and in the
   * steampunk the stairs inside rather than out, the outdoor ones rare; the steampunk's mezzanines of metal). The outdoor stairs of aurora and
   * the steampunk are the massing's (a profferlo, a fire escape against a building with a door at its head), not the wave's in a yard.
   */
  weights: { mezzanine: number; stair: number; outdoorStair: number };
  /**
   * Where the outdoor stair stands (T594, M4; the author's of 29/11: too many outdoor stairs in aurora and in the steampunk): `massing` only
   * where the massing puts one (its foot `x`, its head `u` against the house, the door at its head asked by the masks); `anywhere` also in a
   * yard and on a terrace, where the wave wants it (T543's neapolis).
   */
  stairs: 'massing' | 'anywhere';
  /**
   * The rooms of the narrow houses (T616, the steampunk's row houses two bays wide): a room with a door and two walls (the bay before the
   * landing of the core, at a corner of the house), between two walls (beside the core, between the party walls), at the end of them, and the
   * narrow entrance. Without them a house two bays wide has no room the wave can put before its core.
   */
  narrow?: boolean;
  /** The edge of a terrace (T616): the parapet of masonry, or the iron railing of the steampunk's «terrazzino in metallo», whose turret has
   *  its lid of the terrace's iron (`R`) instead of the trim's (`C`). */
  edge?: 'wall' | 'iron';
  /** The bridge between two terraces (T616): T543's slab, or the arch of wrought iron of the steampunk. */
  bridge?: 'slab' | 'iron';
  /** The bricks of walls and towers (T837): the winding stair in a bay (its foot, its storeys, its lookout) and the gate through a building; in every setting since T846 (the great works the Council writes). */
  walls?: boolean;
}

export type Setting = 'neapolis' | 'aurora' | 'steampunk';

export const KITS: Record<Setting, GroundKit> = {
  neapolis: { street: 'r', streetThings: [['lamp', 0.5], ['bench', 0.3]], yardThings: [['tree', 0.6], ['well', 0.5], ['laundry', 0.4]], gardenThings: [['tree', 0.8], ['fountain', 0.3], ['bush', 0.6]], roofThings: [['antenna', 0.5], ['laundry', 0.6], ['tank', 0.6], ['skylight', 0.3], ['plants', 0.4], ['pergola', 0.3], ['solar', 0.2]], deck: 'F', outdoorStair: 'outside', weights: { mezzanine: 0.4, stair: 0.3, outdoorStair: 0.03 }, stairs: 'anywhere', walls: true },
  aurora: { street: 'l', streetThings: [['cart', 0.15], ['well', 0.1]], yardThings: [['tree', 0.6], ['well', 0.4], ['laundry', 0.3]], gardenThings: [['tree', 1], ['bush', 0.8], ['grass', 0.6], ['well', 0.2]], roofThings: [], deck: 'w', outdoorStair: 'outside', weights: { mezzanine: 0.4, stair: 0.6, outdoorStair: 0.002 }, stairs: 'massing', walls: true },
  // The Victorian London of the steampunk (T616, the author's 29/11 and 30/11): the narrow houses of the rows, the terraces with their iron
  // railings, the bridges of wrought iron, the copper boilers, the iron stacks and the weather vanes on the roofs, the gas lamps on the streets.
  steampunk: { street: 'r', streetThings: [['lamp', 0.8], ['cart', 0.2]], yardThings: [['laundry', 0.3], ['tree', 0.2], ['well', 0.2]], gardenThings: [['tree', 0.6], ['bush', 0.5]], roofThings: [['boiler', 0.6], ['stack', 0.5], ['vane', 0.3]], deck: 'J', outdoorStair: 'iron', weights: { mezzanine: 0.6, stair: 0.6, outdoorStair: 0.002 }, stairs: 'massing', narrow: true, edge: 'iron', bridge: 'iron', walls: true },
};

/** The structural set of a setting (T568's, with the tags, the props, the mezzanine and the fire escape). */
export function structuralSet(kit: GroundKit): ToolBrick[] {
  const B: ToolBrick[] = [];
  const all = (letters: string) => ({ '*': letters });
  const add = (name: string, family: Family, weight: number, build: () => Block, more: Partial<ToolBrick> & { tags: string[]; note: string }) =>
    B.push({ name, family, size: [1, 1, 1], weight, indoor: false, covered: false, roles: all(''), build, ...more });
  const street = kit.street === 'l' ? 'lane' : 'street';
  add('strada', 'street', 3, ground(kit.street), { roles: all('SY'), tags: [street], note: kit.street === 'l' ? 'vialetto di terra battuta' : 'strada lastricata' });
  for (const [t, w] of kit.streetThings) if (w > 0) add(`strada-${t}`, 'street', w, ground(kit.street, t), { roles: all('S'), tags: [street], props: GROUND_PROPS[t], note: `${kit.street === 'l' ? 'vialetto' : 'strada'} con ${t}` });
  add('cortile', 'yard', 2, ground('c'), { roles: all('Y'), tags: ['yard'], note: 'cortile' });
  for (const [t, w] of kit.yardThings) if (w > 0) add(`cortile-${t}`, 'yard', w, ground('c', t), { roles: all('Y'), tags: ['yard'], props: GROUND_PROPS[t], note: `cortile con ${t}` });
  add('giardino', 'yard', 2, garden([]), { roles: all('G'), tags: ['garden'], note: 'giardino' });
  for (const [t, w] of kit.gardenThings) add(`giardino-${t}`, 'yard', w, garden([], t), { roles: all('G'), tags: ['garden'], props: GROUND_PROPS[t], note: `giardino con ${t}` });
  add('giardino-recinto', 'yard', 1.2, garden([NY]), { roles: all('G'), tags: ['garden', 'fence'], note: 'giardino col recinto e il cancello' });
  add('giardino-recinto-angolo', 'yard', 1, garden([NY, PX]), { roles: all('G'), tags: ['garden', 'fence'], note: "giardino d'angolo col recinto" });
  add('giardino-recinto-albero', 'yard', 0.6, garden([NY], 'tree'), { roles: all('G'), tags: ['garden', 'fence'], props: GROUND_PROPS.tree, note: "giardino col recinto e un albero" });
  add('portico', 'portico', 1, portico(false), { roles: all('P'), covered: true, tags: ['portico'], note: 'portico' });
  add('portico-archi', 'portico', 1, portico(true), { roles: all('P'), covered: true, tags: ['portico'], note: 'portico ad archi' });
  const R = { indoor: true, covered: true, roles: all('HB') };
  const down = { ...R, roles: all('H') };
  add('sala', 'room', 2, room({}), { ...R, tags: ['room'], note: 'mezzo di una stanza' });
  add('sala-pilastro', 'room', 0.3, room({}, (b) => b.fill(14, 17, 14, 17, 2, H - 1, 'Q')), { ...R, tags: ['room'], note: 'mezzo di una stanza col pilastro' });
  add('stanza', 'room', 4.5, room({ [NY]: 'blind' }), { ...R, tags: ['room'], note: 'stanza lungo un muro' });
  add('angolo', 'room', 3.8, room({ [NY]: 'blind', [PX]: 'blind' }), { ...R, tags: ['room'], note: "angolo d'una stanza" });
  add('ingresso', 'room', 1, room({ [NY]: 'portone' }), { ...down, tags: ['room', 'entrance'], note: 'stanza col portone' });
  add('ingresso-angolo', 'room', 0.8, room({ [NY]: 'portone', [PX]: 'blind' }), { ...down, tags: ['room', 'entrance'], note: "angolo col portone" });
  add('porta', 'room', 2, room({ [NY]: 'door' }), { ...R, tags: ['room', 'door'], note: 'stanza con la porta' });
  add('porta-angolo', 'room', 2.5, room({ [NY]: 'door', [PX]: 'blind' }), { ...R, tags: ['room', 'door'], note: "angolo con la porta" });
  if (kit.narrow) {
    // The narrow houses of a row (T616): the bay before the landing at a corner of the house, the rooms between the party walls.
    add('porta-testa', 'room', 1.2, room({ [NY]: 'door', [PX]: 'blind', [PY]: 'blind' }), { ...R, tags: ['room', 'door'], note: 'testa di una casa stretta con la porta' });
    add('stanza-stretta', 'room', 1, room({ [PX]: 'blind', [NX]: 'blind' }), { ...R, tags: ['room'], note: 'stanza stretta fra due muri' });
    add('stanza-fondo', 'room', 0.8, room({ [PX]: 'blind', [NX]: 'blind', [PY]: 'blind' }), { ...R, tags: ['room'], note: 'fondo di una casa stretta' });
    add('ingresso-stretto', 'room', 0.6, room({ [NY]: 'portone', [PX]: 'blind', [NX]: 'blind' }), { ...down, tags: ['room', 'entrance'], note: 'ingresso di una casa stretta' });
  }
  const Co = { indoor: true, covered: true, roles: all('HB') };
  add('corridoio', 'corridor', 0.6, corridor([PX, NX], [PY, NY]), { ...Co, tags: ['corridor'], note: 'corridoio' });
  add('corridoio-curva', 'corridor', 0.5, corridor([PX, NY], [PY, NX]), { ...Co, tags: ['corridor'], note: 'corridoio che gira' });
  add('corridoio-t', 'corridor', 0.4, corridor([NY], [PX, PY, NX]), { ...Co, tags: ['corridor'], note: 'corridoio a T' });
  add('corridoio-croce', 'corridor', 0.2, corridor([], [PX, PY, NX, NY]), { ...Co, tags: ['corridor'], note: 'incrocio di corridoi' });
  add('corridoio-porta', 'corridor', 0.5, corridor([NX], [PY, NY], [PX]), { ...Co, tags: ['corridor', 'door'], note: 'corridoio con una porta' });
  add('corridoio-fondo', 'corridor', 0.2, corridor([PX, NX, NY], [PY]), { ...Co, tags: ['corridor'], note: 'fondo di un corridoio' });
  B.push({ name: 'soppalco', family: 'room', size: [2, 1, 2], weight: kit.weights.mezzanine, indoor: true, covered: true, roles: { '0,0,0': 'HB', '1,0,0': 'HB', '0,0,1': 'B', '1,0,1': 'B' }, walk: [['0,0,0', '1,0,0'], ['1,0,0', '1,0,1'], ['0,0,0', '1,0,1']], void: ['0,0,1'], tags: ['room', 'mezzanine', 'stair'], note: 'stanza alta due piani col soppalco e la sua scala', build: mezzanine(kit.deck) });
  B.push({ name: 'scala', family: 'stair', size: [1, 2, 2], weight: kit.weights.stair, indoor: true, covered: true, roles: { '0,0,0': 'HB', '0,1,0': 'HB', '0,0,1': 'B', '0,1,1': 'B' }, walk: [['0,0,0', '0,1,0'], ['0,1,0', '0,1,1']], void: ['0,0,1'], tags: ['stair'], note: 'scala interna dritta', build: stair('inside') });
  const escape = kit.outdoorStair === 'iron';
  const onMassing = kit.stairs === 'massing';
  B.push({ name: escape ? 'scala-emergenza' : 'scala-esterna', family: 'xstair', size: [1, 2, 2], weight: kit.weights.outdoorStair, indoor: false, covered: false, roles: { '0,0,0': onMassing ? 'x' : 'YRx', '0,1,0': onMassing ? 'u' : 'YRu', '0,0,1': 'Az', '0,1,1': 'AZ' }, walk: [['0,0,0', '0,1,0'], ['0,1,0', '0,1,1']], void: ['0,0,1'], tags: escape ? ['outdoor-stair', 'fire-escape'] : ['outdoor-stair'], note: escape ? "scala d'emergenza di ferro scuro" : 'scala esterna (il profferlo)', build: stair(kit.outdoorStair) });
  const shaftWalk: Array<[string, string]> = [['0,0,0', '0,1,0']];
  B.push({ name: 'nucleo-terra', family: 'core', size: [1, 2, 1], weight: 1, indoor: true, covered: true, shaft: { top: true }, roles: { '0,0,0': 'q', '0,1,0': 'Q' }, walk: shaftWalk, tags: ['stairwell'], note: 'tromba delle scale, pian terreno', build: core('ground') });
  B.push({ name: 'nucleo-piano', family: 'core', size: [1, 2, 1], weight: 1, indoor: true, covered: true, shaft: { top: true, bottom: true }, roles: { '0,0,0': 'k', '0,1,0': 'K' }, walk: shaftWalk, tags: ['stairwell'], note: 'tromba delle scale, un piano', build: core('storey') });
  B.push({ name: 'torrino', family: 'turret', size: [1, 2, 1], weight: 1, indoor: true, covered: false, shaft: { bottom: true }, roles: { '0,0,0': 'T', '0,1,0': 'V' }, walk: shaftWalk, void: ['0,1,0'], tags: ['stairwell', 'turret'], note: 'torrino della scala sul terrazzo', build: core('turret', kit.edge === 'iron' ? 'R' : 'C') });
  B.push({ name: 'nucleo-cima', family: 'turret', size: [1, 2, 1], weight: 1, indoor: true, covered: true, shaft: { bottom: true }, roles: { '0,0,0': 'j', '0,1,0': 'J' }, walk: shaftWalk, void: ['0,1,0'], tags: ['stairwell'], note: "cima della scala sotto un tetto a falde", build: core('top') });
  const Ro = { roles: all('RF'), tags: ['roof', 'terrace'] };
  const iron = kit.edge === 'iron';
  add('tetto', 'roof', 2, roof([]), { ...Ro, note: 'terrazzo' });
  add('tetto-bordo', 'roof', 1, roof([NY], undefined, kit.edge), { ...Ro, note: iron ? 'terrazzo con la ringhiera di ferro' : 'terrazzo col parapetto' });
  add('tetto-angolo', 'roof', 1, roof([NY, PX], undefined, kit.edge), { ...Ro, note: "angolo di terrazzo" });
  add('tetto-corridoio', 'roof', 0.3, roof([NY, PY], undefined, kit.edge), { ...Ro, note: 'passaggio di terrazzo' });
  add('tetto-testa', 'roof', 0.4, roof([NY, PX, PY], undefined, kit.edge), { ...Ro, note: 'testa di terrazzo' });
  add('tetto-isola', 'roof', 0.2, roof([NY, PX, PY, NX], undefined, kit.edge), { ...Ro, note: iron ? 'terrazzino chiuso dalle ringhiere' : 'terrazzo chiuso dai parapetti' });
  for (const [t, w] of kit.roofThings) {
    const prop = ROOF_PROPS[t];
    add(`tetto-${t}`, 'roof', w, roof(t === 'laundry' ? [NY] : t === 'antenna' || t === 'plants' ? [NY, PX] : [], t, kit.edge), { roles: all('R'), tags: ['roof', 'terrace'], ...(prop ? { props: [prop] } : {}), note: `terrazzo con ${t}` });
  }
  if (kit.bridge === 'iron') add('ponte', 'bridge', 1, ironBridge(), { roles: all('N'), spans: true, tags: ['bridge'], note: 'ponte ad arco di ferro battuto' });
  else add('ponte', 'bridge', 1, bridge(), { roles: all('N'), spans: true, tags: ['bridge'], note: 'ponte sulla strada' });
  B.push({ name: 'aria', family: 'air', size: [1, 1, 1], weight: 1, indoor: false, covered: false, roles: all('A'), tags: ['air'], note: 'aria', build: bay });
  // The walls and the towers (T837), last of all: on letters of the massing no brick of before stands on, so what is woven without them is as it was.
  if (kit.walls) {
    B.push({ name: 'chiocciola-terra', family: 'core', size: [1, 1, 1], weight: 1, indoor: true, covered: true, shaft: { top: true }, roles: all('i'), tags: ['stairwell'], note: 'scala a chiocciola di una torre, pian terreno', build: winding('ground') });
    B.push({ name: 'chiocciola-piano', family: 'core', size: [1, 1, 1], weight: 1, indoor: true, covered: true, shaft: { top: true, bottom: true }, roles: all('I'), tags: ['stairwell'], note: 'scala a chiocciola di una torre, un piano', build: winding('storey') });
    B.push({ name: 'chiocciola-cima', family: 'turret', size: [1, 1, 1], weight: 1, indoor: true, covered: false, shaft: { bottom: true }, roles: all('W'), tags: ['stairwell', 'turret', 'terrace'], note: 'cima di una torre, col parapetto attorno al pozzo della scala', build: winding('top') });
    B.push({ name: 'portone', family: 'portico', size: [1, 1, 2], weight: 1, indoor: false, covered: true, roles: { '0,0,0': 'p', '0,0,1': 'o' }, void: ['0,0,1'], tags: ['portico'], note: 'passaggio sotto la porta, con gli archi e la grata alzata', build: gate(kit.street) });
  }
  return B;
}
