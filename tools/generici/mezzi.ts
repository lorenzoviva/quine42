// T833, ADR-0453: the seed's land vehicles, one for each kind of `LANDCRAFT` (src/mj/classes.ts): what a bicycle, a car, a cart wears until the Sculptor gives it a
// model of its own, and the program the Sculptor learns each kind from. Written here by hand, part by part, in the voxels of the box of the kind (a tile is 20), and kept
// in `universe/models/` (rule 11: an aspect is a program; the files are the truth, this writes them again: `tools/generici/costruisci.ts`, checked by
// `tests/mezzi-di-terra.test.ts`). Every one obeys what the kernel asks of a land vehicle (`src/kernel/landcraft.ts`): the bow toward large y, its box filled from end to
// end, the letters of who drives it (`area="driver"`, `"saddle"`), of who goes with them (`"seat"`) and of what one holds (`"helm"`). A seed is another paint, another load.

import { boxOf, landcraftOf, type LandKind } from '../../src/mj/classes';
import { SEED_LANDCRAFT } from '../../src/kernel/landcraft';

/** A letter of a program: its colour and what the kernel reads of it. */
interface Letter {
  color?: string;
  name: string;
  area?: 'driver' | 'saddle' | 'seat' | 'helm';
  part?: 'leg' | 'head' | 'tail';
  alpha?: number;
  hidden?: true;
}
type At = readonly [number, number, number];

/** A program as it is written: its nodes by parts, a comment before each. */
class Program {
  private lines: string[] = [];
  readonly X: number;
  readonly Y: number;
  readonly Z: number;
  constructor(readonly kind: LandKind) {
    [this.X, this.Y, this.Z] = boxOf(landcraftOf(kind));
  }
  note(text: string): void {
    this.lines.push(`  <!-- ${text} -->`);
  }
  raw(xml: string): void {
    this.lines.push(`  ${xml}`);
  }
  /** A block from a voxel to another, both in it. */
  box(x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, color: string, on?: string): void {
    if (x1 < x0 || y1 < y0 || z1 < z0) return;
    this.raw(`<box at="${(x0 + x1) / 2} ${(y0 + y1) / 2} ${z0}" size="${x1 - x0 + 1} ${y1 - y0 + 1} ${z1 - z0 + 1}" color="${color}"${on ? ` on="${on}"` : ''}/>`);
  }
  /** The same on both sides of the middle line (x and X − 1 − x). */
  both(x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, color: string, on?: string): void {
    this.box(x0, y0, z0, x1, y1, z1, color, on);
    this.box(this.X - 1 - x1, y0, z0, this.X - 1 - x0, y1, z1, color, on);
  }
  line(a: At, b: At, color: string, r = 0, on?: string): void {
    this.raw(`<line at="${a.join(' ')}" to="${b.join(' ')}" r="${r}" color="${color}"${on ? ` on="${on}"` : ''}/>`);
  }
  round(at: At, size: At, color: string, on?: string): void {
    this.raw(`<ellipsoid at="${at.join(' ')}" size="${size.join(' ')}" color="${color}"${on ? ` on="${on}"` : ''}/>`);
  }
  /** A disc a voxel thick across the axle: how far from the side, its middle along the bow, its middle's height, how large. */
  disc(x: number, y: number, z: number, d: number, color: string, on?: string): void {
    this.round([x, y, z - (d - 1) / 2], [1, d, d], color, on);
  }
  /** A wheel of rubber on a plate, on both sides: its four voxels of thickness from the outermost, its cap. */
  tyre(x: number, y: number, d: number, tyre: string, cap: string, nut: string, thick = 4): void {
    const z = (d - 1) / 2;
    for (let k = 0; k < thick; k++) for (const s of [x + k, this.X - 1 - x - k]) this.disc(s, y, z, k === 0 ? d - 2 : d, tyre);
    for (const s of [x, this.X - 1 - x]) this.disc(s, y, z, Math.round(d * 0.58), cap), this.disc(s, y, z, Math.round(d * 0.28), nut);
  }
  /** A wheel of wood hooped with iron, a voxel or more thick: the hoop, the felloe, the spokes, the hub. */
  spoked(xs: readonly number[], y: number, d: number, hoop: string, wood: string, spokes = 4): void {
    const z = (d - 1) / 2, r = d / 2 - 1.5;
    for (const x of xs) {
      this.disc(x, y, z, d, hoop);
      this.disc(x, y, z, d - 2, wood);
      this.disc(x, y, z, d - 5, 'B', wood);
      for (let k = 0; k < spokes; k++) {
        const a = (k * Math.PI) / spokes, [dy, dz] = [Math.round(Math.cos(a) * r * 2) / 2, Math.round(Math.sin(a) * r * 2) / 2];
        this.line([x, y - dy, z - dz], [x, y + dy, z + dz], wood);
      }
      this.disc(x, y, z, d > 16 ? 5 : 3, hoop);
    }
  }
  /** One of some paints for all that is joined to a voxel of `from`, the seed's to choose. */
  paint(from: string, to: string): void {
    this.note('The paint: the seed chooses one, and it spreads over all of the bodywork.');
    this.raw(`<one steps="1">${[...to].map((c) => `<rule in="${from}" out="${c}"/>`).join('')}</one>`);
    this.raw(`<all symmetry="(xyz)">${[...to].map((c) => `<rule in="${c}${from}" out="*${c}"/>`).join('')}</all>`);
  }
  text(head: string, name: string, letters: Record<string, Letter>): string {
    const colors = Object.entries(letters).map(([ch, l]) => {
      if (l.hidden) return `  <color symbol="${ch}" hidden="True" name="${l.name}"/>`;
      return `  <color symbol="${ch}" value="${l.color}"${l.alpha !== undefined ? ` alpha="${l.alpha}"` : ''}${l.area ? ` area="${l.area}"` : ''}${l.part ? ` part="${l.part}"` : ''} name="${l.name}"/>`;
    });
    return [`<!-- ${head} -->`, `<sequence values="B${Object.keys(letters).join('')}" size="${this.X} ${this.Y} ${this.Z}" name="${name}">`, ...colors, ...this.lines, '</sequence>', ''].join('\n');
  }
}

