// The castle of aurora's complexes (T837): the author's fort (lab/mjx/models/handmade/forte-handmade-mj.xml, its part A, the composition at a quarter of
// its scale) as a massing on the grid of bays. What a cell of the fort was, four voxels, a bay is here, two tiles: the fort's towers are two tiles
// across and its walls a tile and a fifth, so a bay is a tower or a bay of wall, the heights are the fort's (walls of two tiles and a half with their
// merlons, towers of four and a half, the keep of nine), and the plan is half as wide, what a block of places holds.
//
// In the order of the fort: the court, a rectangle and what grows from its sides (a union of rectangles, never a corridor); the curtain wall round it,
// a bay deep, with its rooms inside and the way on top; the gate between two towers; towers on every outer corner and in the middle of the long
// stretches; the road in from the gate; the keep as far as possible from it; the stair of stone up to the walls; the hall, the guards' house, the
// chapel against the walls, a bay of court round each. Every seed is another castle.
//
// The kernel never imports this file: seme.ts writes the programs into the module.

/** A column rule, the bottom first (XML writes the layers from the top). */
const col = (cells: string[]) => [...cells].reverse().join(' ');

/**
 * The letters of the plan while it is drawn: `w` the curtain, `t` a tower, `y` a tower of the gate, `g` the gate; `e` a room of the keep, `d` `D`
 * the landing and the flights of its stair; `s` the hall, `c` the chapel, `b` the guards' house with `m` `M` its stair; `v` a bay of the court that
 * stays free (the road, before a stair). None is a letter of the massing.
 */
const PLAN = 'wtygedDscbmMv';

/** What a letter of the plan stands on, storey by storey from the ground (`MASSING_ROLES`), and which typology of the list it wears. */
const RISE: Record<string, { up: string; k: number }> = {
  w: { up: 'HR', k: 0 },
  t: { up: 'iIW', k: 1 },
  y: { up: 'iIIW', k: 1 },
  g: { up: 'poR', k: 1 },
  e: { up: 'HBBBR', k: 2 },
  d: { up: 'qkkkT', k: 2 },
  D: { up: 'QKKKV', k: 2 },
  s: { up: 'HF', k: 3 },
  b: { up: 'HBF', k: 4 },
  m: { up: 'qjF', k: 4 },
  M: { up: 'QJF', k: 4 },
  c: { up: 'HF', k: 5 },
};

/** The typologies of a castle, in the order its symbols name them (`MassingSpec.typologies`), and the wings of its wall. */
export const CASTLE_TYPOLOGIES = ['castello-cortina', 'castello-torre', 'castello-mastio', 'castello-sala', 'castello-guardia', 'castello-cappella'];
export const CASTLE_WINGS = { 'castello-torre': 'castello-cortina' };

const symbol = (k: number) => `#${100 + 4 * k}`;

/** The end of every castle: the plan copied into the layer of the buildings as its typologies, then raised; what is left, the ground round it. */
function raised(letters: string, layers: number): string {
  const rules = [...letters].filter((ch) => RISE[ch]);
  const air = (n: number) => Array(n).fill('A');
  return `<!-- the layer of the buildings: what every column wears -->
  <prl>
    ${rules.map((ch) => `<rule in="${col([ch, ...air(layers)])}" out="${col([ch, ...air(layers - 1), symbol(RISE[ch].k)])}"/>`).join('\n    ')}
  </prl>
  <!-- up: the walls with their way on top, the towers round their winding stair, the gate and its chamber, the keep to its lookout, the houses of the court -->
  <prl>
    ${rules.map((ch) => { const up = [...RISE[ch].up]; return `<rule in="${col([ch, ...air(up.length - 1)])}" out="${col(up)}"/>`; }).join('\n    ')}
    <rule in="${col(['x', 'A'])}" out="${col(['x', 'z'])}"/>
    <rule in="${col(['u', 'A'])}" out="${col(['u', 'Z'])}"/>
  </prl>
  <!-- the court paved, the land outside a green, the road through it to the gate -->
  <prl in="v" out="Y"/>
  <prl in="U" out="G"/>
  <prl in="l" out="G"/>
  <prl in="O" out="G"/>`;
}

const colours = (ks: number[]) => ks.map((k) => `<color symbol="${symbol(k)}" value="808080"/>`).join('\n  ');

/**
 * A body of the court: its footprint's rows, against a wall at -y (`wall`), in a corner of the walls (`corner`, walls at -y and -x) or free in the
 * court (`free`); round it, where no wall is, a bay of court, so whatever it stands on the court stays in one piece.
 */
function body(rows: string[], how: 'wall' | 'corner' | 'free'): string {
  const w = rows[0].length, h = rows.length;
  const inn: string[] = [], out: string[] = [];
  for (let y = -1; y <= h; y++) {
    let a = '', b = '';
    for (let x = -1; x <= w; x++) {
      const inside = x >= 0 && y >= 0 && x < w && y < h;
      if (inside) {
        a += 'Y', b += rows[y][x];
        continue;
      }
      b += '*';
      const north = y < 0, west = x < 0;
      if (north && how !== 'free') a += x >= 0 && x < w ? '~' : '*';
      else if (west && how === 'corner') a += y < h ? '~' : '*';
      else a += '?';
    }
    inn.push(a), out.push(b);
  }
  return `<rule in="${inn.join('/')}" out="${out.join('/')}"/>`;
}

const KEEP = ['eee', 'dee', 'Dee'];