const TYRE = '26282b', IRON = '3d4147', CHROME = 'b9bec2', LAMP = 'f3ead0', RED = 'b3322b', GLASS = 'a9cdd8', DARK = '33363b', LEATHER = '6b4630', PLATE = 'f0eee6';
const SEAT: Record<'S' | 'D' | 'A', Letter> = {
  S: { color: LEATHER, name: 'sedili' },
  D: { color: '80573c', area: 'driver', name: 'sedile di guida' },
  A: { color: '7a5238', area: 'seat', name: 'posti dei passeggeri' },
};
const PAINTS: Record<'P' | 'a' | 'b' | 'c' | 'd' | 'e' | 'f', Letter> = {
  P: { color: 'd8d2c0', name: 'vernice' },
  a: { color: 'e6dcc4', name: 'crema' },
  b: { color: '7fa6bd', name: 'celeste' },
  c: { color: 'b4473a', name: 'rosso' },
  d: { color: '7c8a5c', name: 'verde oliva' },
  e: { color: 'd2a245', name: 'giallo ocra' },
  f: { color: '4d6480', name: 'blu' },
};

/** The panes of a cabin leaning in as they rise, some voxels at a time: at every height a ring of glass, the pillars at its corners and at `posts`, hollow inside. */
function cabin(p: Program, z0: number, z1: number, at: (t: number) => { x: number; back: number; bow: number }, posts: readonly number[], corner = 2, step = 3): void {
  const ring = (z: number) => {
    const c = at((Math.floor((z - z0) / step) * step) / Math.max(1, z1 - z0));
    return { x: Math.round(c.x), back: Math.round(c.back), bow: Math.round(c.bow) };
  };
  for (let z = z0; z <= z1; ) {
    const { x, back, bow } = ring(z);
    let end = z;
    while (end < z1 && JSON.stringify(ring(end + 1)) === JSON.stringify({ x, back, bow })) end++;
    p.box(x, back, z, p.X - 1 - x, bow, end, 'G');
    p.box(x + 1, back + 1, z, p.X - 2 - x, bow - 1, end, 'B');
    p.both(x, back, z, x + 1, back + corner, end, 'P');
    p.both(x, bow - 1, z, x + 1, bow, end, 'P');
    for (const y of posts) p.both(x, y, z, x + 1, y + 1, end, 'P');
    z = end + 1;
  }
}

/** A car: a small one of the town, two doors, round lamps, the cabin of glass over the belt, a canvas roof; four places. */
function car(): string {
  const p = new Program('car');
  p.note('The body: a shell from bumper to bumper, its corners rounded, the cabin hollow over its floor.');
  p.box(3, 2, 5, 36, 77, 17, 'P');
  p.both(3, 77, 5, 5, 77, 17, 'B');
  p.both(3, 76, 5, 3, 76, 17, 'B');
  p.both(3, 2, 5, 4, 2, 17, 'B');
  p.box(3, 76, 16, 36, 77, 17, 'B');
  p.box(3, 72, 17, 36, 77, 17, 'B');
  p.box(3, 2, 17, 36, 4, 17, 'B');
  p.box(5, 13, 5, 34, 56, 5, 'F');
  p.box(5, 13, 6, 34, 56, 17, 'B');
  p.note('The cabin: panes all round, leaning in as they rise, between the pillars; the roof on top, its middle of canvas.');
  cabin(p, 18, 33, (t) => ({ x: 4 + 2 * t, back: 11 + 5 * t, bow: 57 - 8 * t }), [33], 4);
  p.box(6, 15, 34, 33, 49, 34, 'P');
  p.box(7, 17, 35, 32, 47, 35, 'P');
  p.box(10, 20, 35, 29, 42, 35, 'N');
  for (const y of [25, 31, 37]) p.box(10, y, 35, 29, y, 35, 'K');
  p.note('Inside: two seats before, a bench behind, their backs; the dashboard and the wheel.');
  p.both(8, 36, 6, 17, 46, 7, 'S');
  p.box(8, 36, 8, 17, 46, 8, 'A');
  p.box(22, 36, 8, 31, 46, 8, 'D');
  p.both(8, 34, 6, 17, 36, 20, 'S');
  p.both(10, 34, 21, 15, 35, 24, 'S');
  p.box(7, 16, 6, 32, 25, 7, 'S');
  p.box(7, 16, 8, 32, 25, 8, 'A');
  p.box(7, 14, 6, 32, 16, 20, 'S');
  p.box(5, 53, 6, 34, 56, 17, 'K');
  p.box(23, 51, 12, 30, 51, 19, 'H');
  p.box(25, 51, 14, 28, 51, 17, 'B');
  p.box(25, 51, 15, 28, 51, 16, 'H');
  p.box(26, 52, 15, 27, 53, 16, 'K');
  p.note('The wheels in their arches, the hub caps.');
  for (const y of [16.5, 62.5]) {
    p.both(3, y - 8.5, 5, 5, y + 8.5, 12, 'K', 'P');
    p.both(3, y - 6.5, 13, 5, y + 6.5, 14, 'K', 'P');
    p.tyre(2, y, 14, 'T', 'C', 'K');
  }
  p.note('Lamps, bumpers, plates, the strip of the bonnet, the seams and the handles of the doors, the mirrors.');
  p.both(6, 76, 10, 10, 78, 14, 'L');
  p.box(13, 77, 9, 26, 78, 13, 'K');
  p.box(19, 60, 17, 20, 71, 17, 'C');
  p.box(4, 77, 5, 35, 78, 7, 'C');
  p.box(4, 1, 5, 35, 2, 7, 'C');
  p.both(5, 1, 10, 8, 2, 14, 'R');
  p.box(16, 1, 9, 23, 1, 12, 'W');
  p.box(16, 78, 5, 23, 78, 7, 'W');
  p.both(3, 34, 8, 3, 34, 17, 'K');
  p.both(3, 54, 8, 3, 54, 17, 'K');
  p.both(2, 37, 14, 2, 40, 14, 'C');
  p.both(1, 53, 18, 3, 54, 20, 'P');
  p.paint('P', 'abcdef');
  return p.text(
    'A small car of the town, the generic of the cars (T833): 2 × 4 tiles, the bow toward large y; who drives is on the left seat (large x), under the roof, behind the wheel.',
    'Automobile',
    {
      ...PAINTS,
      G: { color: GLASS, alpha: 0.35, name: 'vetri' },
      F: { color: '4a4642', name: 'pavimento' },
      ...SEAT,
      N: { color: '5b5148', name: 'tetto di tela' },
      K: { color: DARK, name: 'cruscotto, passaruota e fessure' },
      H: { color: '1d1f22', area: 'helm', name: 'volante' },
      T: { color: TYRE, name: 'gomme' },
      C: { color: CHROME, name: 'cromature' },
      L: { color: LAMP, name: 'fari' },
      R: { color: RED, name: 'fanalini' },
      W: { color: PLATE, name: 'targhe' },
    },
  );
}

/** A bicycle of the town: a low frame, mudguards, a basket at the bar and a rack behind. */
function bicycle(): string {
  const p = new Program('bicycle');
  const z = 6.5, back = 9.5, bow = 30.5;
  p.note('The mudguards over the upper half of the wheels; the wheels, their rims and spokes.');
  for (const x of [9, 10]) for (const y of [back, bow]) p.disc(x, y, z, 17, 'P');
  p.box(0, 0, 0, 19, 39, 8, 'B');
  p.box(9, 34, 9, 10, 39, 11, 'B');
  for (const y of [back, bow])
    for (const x of [9, 10]) {
      p.disc(x, y, z, 14, 'T');
      p.disc(x, y, z, 12, 'C');
      p.disc(x, y, z, 10, 'B');
      p.line([x, y - 5, z], [x, y + 5, z], 'C');
      p.line([x, y, z - 5], [x, y, z + 5], 'C');
      p.line([x, y - 3.5, z - 3.5], [x, y + 3.5, z + 3.5], 'C');
      p.line([x, y - 3.5, z + 3.5], [x, y + 3.5, z - 3.5], 'C');
    }
  p.both(8, back - 0.5, 6, 8, back + 0.5, 7, 'K');
  p.both(8, bow - 0.5, 6, 8, bow + 0.5, 7, 'K');
  p.note('The frame: from the hub behind to the pedals and to the saddle, the two low tubes to the head, the fork.');
  p.line([9.5, back, z], [9.5, 19, 4.5], 'P', 0.5);
  p.line([9.5, back, z], [9.5, 15, 12], 'P', 0.5);
  p.line([9.5, 19, 4.5], [9.5, 14, 14], 'P', 0.5);
  p.line([9.5, 19, 4.5], [9.5, 27, 13], 'P', 0.5);
  p.line([9.5, 16.5, 9], [9.5, 26.5, 16], 'P', 0.5);
  p.line([9.5, 26, 19], [9.5, 28, 12], 'P', 0.5);
  p.both(8, 28, 10, 8, 29, 12, 'P');
  p.line([8, 28.5, 11], [8, bow, z], 'P');
  p.line([11, 28.5, 11], [11, bow, z], 'P');
  p.note('The crank and its pedals, the chain.');
  p.box(11, 11, 4, 11, 19, 4, 'K');
  p.box(11, 11, 7, 11, 18, 7, 'K');
  p.box(7, 18, 4, 12, 20, 5, 'K');
  p.box(7, 20, 6, 7, 20, 6, 'K');
  p.box(5, 20, 7, 7, 22, 7, 'K');
  p.box(12, 18, 3, 12, 18, 3, 'K');
  p.box(12, 16, 2, 14, 18, 2, 'K');
  p.note('The saddle, the bar with its grips, the bell and the lamp; a basket before, a rack and a red lamp behind.');
  p.box(8, 10, 14, 11, 12, 14, 'S');
  p.box(7, 10, 15, 12, 14, 15, 'S');
  p.box(8, 15, 15, 11, 17, 15, 'S');
  p.box(9, 25, 18, 10, 26, 20, 'C');
  p.box(4, 24, 20, 15, 25, 20, 'H');
  p.both(4, 20, 20, 5, 23, 20, 'H');
  p.box(12, 26, 21, 13, 26, 21, 'C');
  p.box(6, 28, 15, 13, 35, 20, 'V');
  p.box(7, 29, 16, 12, 34, 20, 'B');
  p.box(6, 28, 18, 13, 35, 18, 'v', 'V');
  p.box(9, 34, 12, 10, 35, 14, 'L');
  p.box(8, 3, 15, 11, 9, 15, 'K');
  p.both(8, 4, 8, 8, 4, 14, 'K');
  p.box(9, 1, 13, 10, 2, 15, 'R');
  p.paint('P', 'abcdef');
  return p.text(
    'A bicycle of the town, the generic of the bicycles (T833): 1 × 2 tiles, its wheels in line along y and the bar toward large y; one rides astride of the saddle, the hands on the grips.',
    'Bicicletta',
    {
      ...PAINTS,
      a: { color: '2f3338', name: 'nero' },
      S: { color: '7a4a2e', area: 'saddle', name: 'sella' },
      H: { color: '3a2a20', area: 'helm', name: 'manubrio' },
      T: { color: TYRE, name: 'gomme' },
      C: { color: CHROME, name: 'cerchi e raggi' },
      K: { color: IRON, name: 'ferro' },
      V: { color: 'b98f54', name: 'cesto di vimini' },
      v: { color: '9a7440', name: 'intreccio' },
      L: { color: LAMP, name: 'fanale' },
      R: { color: RED, name: 'fanalino' },
    },
  );
}