/** The castle of a block of 2 × 2 places (15 × 15 bays, its ring and the cross of streets given back to it). */
export function castleBlockXml(): string {
  const values = `ASUOYGHBRFPqQkKTVjJxuzZiIWpol${PLAN}${[0, 1, 2, 3, 4, 5].map(symbol).join('')}`;
  const yards: string[] = [];
  // The first rectangle of the court, eight sizes; what grows from a side of it, as wide as a hall at least.
  for (const [w, h] of [[8, 7], [9, 6], [8, 6], [7, 7], [9, 7], [10, 5], [10, 6], [8, 5]]) yards.push(`<rule in="${Array(h).fill('l'.repeat(w)).join('/')}" out="${Array(h).fill('Y'.repeat(w)).join('/')}"/>`);
  const grows: string[] = [];
  for (const [w, d] of [[4, 2], [5, 2], [6, 2], [3, 3], [4, 3], [5, 3], [4, 4], [5, 4]]) grows.push(`<rule in="${'Y'.repeat(w)}/${Array(d).fill('l'.repeat(w)).join('/')}" out="${'*'.repeat(w)}/${Array(d).fill('Y'.repeat(w)).join('/')}"/>`);
  return `<sequence values="${values}" symmetry="(xy)">
  ${colours([0, 1, 2, 3, 4, 5])}
  <union symbol="%" values="UlO"/>
  <union symbol="~" values="wt"/>
  <union symbol="?" values="Yv"/>
  <union symbol="^" values="Ul"/>
  <!-- the lot is one ground: where the court may grow (l), two bays from the edge, the wall takes the next -->
  <prl in="S" out="U"/>
  <prl in="^^^/^U^/^^^" out="***/*l*/***"/>
  <!-- the court: a rectangle, then three more from its sides, never a corridor nor a notch left between them -->
  <one steps="1">
    ${yards.join('\n    ')}
  </one>
  <one steps="3">
    ${grows.join('\n    ')}
  </one>
  <all in="YlY" out="YYY"/>
  <all in="YllY" out="YYYY"/>
  <!-- the curtain wall all round it, a bay deep, its corners filled -->
  <prl in="Y[Ul]" out="*w"/>
  <prl in="Y*/*[Ul]" out="**/*w"/>
  <!-- the gate between two towers, on a straight stretch, a bay of wall either side; the road a way in, and out to the edge -->
  <one in="%%%%%/wwwww/*YYY*" out="*****/*ygy*/*****" steps="1"/>
  <prl in="g/Y/Y" out="*/v/v" steps="1"/>
  <all in="%/g" out="v/*"/>
  <all><rule in="%/v/g" out="v/*/*"/><rule in="%/v/v" out="v/*/*"/></all>
  <!-- the towers: on every outer corner, and in the middle of what is left of a long stretch -->
  <all in="*%*/%ww/*wY" out="***/*t*/***"/>
  <one in="wwwwwww" out="***t***"/>
  <!-- the keep, as far as the court lets it from the gate -->
  <one steps="1">
    ${body(KEEP, 'corner')}
    ${body(KEEP, 'wall')}
    ${body(KEEP, 'free')}
    <field for="e" from="g" on="Yv"/>
  </one>
  <!-- the stair of stone up to the way on the walls, along a wall to the one across its end, its foot free -->
  <one steps="1">
    <rule in="*~~*/wYY?/*???" out="****/*uxv/****"/>
    <rule in="*w*/?Y?/?Y?/???" out="***/*u*/*x*/*v*"/>
  </one>
  <!-- the hall, the guards' house, the chapel against the walls -->
  <one steps="1">
    ${body(['ssss', 'ssss'], 'wall')}
    ${body(['ssss', 'ssss'], 'corner')}
    ${body(['ss', 'ss', 'ss', 'ss'], 'corner')}
  </one>
  <one steps="1">
    ${body(['bbb', 'bmM'], 'wall')}
    ${body(['bbb', 'bmM'], 'corner')}
    ${body(['bb', 'mb', 'Mb'], 'corner')}
  </one>
  <one steps="1">
    ${body(['ccc', 'ccc'], 'wall')}
    ${body(['cc', 'cc', 'cc'], 'wall')}
    ${body(['ccc', 'ccc'], 'corner')}
    ${body(['cc', 'cc'], 'wall')}
  </one>
  ${raised(PLAN, 5)}
</sequence>`;
}

/**
 * The castles of the lot of one place (7 × 7 bays, five of them a side): a small rocca, its keep in a corner of the walls, the gate between two towers
 * away from it, the court what is left. Drawn whole, for there is no room to grow: the rows of each, one of eight ways round.
 */
const LOTS: string[][] = [
  ['twwee', 'wYYde', 'wYYDe', 'wvYYw', 'ygywt'],
  ['twwee', 'wYYde', 'wYYDe', 'wYYvw', 'twygy'],
  ['twwee', 'yYYde', 'gvYDe', 'yYYYw', 'twwwt'],
  ['tweee', 'wYedD', 'wYYYw', 'wvYYw', 'ygywt'],
  ['tweee', 'yYedD', 'gvYYw', 'yYYYw', 'twwwt'],
];

/** The castle of the lot of one place. */
export function castleLotXml(): string {
  const values = `ASUOYGHBRFPqQkKTVjJxuzZiIWpol${PLAN}${[0, 1, 2].map(symbol).join('')}`;
  return `<sequence values="${values}" symmetry="(xy)">
  ${colours([0, 1, 2])}
  <!-- the castle whole: its walls, the gate between two towers, the keep in a corner -->
  <one steps="1">
    ${LOTS.map((rows) => `<rule in="${Array(5).fill('UUUUU').join('/')}" out="${rows.join('/')}"/>`).join('\n    ')}
  </one>
  <!-- the road from the gate out to the edge -->
  <all in="[UO]/g" out="v/*"/>
  ${raised('wtygedDv', 5)}
</sequence>`;
}