/** A motorbike: a small one, the tank like a drop, the long seat, the engine between the wheels. */
function motorbike(): string {
  const p = new Program('motorbike');
  const back = 8.5, bow = 31.5;
  p.note('The mudguards, then the wheels on their plates.');
  for (const x of [8, 9, 10, 11]) {
    p.disc(x, back, 6.5, 17, 'P');
    p.disc(x, bow, 6.5, 17, 'P');
  }
  p.box(0, 0, 0, 19, 39, 9, 'B');
  p.box(8, 36, 10, 11, 39, 14, 'B');
  for (const y of [back, bow]) p.tyre(8, y, 14, 'T', 'C', 'K', 2);
  p.note('The engine with its fins, the pipe along the right side, the foot rests.');
  p.box(7, 15, 4, 12, 24, 11, 'K');
  for (const z of [6, 8, 10]) p.box(6, 16, z, 13, 22, z, 'C');
  p.line([5, 19, 5], [5, 5, 6], 'C', 0.5);
  p.both(3, 17, 6, 6, 18, 6, 'K');
  p.note('The frame, the tank, the seat and the tail with its lamp and its plate.');
  p.line([9.5, back, 6.5], [9.5, 16, 12], 'K', 0.5);
  p.box(8, 5, 12, 11, 25, 13, 'P');
  p.round([9.5, 21, 12], [8, 13, 8], 'P');
  p.box(9, 21, 19, 10, 22, 19, 'C');
  p.box(7, 6, 14, 12, 15, 14, 'K');
  p.box(7, 4, 15, 12, 10, 16, 's');
  p.box(7, 10, 15, 12, 16, 15, 'S');
  p.box(8, 1, 12, 11, 3, 14, 'P');
  p.box(8, 0, 11, 11, 1, 13, 'R');
  p.box(8, 0, 8, 11, 0, 10, 'W');
  p.note('The fork, the lamp, the bar with its grips and its two mirrors.');
  p.line([7, bow, 6.5], [7, 26, 19], 'C', 0.5);
  p.line([12, bow, 6.5], [12, 26, 19], 'C', 0.5);
  p.box(7, 25, 17, 12, 27, 19, 'K');
  p.round([9.5, 29, 15], [6, 5, 6], 'C');
  p.box(8, 31, 16, 11, 31, 19, 'L');
  p.box(4, 25, 20, 15, 25, 20, 'K');
  p.both(3, 22, 20, 5, 24, 20, 'H');
  p.both(4, 26, 21, 4, 26, 23, 'C');
  p.both(3, 26, 23, 5, 26, 24, 'C');
  p.paint('P', 'abcdef');
  return p.text(
    'A small motorbike, the generic of what goes on two wheels with an engine (T833): 1 × 2 tiles, the lamp toward large y; one rides astride of the seat, the hands on the grips.',
    'Moto',
    {
      ...PAINTS,
      S: { color: '2b2624', area: 'saddle', name: 'sella' },
      s: { color: '352e2b', name: 'sella di dietro' },
      H: { color: '17191b', area: 'helm', name: 'manopole' },
      T: { color: TYRE, name: 'gomme' },
      C: { color: CHROME, name: 'cromature' },
      K: { color: IRON, name: 'motore e telaio' },
      L: { color: LAMP, name: 'faro' },
      R: { color: RED, name: 'fanalino' },
      W: { color: PLATE, name: 'targa' },
    },
  );
}

const WOOD: Record<'O' | 'o' | 'I' | 'J', Letter> = {
  O: { color: '9a6f42', name: 'assi' },
  o: { color: '7a5431', name: 'assi scure e telaio' },
  I: { color: '4a4b4d', name: 'ferro' },
  J: { color: '6e4526', name: 'ruote' },
};

/** A handcart: a bed of planks on two tall wheels, two shafts one pushes, what the seed puts in it. */
function handcart(): string {
  const p = new Program('handcart');
  p.note('The bed on its axle, its boards, the prop that keeps it level.');
  p.box(4, 17, 9, 15, 47, 10, 'o');
  p.box(4, 17, 11, 15, 47, 17, 'O');
  p.box(5, 18, 11, 14, 46, 17, 'B');
  p.box(4, 17, 14, 15, 47, 14, 'o', 'O');
  p.box(2, 30, 8, 17, 32, 9, 'I');
  p.both(5, 44, 0, 6, 45, 8, 'o');
  p.note('The shafts, out behind the bed: where who pushes it holds them.');
  p.both(3, 3, 12, 4, 30, 13, 'o');
  p.both(3, 3, 12, 4, 9, 13, 'H');
  p.both(4, 17, 0, 5, 18, 9, 'o');
  p.note('The two wheels, their hoops and spokes.');
  p.spoked([2, 1, 17, 18], 31, 18, 'I', 'J');
  p.note('The load: sacks and a crate, some of them the seed takes away.');
  p.round([7.5, 23, 11], [6, 8, 9], 'n');
  p.round([12, 24, 11], [6, 8, 10], 'n');
  p.box(6, 30, 11, 13, 37, 16, 'm');
  p.round([9.5, 43, 11], [9, 7, 8], 'n');
  p.raw('<one steps="1"><rule in="n" out="N"/></one>');
  p.raw('<one steps="1"><rule in="m" out="M"/><rule in="n" out="N"/></one>');
  p.raw('<one steps="1"><rule in="n" out="N"/></one>');
  p.raw('<all symmetry="(xyz)"><rule in="Nn" out="*N"/><rule in="Mm" out="*M"/></all>');
  p.raw('<prl><rule in="n" out="B"/><rule in="m" out="B"/></prl>');
  p.box(6, 30, 13, 13, 37, 13, 'o', 'M');
  return p.text(
    'A handcart, the generic of what somebody pushes (T833): 1 × 2.5 tiles, the bed toward large y; who pushes it walks behind, at small y, between the shafts, a hand on each.',
    'Carretto a mano',
    {
      ...WOOD,
      H: { color: 'b48a58', area: 'helm', name: 'stanghe lisciate dalle mani' },
      N: { color: 'c8b283', name: 'sacchi di iuta' },
      M: { color: 'b88d55', name: 'cassa' },
      n: { hidden: true, name: 'sacco che non c’è' },
      m: { hidden: true, name: 'cassa che non c’è' },
    },
  );
}

const HORSE: Record<'q' | 'Q' | 'h' | 'M' | 'U' | 'E', Letter> = {
  q: { color: '7a4a2c', name: 'manto' },
  Q: { color: '7a4a2c', part: 'leg', name: 'zampe' },
  h: { color: '7a4a2c', part: 'head', name: 'testa' },
  M: { color: '2b201a', name: 'criniera e coda' },
  U: { color: '3a332e', part: 'leg', name: 'zoccoli e stinchi' },
  E: { color: '1a1512', part: 'head', name: 'occhi e muso' },
};

/** A horse between the shafts, its rump at `y`: `k` how large (1: 38 voxels long, 33 tall). Its harness is of the letter `X`. */
function horse(p: Program, cx: number, y: number): void {
  p.note('The horse: the barrel, the chest and the rump, the legs, the neck and the head, the mane and the tail; its collar and its straps.');
  for (const [dy, dz] of [[4, 0], [25, 0]] as const)
    for (const s of [-1, 1]) {
      const x = cx + s * 3;
      p.box(x - 1, y + dy - 1, 6 + dz, x + 1, y + dy + 1, 13, 'Q');
      p.box(x - 1, y + dy - 1, 0, x + 1, y + dy + 1, 5, 'U');
    }
  p.round([cx, y + 15, 11], [11, 30, 12], 'q');
  p.round([cx, y + 5, 11], [12, 12, 13], 'q');
  p.round([cx, y + 25, 11], [11, 11, 13], 'q');
  p.line([cx, y + 26, 20], [cx, y + 32, 27], 'q', 2.5);
  p.line([cx, y + 32, 29], [cx, y + 37, 25], 'h', 2);
  p.box(cx - 1, y + 37, 23, cx + 1, y + 38, 26, 'E', 'h');
  for (const s of [-2, 2]) p.box(cx + s, y + 33, 28, cx + s, y + 34, 29, 'E', 'h');
  p.box(cx - 2, y + 30, 31, cx - 1, y + 31, 33, 'h');
  p.box(cx + 1, y + 30, 31, cx + 2, y + 31, 33, 'h');
  p.line([cx, y + 23, 24], [cx, y + 30, 32], 'M', 0.5);
  p.line([cx, y - 1, 21], [cx, y - 2, 9], 'M', 1);
  p.box(cx - 5, y + 23, 11, cx + 5, y + 24, 24, 'X', 'q');
  p.box(cx - 6, y + 12, 11, cx + 6, y + 13, 23, 'X', 'q');
}

/** A cart: a bed of planks on two tall wheels, a bench before it, a horse between the shafts, hay on it. */
function cart(): string {
  const p = new Program('cart');
  p.note('The bed on its axle, the rails of its sides, the board behind.');
  p.box(7, 3, 13, 32, 46, 14, 'o');
  p.box(7, 3, 15, 32, 46, 15, 'O');
  for (const z of [18, 21]) p.both(7, 3, z, 8, 37, z, 'O');
  for (const y of [3, 14, 25, 36]) p.both(7, y, 15, 8, y + 1, 23, 'o');
  p.box(7, 3, 16, 32, 3, 21, 'O');
  p.box(3, 21, 11, 36, 23, 13, 'I');
  p.note('The hay: a heap the seed ruffles, higher in the middle.');
  p.round([19.5, 19, 8], [25, 32, 24], 'Y');
  p.box(0, 0, 0, 39, 89, 14, 'B', 'Y');
  p.raw('<prl in="B Y" out="Y *" p="0.18" steps="1"/>');
  p.raw('<prl in="Y" out="y" p="0.12" steps="1"/>');
  p.note('The bench of who drives, its back, the board for the feet, the rail the reins rest on.');
  p.box(8, 38, 15, 31, 44, 18, 'o');
  p.box(20, 38, 19, 31, 45, 19, 'D');
  p.box(8, 38, 19, 19, 45, 19, 'A');
  p.box(8, 37, 19, 31, 37, 27, 'O');
  p.box(8, 47, 11, 31, 51, 12, 'o');
  p.both(9, 42, 11, 10, 46, 12, 'I');
  p.both(8, 52, 11, 9, 52, 21, 'I');
  p.box(8, 52, 21, 31, 52, 22, 'H');
  p.note('The two wheels, their hoops and spokes; the shafts to the collar of the horse.');
  p.spoked([5, 4, 34, 35], 22, 24, 'I', 'J', 6);
  p.both(11, 44, 14, 12, 78, 15, 'o');
  horse(p, 20, 51);
  p.line([14, 52, 23], [18, 80, 23], 'X');
  p.line([26, 52, 23], [22, 80, 23], 'X');
  return p.text(
    'A cart with its horse, the generic of the carts (T833): 2 × 4.5 tiles, the horse toward large y; who drives sits on the bench before the load, the reins on the rail before them.',
    'Carro',
    {
      ...WOOD,
      D: { color: 'a97c4b', area: 'driver', name: 'panca di chi guida' },
      A: { color: 'a37545', area: 'seat', name: 'posto accanto' },
      H: { color: '5a5b5d', area: 'helm', name: 'appoggio delle redini' },
      ...HORSE,
      X: { color: '2f221a', name: 'finimenti e redini' },
      Y: { color: 'cdb35c', name: 'fieno' },
      y: { color: 'b0953f', name: 'fieno scuro' },
    },
  );
}

/** A carriage: a closed cabin on four wheels, the box of who drives before it, its lanterns, a horse between the shafts. */
function carriage(): string {
  const p = new Program('carriage');
  p.note('The frame under it, the two axles.');
  p.box(12, 4, 10, 27, 55, 12, 'I');
  p.box(3, 12, 10, 36, 13, 11, 'I');
  p.box(3, 45, 7, 36, 46, 8, 'I');
  p.box(15, 43, 9, 24, 48, 9, 'I');
  p.note('The cabin: the box with its rounded foot, a belt of brass, panes over it, the roof that juts out.');
  p.box(7, 5, 13, 32, 40, 40, 'P');
  p.box(7, 5, 13, 32, 6, 14, 'B');
  p.box(7, 39, 13, 32, 40, 14, 'B');
  p.box(9, 7, 15, 30, 38, 40, 'B');
  p.box(8, 6, 14, 31, 39, 14, 'F');
  p.box(7, 5, 24, 32, 40, 24, 'C', 'P');
  p.both(7, 9, 26, 8, 16, 37, 'G');
  p.both(7, 19, 26, 8, 28, 37, 'G');
  p.both(7, 31, 26, 8, 37, 37, 'G');
  p.box(13, 5, 28, 26, 6, 36, 'G');
  p.box(11, 39, 28, 28, 40, 37, 'G');
  p.box(6, 4, 41, 33, 42, 42, 'N');
  p.box(8, 6, 43, 31, 40, 43, 'N');
  p.both(7, 18, 15, 7, 18, 24, 'K');
  p.both(7, 29, 15, 7, 29, 24, 'K');
  p.both(6, 26, 21, 6, 27, 22, 'C');
  p.note('Inside, two benches face each other; behind, the trunk with its straps.');
  p.box(9, 7, 15, 30, 14, 15, 'S');
  p.box(9, 7, 16, 30, 14, 16, 'A');
  p.box(9, 7, 17, 30, 7, 30, 'S');
  p.box(9, 31, 15, 30, 38, 15, 'S');
  p.box(9, 31, 16, 30, 38, 16, 'A');
  p.box(9, 38, 17, 30, 38, 30, 'S');
  p.box(11, 1, 13, 28, 4, 22, 'X');
  p.both(14, 1, 13, 15, 4, 22, 'C');
  p.note('The box of who drives: the seat and its back, the board for the feet, the rail of the reins, a lantern on each side.');
  p.box(9, 41, 13, 30, 50, 21, 'P');
  p.box(20, 43, 22, 30, 51, 23, 'D');
  p.box(9, 43, 22, 19, 51, 23, 'a');
  p.box(9, 41, 22, 30, 42, 32, 'S');
  p.line([19.5, 52, 13], [19.5, 57, 16], 'o', 1);
  p.box(9, 52, 13, 30, 57, 14, 'o');
  p.box(9, 58, 14, 30, 58, 24, 'o');
  p.box(9, 58, 25, 30, 58, 26, 'H');
  p.both(5, 42, 27, 8, 45, 27, 'C');
  p.both(6, 43, 28, 7, 44, 32, 'L');
  p.both(5, 42, 33, 8, 45, 34, 'C');
  p.note('Four wheels, the ones behind taller; the shafts to the collar of the horse.');
  p.spoked([5, 4, 34, 35], 12.5, 22, 'I', 'J', 6);
  p.spoked([5, 4, 34, 35], 45.5, 16, 'I', 'J', 4);
  p.both(11, 54, 13, 12, 88, 14, 'o');
  horse(p, 20, 60);
  p.line([14, 58, 27], [18, 91, 27], 'X');
  p.line([26, 58, 27], [22, 91, 27], 'X');
  p.paint('P', 'bcdf');
  return p.text(
    'A closed carriage with its horse, the generic of the carriages (T833): 2 × 5 tiles, the horse toward large y; who drives sits on the box before the cabin, who goes with them inside.',
    'Carrozza',
    {
      P: { color: '2f3338', name: 'vernice' },
      b: { color: '2e4a45', name: 'verde bottiglia' },
      c: { color: '6b2830', name: 'vinaccia' },
      d: { color: '2c2f35', name: 'nero' },
      f: { color: '2f4560', name: 'blu notte' },
      N: { color: '3b3a3c', name: 'tetto' },
      G: { color: GLASS, alpha: 0.35, name: 'vetri' },
      F: { color: '5a4636', name: 'pavimento' },
      S: { color: '7d2f35', name: 'velluto' },
      D: { color: '8a3a3e', area: 'driver', name: 'cassetta di chi guida' },
      A: { color: '87363b', area: 'seat', name: 'posti dei passeggeri' },
      a: { color: '86383c', area: 'seat', name: 'posto a cassetta' },
      H: { color: 'c9a24a', area: 'helm', name: 'appoggio delle redini' },
      C: { color: 'c39a45', name: 'ottone' },
      L: { color: 'f0dfae', name: 'lanterne' },
      K: { color: '1d1f22', name: 'fessure degli sportelli' },
      ...WOOD,
      ...HORSE,
      X: { color: '3a2a20', name: 'finimenti, redini e baule' },
    },
  );
}

/** A van: the cabin before, the box for the load behind, a rack on its roof. */
function van(): string {
  const p = new Program('van');
  p.note('The body: the load behind, the cabin before it with its short nose; hollow over the floor.');
  p.box(4, 3, 7, 45, 115, 46, 'P');
  p.box(4, 108, 26, 45, 115, 46, 'B');
  p.both(4, 114, 7, 6, 115, 25, 'B');
  p.box(4, 3, 45, 45, 4, 46, 'B');
  p.both(4, 3, 45, 5, 107, 46, 'B');
  p.box(6, 74, 9, 43, 106, 44, 'B');
  p.box(6, 74, 8, 43, 106, 8, 'F');
  p.note('The windscreen, leaning back; the panes of the doors, two small ones behind.');
  for (let k = 0; k < 6; k++) {
    p.box(4, 107 - k, 26 + 3 * k, 45, 113 - k, 28 + 3 * k, 'P');
    p.box(6, 106 - k, 26 + 3 * k, 43, 112 - k, 28 + 3 * k, 'B');
    p.box(7, 113 - k, 26 + 3 * k, 42, 113 - k, 28 + 3 * k, 'G');
  }
  p.box(4, 74, 44, 45, 107, 46, 'P');
  p.both(4, 86, 26, 5, 104, 41, 'G');
  p.both(9, 3, 28, 21, 4, 39, 'G');
  p.note('Inside: the seat of who drives and the one beside, the wall before the load, the dashboard, the wheel.');
  p.both(9, 82, 9, 21, 93, 14, 'S');
  p.box(28, 82, 15, 40, 93, 15, 'D');
  p.box(9, 82, 15, 21, 93, 15, 'A');
  p.both(9, 79, 9, 21, 81, 30, 'S');
  p.box(6, 105, 9, 43, 109, 25, 'K');
  p.box(29, 102, 21, 38, 102, 28, 'H');
  p.box(31, 102, 23, 36, 102, 26, 'B');
  p.box(33, 103, 23, 34, 105, 25, 'K');
  p.note('The wheels in their arches.');
  for (const y of [24.5, 94.5]) {
    p.both(4, y - 10.5, 7, 7, y + 10.5, 16, 'K', 'P');
    p.both(4, y - 8.5, 17, 7, y + 8.5, 18, 'K', 'P');
    p.tyre(3, y, 18, 'T', 'C', 'K', 5);
  }
  p.note('A stripe along the sides, lamps, bumpers, plates, the doors, the mirrors; the rack on the roof with what the seed ties there.');
  p.both(4, 5, 21, 4, 113, 23, 'W', 'P');
  p.both(8, 115, 15, 14, 116, 20, 'L');
  p.box(17, 115, 14, 32, 116, 21, 'K');
  p.box(5, 115, 7, 44, 117, 10, 'C');
  p.box(5, 1, 7, 44, 3, 10, 'C');
  p.both(5, 2, 16, 8, 3, 23, 'R');
  p.box(20, 2, 12, 29, 2, 15, 'W');
  p.box(20, 117, 7, 29, 117, 10, 'W');
  p.box(24, 3, 12, 25, 3, 43, 'K');
  p.both(4, 84, 11, 4, 84, 43, 'K');
  p.both(4, 106, 11, 4, 106, 25, 'K');
  p.both(3, 87, 21, 3, 90, 21, 'K');
  p.both(1, 104, 27, 4, 105, 33, 'K');
  p.both(9, 10, 47, 9, 68, 49, 'C');
  for (const y of [12, 30, 48, 66]) p.box(9, y, 48, 40, y, 48, 'C');
  p.box(14, 16, 49, 30, 34, 53, 'm');
  p.box(12, 42, 49, 36, 60, 52, 'n');
  p.raw('<one steps="1"><rule in="m" out="M"/><rule in="n" out="M"/></one>');
  p.raw('<all symmetry="(xyz)"><rule in="Mm" out="*M"/><rule in="Mn" out="*M"/></all>');
  p.raw('<prl><rule in="m" out="B"/><rule in="n" out="B"/></prl>');
  p.paint('P', 'abcdef');
  return p.text(
    'A van, the generic of what carries goods (T833): 2.5 × 6 tiles, the bow toward large y; who drives is on the left seat (large x) of the cabin, under the roof, behind the wheel.',
    'Furgone',
    {
      ...PAINTS,
      G: { color: GLASS, alpha: 0.35, name: 'vetri' },
      F: { color: '4a4642', name: 'pavimento' },
      ...SEAT,
      K: { color: DARK, name: 'cruscotto, passaruota e fessure' },
      H: { color: '1d1f22', area: 'helm', name: 'volante' },
      T: { color: TYRE, name: 'gomme' },
      C: { color: CHROME, name: 'cromature e portapacchi' },
      L: { color: LAMP, name: 'fari' },
      R: { color: RED, name: 'fanalini' },
      W: { color: PLATE, name: 'targhe e fascia' },
      M: { color: '8a6a42', name: 'casse legate sul tetto' },
      m: { hidden: true, name: 'cassa che non c’è' },
      n: { hidden: true, name: 'cassa che non c’è' },
    },
  );
}

/** A bus: a long cabin of panes, two rows of seats, its two doors on the right side. */
function bus(): string {
  const p = new Program('bus');
  p.note('The body: a long shell, its corners rounded, hollow from the floor to the roof.');
  p.box(3, 3, 7, 56, 156, 27, 'P');
  p.both(3, 3, 7, 4, 4, 27, 'B');
  p.both(3, 155, 7, 4, 156, 27, 'B');
  p.box(5, 6, 9, 54, 153, 27, 'B');
  p.box(5, 6, 8, 54, 153, 8, 'F');
  p.box(3, 3, 24, 56, 156, 26, 'W', 'P');
  p.note('The panes all round between the pillars, the roof, its two hatches.');
  cabin(p, 28, 49, (t) => ({ x: 3, back: 3 + 2 * t, bow: 156 - 4 * t }), [28, 53, 78, 103, 128], 3, 6);
  p.box(3, 4, 50, 56, 153, 53, 'P');
  p.box(5, 6, 54, 54, 151, 55, 'P');
  p.box(20, 32, 56, 39, 50, 57, 'K');
  p.box(20, 98, 56, 39, 116, 57, 'K');
  p.note('Inside: the seat of who drives, the dashboard and the wheel; two rows of seats and the aisle between them.');
  p.box(35, 131, 9, 48, 142, 13, 'S');
  p.box(35, 131, 14, 48, 142, 14, 'D');
  p.box(35, 128, 9, 48, 130, 30, 'S');
  p.box(5, 149, 9, 54, 153, 25, 'K');
  p.box(37, 146, 18, 46, 146, 27, 'H');
  p.box(39, 146, 20, 44, 146, 25, 'B');
  p.box(39, 146, 22, 44, 146, 23, 'H');
  p.box(41, 147, 21, 42, 149, 24, 'K');
  for (const y of [12, 34, 56, 78, 100]) {
    p.both(6, y, 9, 22, y + 9, 13, 'S');
    p.both(6, y, 14, 22, y + 9, 14, 'A');
    p.both(6, y - 3, 9, 22, y - 1, 26, 'S');
  }
  p.note('The wheels in their arches.');
  for (const y of [32.5, 122.5]) {
    p.both(3, y - 11.5, 7, 6, y + 11.5, 17, 'K', 'P');
    p.both(3, y - 9.5, 18, 6, y + 9.5, 19, 'K', 'P');
    p.tyre(2, y, 20, 'T', 'C', 'K', 5);
  }
  p.note('The two doors on the right side, lamps, bumpers, plates, the board of the line (blank), the mirrors.');
  for (const [a, b] of [[138, 150], [64, 76]] as const) {
    p.box(3, a, 9, 3, b, 23, 'K', 'PW');
    p.box(3, a + 1, 11, 3, (a + b) / 2 - 1, 23, 'C', 'K');
    p.box(3, (a + b) / 2 + 1, 11, 3, b - 1, 23, 'C', 'K');
  }
  p.both(7, 156, 13, 14, 157, 18, 'L');
  p.box(18, 156, 12, 41, 157, 19, 'K');
  p.box(5, 156, 7, 54, 158, 10, 'C');
  p.box(5, 1, 7, 54, 3, 10, 'C');
  p.both(5, 2, 14, 9, 3, 21, 'R');
  p.box(25, 1, 11, 34, 2, 14, 'W');
  p.box(14, 153, 50, 45, 154, 55, 'K');
  p.box(15, 154, 51, 44, 154, 54, 'W');
  p.both(0, 152, 30, 3, 153, 39, 'K');
  p.paint('P', 'bcde');
  return p.text(
    'A bus, the generic of what carries many (T833): 3 × 8 tiles, the bow toward large y; who drives is on the left (large x), under the roof, behind the wheel; the others on the seats behind.',
    'Autobus',
    {
      P: PAINTS.P,
      b: PAINTS.b,
      c: { color: 'c0562f', name: 'arancione' },
      d: PAINTS.d,
      e: PAINTS.e,
      G: { color: GLASS, alpha: 0.35, name: 'vetri' },
      F: { color: '55504a', name: 'pavimento' },
      ...SEAT,
      K: { color: DARK, name: 'cruscotto, passaruota e fessure' },
      H: { color: '1d1f22', area: 'helm', name: 'volante' },
      T: { color: TYRE, name: 'gomme' },
      C: { color: CHROME, name: 'cromature' },
      L: { color: LAMP, name: 'fari' },
      R: { color: RED, name: 'fanalini' },
      W: { color: 'ece6d6', name: 'fascia e tabella liscia' },
    },
  );
}

/** The programs of the seed's land vehicles, by the id of their model. */
export function landcraftPrograms(): Record<string, { kind: LandKind; xml: string; name: string; seeds: number }> {
  const made: Array<[LandKind, string, string, number]> = [
    ['cart', 'Carro col suo cavallo', cart(), 3],
    ['bicycle', 'Bicicletta', bicycle(), 6],
    ['motorbike', 'Moto', motorbike(), 6],
    ['handcart', 'Carretto a mano', handcart(), 4],
    ['carriage', 'Carrozza col suo cavallo', carriage(), 4],
    ['car', 'Automobile', car(), 6],
    ['van', 'Furgone', van(), 6],
    ['bus', 'Autobus', bus(), 4],
  ];
  return Object.fromEntries(made.map(([kind, name, xml, seeds]) => [SEED_LANDCRAFT[kind]!.model!, { kind, xml, name, seeds }]));
}

/** Every file of the seed this writes: the programs, and the index with their entries after the other vehicles'. */
export function landcraftFiles(index: Record<string, unknown>): Record<string, string> {
  const out: Record<string, string> = {}, made = landcraftPrograms();
  const entries = Object.fromEntries(Object.entries(made).map(([id, { name, seeds }]) => [id, { class: 'landcraft', name, author: 'a mano (Claude Code, T833)', ...(seeds > 1 ? { seeds } : {}) }]));
  for (const [id, { xml }] of Object.entries(made)) out[`models/${id}.xml`] = xml;
  const next: Record<string, unknown> = {};
  for (const [id, info] of Object.entries(index)) {
    if (!entries[id]) next[id] = info;
    if (id === 'railcar') Object.assign(next, entries);
  }
  out['models/index.json'] = JSON.stringify(next, null, 1) + '\n';
  return out;
}
