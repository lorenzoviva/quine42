// The massings and the typologies of the seed's complexes (T592, M2; ADR-0297; docs/design/strutture-modulari.md § 14.3): the programs and
// the choices of the fifth trial (lab/strutture-modulari/coerenti/masse.ts and edifici.ts, T568), written here once and by `seme.ts` into
// the modules of the structural sets, beside `bricks` (`massings`, `typologies`; the author's D9: the package is a module of the universe,
// the programme of the distribution of the mass too). The kernel never imports this file: it reads the module (src/kernel/complex.ts).
//
// - `neapolis`: T543's insulae («perfect, it stays», the author), with the copy of every palazzo into the layer of the buildings and the
//   choice at the end (under the flow of before, as T543 measured it), the palazzi of one storey split in «bassi» (D6 A), two palazzi of
//   different heights at least on every lot (T615); on lots of their own the brutalist villa with its annexes and the tower of ten storeys
//   (D4 A: a tower on the lot of one place, beside the blocks; the only massing with one building, T615); on a block the shopping centre
//   with its covered gallery (T742, a precinct: never drawn for a place, its typology by id).
// - `aurora` (medieval): never more than three storeys, small houses never stuck together, apart by a lane or a garden; pitched roofs.
// - `steampunk` (orichalcum; T616, ADR-0318: the Victorian London): fronts of narrow houses on the streets, two bays wide, touching in a
//   row, two to four storeys of heights that differ from house to house, the corner tower with its dome at the end of a row (one a complex),
//   the twins apart by a lane with the iron bridge between their terraces, the fire escapes of iron in the yards behind.

import type { Setting } from './builders';
import { CASTLE_TYPOLOGIES, CASTLE_WINGS, castleBlockXml, castleLotXml } from './castle';

// The choice of the typologies is the kernel's (T594): the same node it adds to a massing the Architect writes.
export { choiceXml, type Draw } from '../../src/kernel/massing';
import { choiceXml, type Draw } from '../../src/kernel/massing';
import type { MassingPremises, QuarterSpec, UnderPremises, WorkPremise } from '../../src/kernel/complex';

// ---------------------------------------------------------------- neapolis: T543's insulae

/** T543's massing (lab/strutture-modulari/grande/massa.ts), as it was measured: insulae around a courtyard, palazzi of one to four storeys. */
export const T543_MASSING = `<sequence values="ASUYOwxsabcdmnoefgEFGHBRqQkKTVPNZ" symmetry="(xy)">
  <union symbol="~" values="SO"/>
  <!-- the ring of building along the streets, two bays deep; the rest of the lot is the courtyard -->
  <prl in="~U" out="*w"/>
  <prl in="wU" out="wx"/>
  <!-- palazzi along the front: seeds of four heights, grown in turn along the front, the back row as its front -->
  <prl in="w" out="s" p="0.13" steps="1"/>
  <prl in="s" out="d" p="0.2" steps="1"/>
  <prl in="s" out="c" p="0.35" steps="1"/>
  <prl in="s" out="b" p="0.5" steps="1"/>
  <prl in="s" out="a"/>
  <one>
    <rule in="aw" out="aa"/>
    <rule in="bw" out="bb"/>
    <rule in="cw" out="cc"/>
    <rule in="dw" out="dd"/>
  </one>
  <prl in="w" out="a"/>
  <all>
    <rule in="ax" out="aa"/>
    <rule in="bx" out="bb"/>
    <rule in="cx" out="cc"/>
    <rule in="dx" out="dd"/>
  </all>
  <prl in="x" out="a"/>
  <!-- one stair core per palazzo of two storeys or more, where three bays of it stand side by side; the palazzo is marked as served -->
  <markov>
    <all>
      <rule in="Gd" out="Go"/>
      <rule in="gd" out="go"/>
      <rule in="od" out="oo"/>
      <rule in="Fc" out="Fn"/>
      <rule in="fc" out="fn"/>
      <rule in="nc" out="nn"/>
      <rule in="Eb" out="Em"/>
      <rule in="eb" out="em"/>
      <rule in="mb" out="mm"/>
    </all>
    <one>
      <rule in="ddd/ddd" out="ogG/ooo"/>
      <rule in="ccc/ccc" out="nfF/nnn"/>
      <rule in="bbb/bbb" out="meE/mmm"/>
    </one>
  </markov>
  <!-- a palazzo with no room for a core stays of one storey -->
  <prl>
    <rule in="b" out="a"/>
    <rule in="c" out="a"/>
    <rule in="d" out="a"/>
  </prl>
  <!-- up: every bay of a palazzo its storeys and its roof, the core its segments and the turret on the roof -->
  <prl>
    <rule in="A a" out="R H"/>
    <rule in="A A m" out="R B H"/>
    <rule in="A A A n" out="R B B H"/>
    <rule in="A A A A o" out="R B B B H"/>
    <rule in="A A e" out="T k q"/>
    <rule in="A A E" out="V K Q"/>
    <rule in="A A A f" out="T k k q"/>
    <rule in="A A A F" out="V K K Q"/>
    <rule in="A A A A g" out="T k k k q"/>
    <rule in="A A A A G" out="V K K K Q"/>
  </prl>
  <!-- a bay of a palazzo that no other bay of its storey touches (a core beside it, the air around) is the roof of its column: it would
       have no way in; what stood above it is air -->
  <union symbol="!" values="ARKQVNT"/>
  <markov>
    <all in="*!*/!B!/*!*" out="***/*R*/***"/>
    <all in="R R" out="A R"/>
    <all in="B A" out="A A"/>
    <all in="R A" out="A A"/>
  </markov>
  <!-- the courtyard, and the androne that reaches it from the street, one for every courtyard that can have one -->
  <prl in="U" out="Y"/>
  <markov>
    <all in="ZY" out="ZZ"/>
    <one in="~/H/H/Y" out="*/P/P/Z"/>
  </markov>
  <prl in="Z" out="Y"/>
  <!-- some porticoes on the streets; bridges over a street on the first storey and between two roofs, only where the air is on their two sides (never two crossing) -->
  <prl in="SH" out="SP" p="0.12" steps="1"/>
  <prl in="PHP" out="PPP" steps="1"/>
  <prl in="*A*/BAB/*A* ***/*S*/***" out="***/BNB/*** ***/***/***" p="0.3" steps="1"/>
  <prl in="*A*/RAR/*A*" out="***/RNR/***" p="0.35" steps="1"/>
  <prl in="NN" out="AA" steps="1"/>
  <prl in="O" out="Y"/>
</sequence>`;

/** T543's palazzi by their height class: the letter of the palazzo (a one storey; m e E two, n f F three, o g G four: rooms, core). */
const NEAPOLIS_CLASSES = ['a', 'meE', 'nfF', 'ogG'];
/** The copy of a palazzo's letter into the layer of the buildings, just before the storeys are raised (the layer is the sixth). */
const COPY = `<prl>
    ${[...'amnoeEfFgG'].map((ch) => `<rule in="A A A A A ${ch}" out="${ch} A A A A ${ch}"/>`).join('\n    ')}
  </prl>
  <!-- up:`;

/**
 * Two palazzi of different heights side by side on every lot (T615, D1 of T596): a seed `s` with its partner `z` before T543's seeds, the
 * seed taking its height as T543's do and `z` another one. Without it one seed of four, alone or with others of its height, grew into a
 * palazzo all around the courtyard (one building on the lot of a place, on a quarter of the seeds).
 */
const PAIR = `<one in="ww" out="sz" steps="1"/>
  <prl in="s" out="d" p="0.2" steps="1"/>
  <prl in="s" out="c" p="0.35" steps="1"/>
  <prl in="s" out="b" p="0.5" steps="1"/>
  <prl in="s" out="a"/>
  <one>
    ${[...'abcd'].flatMap((h) => [...'abcd'].filter((o) => o !== h).map((o) => `<rule in="${h}z" out="${h}${o}"/>`)).join('\n    ')}
  </one>
  <prl in="w" out="s" p="0.13" steps="1"/>`;

/** T543's program with the copy and the choice (the palazzi of one storey split into buildings of their own, the «bassi», D6 A). */
export function neapolisXml(draw: Draw): string {
  const choice = choiceXml(draw, NEAPOLIS_CLASSES, { 0: 0.22 });
  return T543_MASSING.replace('values="ASUYOwxsabcdmnoefgEFGHBRqQkKTVPNZ"', `values="ASUYOwxsabcdmnoefgEFGHBRqQkKTVPNZz${choice.symbols}"`)
    .replace('<prl in="w" out="s" p="0.13" steps="1"/>', PAIR)
    .replace('<!-- up:', COPY)
    .replace(/<\/sequence>\s*$/, `  <!-- T568: the choice, once per palazzo, on the layer of the buildings -->\n  ${choice.xml}\n</sequence>`);
}

// ---------------------------------------------------------------- the new massings (under the contract's semantics)

/** A column rule, the bottom first (XML writes the layers from the top). */
const col = (cells: string[]) => [...cells].reverse().join(' ');

/**
 * A rule that places a footprint where its border is free (a street, the ring, a free bay: never another building), so no two buildings
 * touch: `inner` the footprint's rows, `stair` the column of an outdoor stair of two bays beyond its first row (its foot `x`, its head `u`
 * against the building), and before its foot the bay one climbs it from, kept free as a lane (`L`).
 */
function placeRule(inner: string[], p: number, stair?: number): string {
  const h = inner.length, w = inner[0].length;
  const rows: string[] = [], out: string[] = [];
  if (stair !== undefined) {
    rows.push([...Array(w + 2)].map((_v, x) => (x === stair + 1 ? '[USOL]' : '*')).join(''));
    out.push([...Array(w + 2)].map((_v, x) => (x === stair + 1 ? 'L' : '*')).join(''));
    rows.push([...Array(w + 2)].map((_v, x) => (x === stair + 1 ? '[USO]' : '*')).join(''));
    out.push([...Array(w + 2)].map((_v, x) => (x === stair + 1 ? 'x' : '*')).join(''));
  }
  for (let y = 0; y < h + 2; y++) {
    let r = '', o = '';
    for (let x = 0; x < w + 2; x++) {
      const inside = x > 0 && y > 0 && x <= w && y <= h;
      r += inside ? 'U' : stair !== undefined && y === 0 && x === stair + 1 ? '[USO]' : '[USOL]';
      o += inside ? inner[y - 1][x - 1] : stair !== undefined && y === 0 && x === stair + 1 ? 'u' : '*';
    }
    rows.push(r), out.push(o);
  }
  return `<rule in="${rows.join('/')}" out="${out.join('/')}" p="${p}"/>`;
}

/** The copy of a footprint's letters into the layer of the buildings (`storeys` layers over the ground), mapped to the building's class. */
function copyRules(letters: Record<string, string>, storeys: number): string {
  return Object.entries(letters)
    .map(([ch, cls]) => `<rule in="${col([ch, ...Array(storeys).fill('A')])}" out="${col([ch, ...Array(storeys - 1).fill('A'), cls])}"/>`)
    .join('\n    ');
}

/**
 * The houses of aurora: apart, at most three storeys, the core in a corner (the stair inside: the author's 29/11, T593), the «profferlo»
 * (the stair outside) on at most `stairs` of them, gardens around, every roof pitched.
 */
export function auroraXml(draw: Draw, o: { houses: number; storeys: number; stairs: number }): string {
  const choice = choiceXml(draw, ['a', 'b', 'c']);
  return `<sequence values="ASUOYGHBRFqQkKjJxuzZLabcdDeE${choice.symbols}" symmetry="(xy)">
  <!-- the houses, apart, their stair inside (the core); then, where there is still room, at most ${o.stairs} with the profferlo (T593: the
       count decides, not p: under the contract's semantics a rule's p in a one is no weight) -->
  <one steps="${o.houses}">
    ${placeRule(['aaa', 'aaa', 'aaa'], 1)}
    ${placeRule(['bbb', 'dbb', 'Dbb'], 1)}
    ${placeRule(['ccc', 'ecc', 'Ecc'], 1)}
    ${placeRule(['aa', 'aa', 'aa'], 1)}
    ${placeRule(['aa', 'aa'], 1)}
  </one>${o.stairs ? `
  <one steps="${o.stairs}">
    ${placeRule(['bb', 'bb', 'bb'], 1, 0)}
    ${placeRule(['bbb', 'bbb'], 1, 1)}
    ${placeRule(['bb', 'bb'], 1, 0)}
  </one>` : ''}
  <!-- the layer of the buildings: every house its class (the core's bays the house's) -->
  <prl>
    ${copyRules({ a: 'a', b: 'b', d: 'b', D: 'b', c: 'c', e: 'c', E: 'c' }, o.storeys)}
  </prl>
  <!-- up: the storeys, the core's segments without the turret, the stair's top, the slab of the pitched roof -->
  <prl>
    <rule in="${col(['a', 'A'])}" out="${col(['H', 'F'])}"/>
    <rule in="${col(['b', 'A', 'A'])}" out="${col(['H', 'B', 'F'])}"/>
    <rule in="${col(['c', 'A', 'A', 'A'])}" out="${col(['H', 'B', 'B', 'F'])}"/>
    <rule in="${col(['d', 'A', 'A'])}" out="${col(['q', 'j', 'F'])}"/>
    <rule in="${col(['D', 'A', 'A'])}" out="${col(['Q', 'J', 'F'])}"/>
    <rule in="${col(['e', 'A', 'A', 'A'])}" out="${col(['q', 'k', 'j', 'F'])}"/>
    <rule in="${col(['E', 'A', 'A', 'A'])}" out="${col(['Q', 'K', 'J', 'F'])}"/>
    <rule in="${col(['x', 'A'])}" out="${col(['x', 'z'])}"/>
    <rule in="${col(['u', 'A'])}" out="${col(['u', 'Z'])}"/>
  </prl>
  <!-- the free bays are gardens; the ring, the block's streets and the stairs' approaches lanes -->
  <prl in="U" out="G"/>
  <prl in="O" out="S"/>
  <prl in="L" out="S"/>
  <!-- the choice: once per house -->
  ${choice.xml}
</sequence>`;
}

/**
 * The letters of the steampunk's houses (T616): the rooms of a house of two, three, four storeys (`b c d`, also its class on the layer of the
 * buildings), the landing and the flights of its core without the turret (`i a`, `m v`, `p w`) and with it (`e r`, `f s`, `g t`); the corner
 * tower's rooms, landing and flights (`n E D`). Never `x u z Z L`: the fire escape's and the lanes'.
 */
const HOUSE = [
  { h: 'b', n: 2, land: 'i', flight: 'a', landT: 'e', flightT: 'r' },
  { h: 'c', n: 3, land: 'm', flight: 'v', landT: 'f', flightT: 's' },
  { h: 'd', n: 4, land: 'p', flight: 'w', landT: 'g', flightT: 't' },
] as const;
const TOWER = { h: 'n', land: 'E', flight: 'D' } as const;

/**
 * A layout of the steampunk (T616): rows of cells, a cell a token separated by spaces — `1`-`3` a room of the house with that index, and after
 * the index `<` the landing and `[` the flights of its core (`>` `]` with the turret: the house's roof a terrace), `n E D` the tower's room,
 * landing and flights, `L` a lane between two houses (where a bridge may cross), `.` a bay that stays free — on a footprint whose first row
 * gives onto a street or the ring (the front) and whose border is free (a street, the ring, a lane, a free bay: never another building's).
 */
type Layout = string[];

/** The rule that places a layout with the houses of the given heights (an index into `HOUSE` for each house of it). */
function layoutRule(rows: Layout, heights: readonly number[], p = 1): string {
  const cells = rows.map((r) => r.split(' '));
  const h = cells.length, w = cells[0].length;
  const inn: string[] = [], out: string[] = [];
  for (let y = 0; y < h + 2; y++) {
    let r = '', o = '';
    for (let x = 0; x < w + 2; x++) {
      if (!(x > 0 && y > 0 && x <= w && y <= h)) {
        // The front on a street or on the ring (T616: a shop's door, the portone, the front facade), the rest free.
        r += y === 0 ? '[SO]' : '[USOL]';
        o += '*';
        continue;
      }
      const t = cells[y - 1][x - 1];
      r += 'U';
      const k = /^[123]/.test(t) ? HOUSE[heights[Number(t[0]) - 1]] : undefined;
      if (k) o += t[1] === '<' ? k.land : t[1] === '[' ? k.flight : t[1] === '>' ? k.landT : t[1] === ']' ? k.flightT : k.h;
      else o += t === '.' ? '*' : t;
    }
    inn.push(r), out.push(o);
  }
  return `<rule in="${inn.join('/')}" out="${out.join('/')}"${p === 1 ? '' : ` p="${p}"`}/>`;
}

/** Every sequence of `n` heights (indices into `HOUSE`) where two houses side by side differ (one building each, never one house of two). */
function heightRows(n: number): number[][] {
  const out: number[][] = [];
  const go = (row: number[]) => {
    if (row.length === n) return void out.push(row);
    for (const k of [0, 1, 2]) if (!row.length || row[row.length - 1] !== k) go([...row, k]);
  };
  go([]);
  return out;
}

/**
 * The layouts of the steampunk's complexes (T616, the author's of 29/11 and 30/11: the Victorian London with the steampunk details), each a
 * front of houses on a street with its back to a yard. The houses are narrow, two bays wide and three deep, the core at a side, the bay before
 * its landing at the front; the houses of a row touch, their heights differ from house to house (two to four storeys). The corner tower,
 * three bays a side, with its dome and its clocks, ends a row (the accent of a complex, never every building). Two houses apart by a lane,
 * the same height and their terraces, wait for the bridge of iron between them.
 */
const LAYOUTS: Array<{ name: string; rows: Layout; houses: number; twins?: true; mirror?: true; tower?: true }> = [
  // A row of two, the cores outside (the mirror twins of the Victorian semis): a pair of heights and its mirror are one.
  { name: 'coppia', rows: ['1 1 2 2', '1< 1 2 2<', '1[ 1 2 2['], houses: 2, mirror: true },
  // A row of three, the core on the left of each but the last.
  { name: 'schiera', rows: ['1 1 2 2 3 3', '1< 1 2< 2 3 3<', '1[ 1 2[ 2 3 3['], houses: 3 },
  // The corner tower at the end of a row of one, its core and the house's here or there (three ways: the accent comes more often).
  { name: 'torre', rows: ['n n n 1 1', 'E n n 1 1<', 'D n n 1 1['], houses: 1, tower: true },
  { name: 'torre-casa', rows: ['n n n 1 1', 'E n n 1< 1', 'D n n 1[ 1'], houses: 1, tower: true },
  { name: 'torre-scala', rows: ['n n n 1 1', 'n n E 1 1<', 'n n D 1 1['], houses: 1, tower: true },
  // Two houses apart by a lane, the same height, both with their terraces: the bridge's; the cores outside, or by the lane.
  { name: 'vicolo', rows: ['1 1 L 2 2', '1> 1 L 2 2>', '1] 1 L 2 2]'], houses: 2, twins: true },
  { name: 'vicolo-dentro', rows: ['1 1 L 2 2', '1 1> L 2> 2', '1 1] L 2] 2'], houses: 2, twins: true },
];

/**
 * The massing of the steampunk's complexes (T616): `fronts` layouts where they fit (a lot of a place takes one, a block one a quarter and
 * more), the fire escapes of iron against `escapes` houses to a door on their first storey, the turret on some cores (their roofs a terrace
 * with its iron railing, the «terrazzino»), the houses up to their storeys and the tower to `tower` storeys (its roof the slab of its dome),
 * then up to `bridges` bridges of wrought iron between two terraces at the same height across a lane or a street; the choice of the
 * typologies once per house (`houses`) and once per tower (`towers`).
 */
export function rowsXml(houses: Draw, towers: Draw, o: { fronts: number; escapes: number; bridges: number; tower: number; towerWays: number; turrets: number; storeys: number }): string {
  const choice = choiceXml(houses, HOUSE.map((k) => k.h));
  const towerChoice = choiceXml(towers, [TOWER.h], {}, 3);
  // Under the contract's semantics a `one` draws among its matches alike (a rule's p does not weigh): the layouts are drawn by how many
  // ways each has to stand, the heights of its houses and its places on the ground; a mirror layout's pair of heights is one way.
  const rules = (tower: boolean) =>
    LAYOUTS.filter((l) => (tower ? !l.tower || LAYOUTS.filter((t) => t.tower).indexOf(l) < o.towerWays : !l.tower)).flatMap((l) => {
      const seqs = l.twins ? [0, 1, 2].map((k) => [k, k]) : heightRows(l.houses).filter((hs) => !l.mirror || hs.join() <= [...hs].reverse().join());
      return seqs.map((hs) => layoutRule(l.rows, hs, 1));
    });
  const rooms = HOUSE.map((k) => k.h).join('') + TOWER.h;
  const copy: Record<string, string> = { [TOWER.h]: TOWER.h, [TOWER.land]: TOWER.h, [TOWER.flight]: TOWER.h };
  for (const k of HOUSE) for (const ch of [k.h, k.land, k.flight, k.landT, k.flightT]) copy[ch] = k.h;
  const up: string[] = [];
  for (const k of HOUSE) {
    const mid = (ch: string) => Array(Math.max(0, k.n - 2)).fill(ch);
    up.push(`<rule in="${col([k.h, ...Array(k.n).fill('A')])}" out="${col(['H', ...Array(k.n - 1).fill('B'), 'F'])}"/>`);
    up.push(`<rule in="${col([k.land, ...Array(k.n).fill('A')])}" out="${col(['q', ...mid('k'), 'j', 'F'])}"/>`);
    up.push(`<rule in="${col([k.flight, ...Array(k.n).fill('A')])}" out="${col(['Q', ...mid('K'), 'J', 'F'])}"/>`);
    up.push(`<rule in="${col([k.landT, ...Array(k.n).fill('A')])}" out="${col(['q', ...mid('k'), 'k', 'T'])}"/>`);
    up.push(`<rule in="${col([k.flightT, ...Array(k.n).fill('A')])}" out="${col(['Q', ...mid('K'), 'K', 'V'])}"/>`);
  }
  const t = o.tower;
  const midT = (ch: string) => Array(Math.max(0, t - 2)).fill(ch);
  return `<sequence values="ASUOYGHBRFqQkKTVjJNxuzZL${rooms}${HOUSE.map((k) => k.land + k.flight + k.landT + k.flightT).join('')}${TOWER.land}${TOWER.flight}${choice.symbols}${towerChoice.symbols}" symmetry="(xy)">
  <!-- the fronts of houses on the streets, a row, a pair apart by a lane, the corner tower at the end of a row (T616): the first may be the
       tower's, the others never (one accent a complex) -->
  <one steps="1">
    ${rules(true).join('\n    ')}
  </one>${o.fronts > 1 ? `
  <one steps="${o.fronts - 1}">
    ${rules(false).join('\n    ')}
  </one>` : ''}
  <!-- the fire escapes of iron against the back or the side of a house, to a door on its first storey; the approach to their foot free -->
  <one steps="${o.escapes}">
    <rule in="[${rooms}]UUU" out="*uxL"/>
    <rule in="[${rooms}]UU[SO]" out="*ux*"/>
  </one>
  <!-- the turret on some cores: the house's roof a terrace with its iron railing, the «terrazzino» -->
  <prl steps="1">
    ${HOUSE.map((k) => `<rule in="${k.land}${k.flight}" out="${k.landT}${k.flightT}" p="${o.turrets}"/>`).join('\n    ')}
  </prl>
  <prl>
    ${copyRules(copy, o.storeys)}
  </prl>
  <!-- up: the houses and the fire escapes to the first storey -->
  <prl>
    ${up.join('\n    ')}
    <rule in="${col(['x', 'A'])}" out="${col(['x', 'z'])}"/>
    <rule in="${col(['u', 'A'])}" out="${col(['u', 'Z'])}"/>
  </prl>
  <!-- a house whose core has the turret: its roof is a terrace (R), the turret's door opens on it; the others' stay pitched (F) -->
  <all in="TF" out="TR"/>
  <all in="VF" out="VR"/>
  <all in="RF" out="RR"/>
  <!-- the corner tower, after the terraces (its roof the slab of the dome, never a terrace): ${t} storeys -->
  <prl>
    <rule in="${col([TOWER.h, ...Array(t).fill('A')])}" out="${col(['H', ...Array(t - 1).fill('B'), 'F'])}"/>
    <rule in="${col([TOWER.land, ...Array(t).fill('A')])}" out="${col(['q', ...midT('k'), 'j', 'F'])}"/>
    <rule in="${col([TOWER.flight, ...Array(t).fill('A')])}" out="${col(['Q', ...midT('K'), 'J', 'F'])}"/>
  </prl>
  <!-- the bridges of wrought iron between two terraces at the same height, across a lane or a street, the air on their two sides -->
  <one in="*A*/RAR/*A*" out="***/RNR/***" steps="${o.bridges}"/>
  <prl in="U" out="Y"/>
  <prl in="O" out="S"/>
  <prl in="L" out="Y"/>
  <!-- the choice: once per house, once per tower -->
  ${choice.xml}
  ${towerChoice.xml}
</sequence>`;
}

/**
 * The villa of neapolis (of the rich, brutalist): 3 × 3 bays and two storeys in a corner of its garden, the core up to the turret, its roof a
 * terrace; its annex of one bay and one storey along the street, the garage or the studio with its terrace (T615: the lot of a place is a small
 * quarter, never one house alone on it; T721, TM5: a building of one bay is an annex, never lived in, one beside a house, and an annex of
 * one bay wide and longer, the garage and the guests' of before, had no room to live in).
 */
export function villaXml(draw: Draw, storeys: number): string {
  const choice = choiceXml(draw, ['v', 'g']);
  return `<sequence values="ASUOYGHBRFqQkKTVvwWg${choice.symbols}" symmetry="(xy)">
  <!-- the villa in a corner of the lot (T615: never alone on it), the core on the street or on the garden -->
  <one>
    <rule in="OOOOO/OUUUU/OUUUU/OUUUU/OUUUU" out="*****/*vvv*/*wvv*/*Wvv*/*****"/>
    <rule in="OOOOO/OUUUU/OUUUU/OUUUU/OUUUU" out="*****/*vvv*/*vvw*/*vvW*/*****"/>
  </one>
  <!-- the annex of one bay and one storey, apart from the villa by the garden: the garage, the studio (T721: one, never lived in) -->
  <one steps="1">
    ${placeRule(['g'], 1)}
  </one>
  <prl>
    ${copyRules({ v: 'v', w: 'v', W: 'v', g: 'g' }, storeys)}
  </prl>
  <prl>
    <rule in="${col(['g', 'A'])}" out="${col(['H', 'R'])}"/>
    <rule in="${col(['v', 'A', 'A'])}" out="${col(['H', 'B', 'R'])}"/>
    <rule in="${col(['w', 'A', 'A'])}" out="${col(['q', 'k', 'T'])}"/>
    <rule in="${col(['W', 'A', 'A'])}" out="${col(['Q', 'K', 'V'])}"/>
  </prl>
  <prl in="U" out="G"/>
  <prl in="O" out="S"/>
  ${choice.xml}
</sequence>`;
}

/**
 * The shopping centre of neapolis (T742, the precincts of docs/design/catena-delle-scale.md § 4.7): one building on the lot of a block, 11 × 7
 * bays over the middle of it and across its cross of streets, two storeys under one low hipped roof (no terrace: the props of a terrace, the
 * laundry, the antennas, are a home's); the stair core inside, in the middle of a long side, its landing's door on the middle row, where the
 * plan draws the covered gallery from one end of the building to the other (`terra-galleria`, `piano-galleria`); what is left of the cross
 * of streets leads to the two ends of the gallery, the rest of the block is the street where one parks. The window of its one rule is the
 * prepared ground around the crossing (a full row and a full column of street), so it stands there and only there, along x or along y.
 */
export function galleriaXml(draw: Draw): string {
  const choice = choiceXml(draw, ['m']);
  const W = 11, D = 7, mid = 5, row = 3;
  const ground = [...Array(D)].map((_v, r) => [...Array(W)].map((_w, c) => (r === row || c === mid ? 'S' : 'U')).join(''));
  const footprint = [...Array(D)].map((_v, r) => [...Array(W)].map((_w, c) => (c === mid && r === row - 2 ? 'W' : c === mid && r === row - 1 ? 'w' : 'm')).join(''));
  return `<sequence values="ASUOHBFqQjJmwW${choice.symbols}" symmetry="(xy)">
  <!-- the building over the crossing of the block's streets: its rooms, the landing of its core (w) before the middle row, the flights (W) -->
  <one in="${ground.join('/')}" out="${footprint.join('/')}" steps="1"/>
  <prl>
    ${copyRules({ m: 'm', w: 'm', W: 'm' }, 3)}
  </prl>
  <!-- up: two storeys of rooms under the slab of the roof, the core to its top -->
  <prl>
    <rule in="${col(['m', 'A', 'A'])}" out="${col(['H', 'B', 'F'])}"/>
    <rule in="${col(['w', 'A', 'A'])}" out="${col(['q', 'j', 'F'])}"/>
    <rule in="${col(['W', 'A', 'A'])}" out="${col(['Q', 'J', 'F'])}"/>
  </prl>
  <!-- the rest of the block, the ring with it, is the street where one parks -->
  <prl in="U" out="S"/>
  <prl in="O" out="S"/>
  ${choice.xml}
</sequence>`;
}

/** The tower of neapolis (brutalist, D4 A): 4 × 4 bays and `floors` storeys on pilotis, the core up to the turret, the roof a terrace. */
export function towerXml(draw: Draw, floors: number): string {
  const choice = choiceXml(draw, ['t']);
  const n = floors;
  return `<sequence values="ASUOYGHBRFPqQkKTVtwW${choice.symbols}" symmetry="(xy)">
  <one>
    <rule in="UUUU/UUUU/UUUU/UUUU" out="tttt/twtt/tWtt/tttt"/>
  </one>
  <prl>
    ${copyRules({ t: 't', w: 't', W: 't' }, n + 1)}
  </prl>
  <prl>
    <rule in="${col(['t', ...Array(n).fill('A')])}" out="${col(['P', ...Array(n - 1).fill('B'), 'R'])}"/>
    <rule in="${col(['w', ...Array(n).fill('A')])}" out="${col(['q', ...Array(n - 1).fill('k'), 'T'])}"/>
    <rule in="${col(['W', ...Array(n).fill('A')])}" out="${col(['Q', ...Array(n - 1).fill('K'), 'V'])}"/>
  </prl>
  <prl in="U" out="Y"/>
  <prl in="O" out="S"/>
  ${choice.xml}
</sequence>`;
}

// ---------------------------------------------------------------- the station of the void (T597, M7)

/**
 * A station of the void (T597, M7; D11 A to T568; ADR-0233: a station is a squared land of floor in the void): on the lot of one of its
 * places, the domed hall (3 × 3 bays, two storeys, the core inside, its dome the roof), the low module of the hull beside it (`modules`, one,
 * never where the setting wants every building of two storeys: 2 × 2 bays where there is room, else of one bay, an annex; T721, TM5: the
 * modules one bay wide of before had no room to live in), apart by the decks; from every building a pier runs straight out to the edge of
 * the lot, to the station's floor around. The open bays a yard of plates, or (`green`) the gardens of the station.
 */
export function stationXml(hall: Draw, hull: Draw | undefined, o: { modules: number; green: boolean; piers: number }): string {
  const halls = choiceXml(hall, ['b'], {}, 1);
  const hulls = hull ? choiceXml(hull, ['a']) : undefined;
  return `<sequence values="ASUOYGHBRFqQjJLabdDe${halls.symbols}${hulls?.symbols ?? ''}" symmetry="(xy)">
  <!-- the domed hall first, its core inside -->
  <one steps="1">
    ${placeRule(['bbb', 'dbb', 'Dbb'], 1)}
  </one>${hull && o.modules ? `
  <!-- the module of the hull, where there is room, apart: 2 × 2 bays, or one bay (an annex, T721) -->
  <one steps="${o.modules}">
    ${placeRule(['aa', 'aa'], 1)}
    ${placeRule(['a'], 1)}
  </one>` : ''}
  <!-- the piers: from a side of a building straight out to the ring (the station around), a head that walks and leaves the deck behind -->
  <one steps="${o.piers}">
    <rule in="[abdD]U" out="*e"/>
  </one>
  <one in="[abdDL]eU" out="*Le"/>
  <prl in="e" out="L"/>
  <!-- the layer of the buildings: the hall's core is the hall's -->
  <prl>
    ${copyRules({ a: 'a', b: 'b', d: 'b', D: 'b' }, 5)}
  </prl>
  <!-- up: the hall two storeys and the slab of its dome, the core to its top; a module a storey and its low roof -->
  <prl>
    <rule in="${col(['a', 'A'])}" out="${col(['H', 'F'])}"/>
    <rule in="${col(['b', 'A', 'A'])}" out="${col(['H', 'B', 'F'])}"/>
    <rule in="${col(['d', 'A', 'A'])}" out="${col(['q', 'j', 'F'])}"/>
    <rule in="${col(['D', 'A', 'A'])}" out="${col(['Q', 'J', 'F'])}"/>
  </prl>
  <prl in="U" out="${o.green ? 'G' : 'Y'}"/>
  <prl in="O" out="S"/>
  <prl in="L" out="S"/>
  <!-- the choice: once per building, the hall's typologies and the hull's -->
  ${halls.xml}${hulls ? `\n  ${hulls.xml}` : ''}
</sequence>`;
}

// ---------------------------------------------------------------- the typologies (T568's, the values in English)

export interface ToolTypology {
  id: string;
  name: string;
  use: 'dwelling' | 'shop' | 'tavern' | 'saloon' | 'bar' | 'restaurant' | 'inn';
  palette: Record<'wall' | 'wall2' | 'trim' | 'frame' | 'shutter' | 'roof' | 'roof2' | 'terrace' | 'core' | 'slab' | 'accent' | 'sign', string> & { glass?: string };
  window: 'shutters' | 'framed' | 'ribbon' | 'glazing' | 'small' | 'twin' | 'arched' | 'porthole' | 'slit';
  pitch: 1 | 2 | 0.5;
  sill: number;
  height: number;
  width: number;
  balconies: 'none' | 'first' | 'all' | 'top';
  courses: boolean;
  cornice: 'cornice' | 'plain' | 'eaves' | 'none';
  plinth: 'basalt' | 'rusticated' | 'stone' | 'brick' | 'none';
  ground: 'shops' | 'dwelling' | 'pilotis';
  roof: 'pitched' | 'hipped' | 'dome';
  slope: 1 | 0.5;
  dormers: boolean;
  chimneys: number;
  timber: boolean;
  texture: 'smooth' | 'stone' | 'brick' | 'concrete';
  signs: boolean;
  panels?: boolean;
  fins?: boolean;
  /** How the stair core reads from outside (T593): the rooms' windows (absent), a tall slit a storey, none. */
  stairwell?: 'windows' | 'strip' | 'blind';
  /** Whether its rooms may take the mezzanine (absent: they may). */
  mezzanine?: boolean;
  /** The functions of its rooms (T593), the largest first; absent, the kernel's of its use. */
  rooms?: { ground?: RoomFunction[]; upper?: RoomFunction[] };
  /** The steampunk's ornaments (T616): the clocks, the gears, the copper pipes, the iron stacks, the lantern on the dome. */
  clock?: boolean;
  gears?: boolean;
  pipes?: boolean;
  stacks?: number;
  lantern?: boolean;
  /** The storeys of the buildings it dresses (T689): a quarter draws it only for those. */
  storeys?: { min?: number; max?: number };
  /** The massings whose buildings it dresses besides those whose program draws it (T595); the precinct's typology says its massing (T742). */
  massings?: string[];
  /** What defends (T837): a building that encloses, its roof a way; entered from its court; merlons on its parapets; the cells under it. */
  walk?: boolean;
  entry?: 'court';
  parapet?: 'merlons';
  relief?: number;
  cellar?: string;
}

type RoomFunction = 'entrance' | 'living' | 'bedroom' | 'kitchen' | 'bathroom' | 'storeroom' | 'shop' | 'tavern' | 'saloon' | 'bar' | 'dining-hall' | 'hotel-room';

type PaletteOf = ToolTypology['palette'];
const P = (p: Partial<PaletteOf> & Pick<PaletteOf, 'wall' | 'trim' | 'roof'>): PaletteOf => ({
  wall2: p.wall,
  frame: '2e2a26',
  shutter: '2a6b34',
  roof2: p.roof,
  terrace: 'cbbfae',
  core: p.wall,
  slab: 'a89880',
  accent: p.trim,
  sign: '7a2e22',
  ...p,
});

const BASE: Omit<ToolTypology, 'id' | 'name' | 'use' | 'palette' | 'window'> = {
  pitch: 1, sill: 8, height: 14, width: 10, balconies: 'none', courses: true, cornice: 'plain', plinth: 'none', ground: 'dwelling', roof: 'hipped', slope: 0.5, dormers: false, chimneys: 1, timber: false, texture: 'smooth', signs: false,
};

/**
 * The typologies of neapolis (T593, the author's 29/11): both architectures, T568's palazzine and T543's (the ground storey of brick, «the
 * facades of marble of Rome», the stairwell read from outside), with a brutalist touch: the colours colder and greyer (concrete, asphalt,
 * the grey of the nineties), the tenements and the slab of bare concrete, the brutalist villa and tower.
 */
const NEAPOLIS: ToolTypology[] = [
  // T568's palazzine, the colours gone colder.
  { ...BASE, id: 'palazzina-ocra', name: 'palazzina d’intonaco ocra spento, persiane verdi, balconi al piano nobile, botteghe', use: 'shop', window: 'shutters', balconies: 'first', cornice: 'cornice', plinth: 'basalt', ground: 'shops', signs: true, palette: P({ wall: 'c2a372', wall2: '5e5c5a', trim: 'ddd6c6', roof: 'a0614a', roof2: '8c5642', shutter: '3d5e48', core: 'b39a70' }) },
  { ...BASE, id: 'palazzina-rosa', name: 'palazzina rosa antico, finestre incorniciate, un balcone a ogni piano', use: 'dwelling', window: 'framed', balconies: 'all', cornice: 'cornice', plinth: 'rusticated', palette: P({ wall: 'c9a39c', wall2: 'b8948d', trim: 'e8e4dc', roof: 'a0614a', roof2: '8c5642', shutter: '465a4c', frame: '3a302a', core: 'b8948d' }) },
  { ...BASE, id: 'palazzina-gialla', name: 'palazzina gialla, due finestre a campata con le persiane, la trattoria a terra', use: 'restaurant', window: 'shutters', pitch: 2, width: 8, balconies: 'top', cornice: 'cornice', plinth: 'basalt', ground: 'shops', signs: true, rooms: { ground: ['dining-hall', 'kitchen', 'storeroom'] }, palette: P({ wall: 'cdb67c', wall2: '5e5c5a', trim: 'ece6d4', roof: 'a0614a', roof2: '8c5642', shutter: '5e4a38', core: 'bfa86e' }) },
  { ...BASE, id: 'palazzina-tufo', name: 'palazzina di tufo a vista, finestre incorniciate di piperno, balconi al piano nobile', use: 'dwelling', window: 'framed', balconies: 'first', courses: false, cornice: 'cornice', plinth: 'basalt', texture: 'stone', palette: P({ wall: 'b9a479', wall2: '5e5c5a', trim: '6e6c68', roof: 'a0614a', roof2: '8c5642', shutter: '5b6b6b', frame: '3e3c38', core: 'a8936a' }) },
  // T543's palazzine (T593): the plastered tufo over a ground storey of brick, the stairwell a slit a storey.
  { ...BASE, id: 'palazzina-mattoni', name: 'palazzina d’intonaco ocra sul pian terreno di mattoni, la tromba delle scale a vista, persiane verdi', use: 'dwelling', window: 'shutters', balconies: 'first', cornice: 'cornice', plinth: 'brick', stairwell: 'strip', palette: P({ wall: 'c9a05a', wall2: '94573e', trim: 'e4dcc8', roof: 'a0614a', roof2: '8c5642', shutter: '2f5f3a', frame: '2e2a26', core: 'b89050' }) },
  { ...BASE, id: 'palazzina-travertino', name: 'palazzo d’intonaco grigio sul bugnato di travertino, finestre incorniciate, la tromba delle scale a vista, botteghe', use: 'shop', window: 'framed', balconies: 'first', cornice: 'cornice', plinth: 'rusticated', ground: 'shops', signs: true, stairwell: 'strip', palette: P({ wall: 'a9a49a', wall2: 'd8d0bc', trim: 'ece8de', roof: '8a6a5a', roof2: '785c4e', frame: '2e2c2a', shutter: '4a4c48', core: '9c978c' }) },
  // The brutalist: bare concrete, ribbons and slits, the grey of the nineties.
  { ...BASE, id: 'popolare', name: 'casa popolare di cemento a vista, nastri di finestre e pannelli azzurri, tutte uguali', use: 'dwelling', window: 'ribbon', height: 10, sill: 11, cornice: 'none', texture: 'concrete', roof: 'hipped', panels: true, stairwell: 'strip', mezzanine: false, palette: P({ wall: 'a19e96', wall2: '8c8982', trim: '76736c', roof: '7e7c78', roof2: '72706c', terrace: '86837e', frame: '3a3a3a', accent: '5b8aa0', core: '94918a' }) },
  { ...BASE, id: 'stecca', name: 'stecca brutalista di cemento grezzo, finestre quadrate in fila, balconi a ogni piano, la tromba delle scale a vista', use: 'dwelling', window: 'framed', width: 12, height: 14, sill: 8, balconies: 'all', courses: false, cornice: 'none', texture: 'concrete', stairwell: 'strip', mezzanine: false, palette: P({ wall: '8e8b85', wall2: '6f6c67', trim: '6a6762', roof: '6e6c68', roof2: '64625e', terrace: '7e7b76', frame: '2e2e2e', shutter: '3a3a3a', core: '85827c' }) },
  { ...BASE, id: 'villetta', name: 'villetta brutalista: cemento, legno e vetrate, la terrazza con la pergola', use: 'dwelling', window: 'glazing', width: 22, sill: 3, height: 24, cornice: 'none', texture: 'concrete', palette: P({ wall: 'b0aca4', wall2: '96928a', trim: '86827a', roof: '7e7a74', terrace: 'bcb6aa', frame: '4a3828', accent: '7a5032', core: 'a4a098' }) },
  { ...BASE, id: 'torre', name: 'torre brutalista su pilotis, nastri di finestre fra lame di cemento, la tromba delle scale a vista', use: 'dwelling', window: 'ribbon', height: 12, sill: 9, cornice: 'none', ground: 'pilotis', texture: 'concrete', fins: true, stairwell: 'strip', mezzanine: false, palette: P({ wall: '8f8a80', wall2: '7a756b', trim: '6b675f', roof: '6e6a64', terrace: '9a948a', frame: '2e2e2e', accent: 'c9a04a', core: '858076' }) },
];

/** The typologies of aurora (medieval): timber-framed, stone, plastered houses; steep roofs, chimneys, dormers on some; the inn with its tavern. */
const AURORA: ToolTypology[] = [
  { ...BASE, id: 'graticcio-bianco', name: 'casa a graticcio, intonaco bianco e travi scure, finestrelle con gli scuri, tetto a falde di coppi', use: 'dwelling', window: 'small', width: 8, height: 10, sill: 10, courses: false, cornice: 'eaves', plinth: 'stone', roof: 'pitched', slope: 1, timber: true, chimneys: 1, palette: P({ wall: 'ece4d2', wall2: '8c8273', trim: '4a3424', roof: 'b5562f', roof2: '9c4527', frame: '4a3424', shutter: '6b4a2e', accent: '4a3424', core: 'ddd3bf', slab: '6b4a2e' }) },
  { ...BASE, id: 'graticcio-ocra', name: 'casa a graticcio ocra, bifore, tetto a padiglione d’ardesia con gli abbaini', use: 'dwelling', window: 'twin', width: 12, height: 12, sill: 9, courses: false, cornice: 'eaves', plinth: 'stone', roof: 'hipped', slope: 1, dormers: true, timber: true, chimneys: 1, palette: P({ wall: 'd9b778', wall2: '857a68', trim: '5a3a22', roof: '5a5f66', roof2: '4c5157', frame: '5a3a22', shutter: '5a3a22', accent: '5a3a22', core: 'c9a868', slab: '5a3a22' }) },
  { ...BASE, id: 'pietra', name: 'casa di pietra, finestre ad arco, tetto a falde di coppi, due comignoli', use: 'dwelling', window: 'arched', width: 8, height: 13, sill: 9, courses: false, cornice: 'eaves', plinth: 'none', roof: 'pitched', slope: 1, texture: 'stone', chimneys: 2, palette: P({ wall: 'a89a84', wall2: '93866f', trim: 'c4b8a4', roof: 'b5562f', roof2: '9c4527', frame: '5a3a22', shutter: '5a3a22', core: '9a8c76', slab: '6b4a2e' }) },
  // The inn (T689, the author's of 6/12: the palazzo of pink facades too modern and too tall): no more string courses nor a white cornice
  // on smooth plaster, a storey over the other as a palazzo, but the borgo's own, timbers in sight on a faded pink lime, twin windows with
  // shutters of wood, the eaves of the other houses, at most two storeys (a quarter draws it only for a building so low).
  { ...BASE, id: 'intonaco-rosa', name: 'locanda a graticcio intonacata di rosa antico, travi scure, bifore con gli scuri di legno, tetto a padiglione di coppi, l’insegna', use: 'inn', window: 'twin', width: 12, height: 12, sill: 9, courses: false, cornice: 'eaves', plinth: 'stone', roof: 'hipped', slope: 1, timber: true, chimneys: 2, signs: true, storeys: { max: 2 }, rooms: { ground: ['tavern', 'kitchen', 'storeroom'] }, palette: P({ wall: 'd6b2a2', wall2: '8c8273', trim: '5a3a22', roof: 'b5562f', roof2: '9c4527', frame: '5a3a22', shutter: '6b4a2e', accent: '5a3a22', core: 'c6a292', slab: '6b4a2e' }) },
];

/**
 * The typologies of steampunk (orichalcum; T616, the author's 30/11: the Victorian London with the steampunk details, its reference in
 * docs/userchats/steampunk-londra-vittoriana.png, never in the game): the narrow houses of the rows, of red-brown brick or of sand plaster
 * with the beams in sight above the shop, the shop on the ground with its window and its sign, the arched windows ringed with brass, the steep
 * roofs of dark slate with their dormers; the corner tower with its copper dome; the workshop of dark brick and iron with its glazing; the
 * hotel of yellow brick and cast iron. The metals brass, copper, bronze and rust; the terraces of the houses decked in iron.
 */
const STEAMPUNK: ToolTypology[] = [
  { ...BASE, id: 'casa-mattoni', name: 'casa a schiera di mattoni rosso-bruni, finestre ad arco cerchiate d’ottone, la bottega con l’insegna, tetto d’ardesia con gli abbaini', use: 'shop', window: 'arched', width: 10, height: 18, sill: 6, cornice: 'cornice', plinth: 'stone', ground: 'shops', signs: true, roof: 'pitched', slope: 1, dormers: true, texture: 'brick', chimneys: 2, pipes: true, palette: P({ wall: '8a4632', wall2: '5c5048', trim: 'cdb88a', roof: '3e4248', roof2: '353a40', frame: 'c9a24a', shutter: '2f4a3a', terrace: '3a3430', core: '7a3e2c', slab: '4e3e30', accent: 'b08a3a', sign: '24483a', glass: 'e9b955' }) },
  { ...BASE, id: 'casa-intonaco', name: 'casa a schiera d’intonaco color sabbia, le travi a vista sopra la bottega di mattoni, finestre ad arco, l’insegna, tetto d’ardesia con gli abbaini', use: 'shop', window: 'arched', width: 10, height: 18, sill: 6, cornice: 'plain', plinth: 'brick', ground: 'shops', signs: true, roof: 'pitched', slope: 1, dormers: true, timber: true, texture: 'smooth', chimneys: 1, palette: P({ wall: 'd2b98c', wall2: '8a4a34', trim: 'efe4c8', roof: '3a3e46', roof2: '32363e', frame: '5a3a1e', shutter: '5a3a1e', terrace: '3a3430', core: 'c4ab80', slab: '4e3e30', accent: '4a3424', sign: '6a2420', glass: 'e9b955' }) },
  { ...BASE, id: 'officina', name: 'officina di mattoni scuri e ferro, vetrate a griglia, l’orologio della fabbrica, gli ingranaggi e i tubi di rame, le ciminiere di ferro', use: 'shop', window: 'glazing', width: 20, height: 20, sill: 5, cornice: 'plain', plinth: 'stone', ground: 'shops', signs: true, roof: 'pitched', slope: 1, texture: 'brick', chimneys: 1, stacks: 2, clock: true, gears: true, pipes: true, stairwell: 'strip', palette: P({ wall: '5e3a2c', wall2: '3a3430', trim: '9a7a44', roof: '4a4e54', roof2: '40444a', frame: '2a2420', shutter: '2a2420', terrace: '3a3430', core: '503024', slab: '3e3028', accent: 'b87333', sign: '3a2a1e', glass: 'e9b955' }) },
  { ...BASE, id: 'albergo-ghisa', name: 'albergo di mattoni gialli e ghisa, finestre incorniciate, balconi di ferro a ogni piano, tetto d’ardesia con gli abbaini', use: 'inn', window: 'framed', width: 10, height: 16, sill: 7, balconies: 'all', cornice: 'cornice', plinth: 'stone', roof: 'hipped', slope: 1, dormers: true, texture: 'brick', chimneys: 2, signs: true, rooms: { ground: ['tavern', 'kitchen', 'storeroom'] }, palette: P({ wall: 'b89a62', wall2: '4e4842', trim: '2b2622', roof: '3e4248', roof2: '353a40', frame: '2b2622', shutter: '2b2622', terrace: '3a3430', core: 'a88a56', slab: '4e3e30', accent: '7a5a2a', sign: '6a2420', glass: 'e9b955' }) },
  { ...BASE, id: 'torre-orologio', name: 'torre d’angolo di pietra chiara sul bugnato, finestre ad arco cerchiate d’ottone, gli orologi, gli ingranaggi, la cupola di rame con la lanterna', use: 'dwelling', window: 'arched', width: 10, height: 18, sill: 6, cornice: 'cornice', plinth: 'rusticated', roof: 'dome', slope: 1, texture: 'stone', chimneys: 0, clock: true, gears: true, lantern: true, palette: P({ wall: 'b8a888', wall2: '8a6a50', trim: 'e4d8b4', roof: 'b06a34', roof2: '8a5028', frame: 'c9a24a', shutter: '2f4a3a', terrace: '3a3430', core: 'a89878', slab: '4e3e30', accent: '9a6a24', sign: '6a2420', glass: 'e9b955' }) },
];

/**
 * The typologies of the stations of the void (T597, M7), after every setting's own (so the programs of before keep their indices): the domed
 * hall, its dome of panes, and the module of the hull with its portholes; in the colours of the setting.
 */
const STATION: Record<Setting, ToolTypology[]> = {
  neapolis: [
    { ...BASE, id: 'stazione-cupola', name: 'sala della stazione: pannelli di cemento chiaro, vetrate, la cupola di vetro azzurro', use: 'dwelling', window: 'glazing', width: 20, height: 20, sill: 5, courses: false, cornice: 'none', roof: 'dome', slope: 1, chimneys: 0, texture: 'concrete', mezzanine: false, palette: P({ wall: 'c8c6c0', wall2: 'a8a6a0', trim: '68666a', roof: '86aec4', roof2: '6e98b0', frame: '303438', terrace: 'b8b6b0', core: 'bcbab4', accent: 'd08a3a' }) },
    { ...BASE, id: 'stazione-modulo', name: 'modulo dello scafo: pannelli chiari a strisce arancio, finestre quadrate incorniciate', use: 'dwelling', window: 'framed', width: 10, height: 12, sill: 9, courses: true, cornice: 'none', roof: 'hipped', slope: 0.5, chimneys: 0, texture: 'concrete', mezzanine: false, palette: P({ wall: 'd4d2cc', wall2: 'b4b2ac', trim: 'c87a34', roof: '8a8c90', roof2: '7c7e82', frame: '303438', terrace: 'b8b6b0', core: 'c4c2bc', accent: 'c87a34' }) },
  ],
  aurora: [
    { ...BASE, id: 'stazione-cupola', name: 'sala della stazione di pietra chiara, finestre ad arco, la cupola di rame', use: 'dwelling', window: 'arched', width: 8, height: 13, sill: 9, courses: false, cornice: 'eaves', roof: 'dome', slope: 1, chimneys: 0, texture: 'stone', mezzanine: false, palette: P({ wall: 'b8ac96', wall2: '9c907a', trim: 'd4c8b4', roof: '5e9e8a', roof2: '4e8a76', frame: '5a3a22', shutter: '5a3a22', core: 'a89c86', slab: '6b4a2e' }) },
    { ...BASE, id: 'stazione-modulo', name: 'modulo dello scafo intonacato, travi scure, finestrelle', use: 'dwelling', window: 'small', width: 8, height: 10, sill: 10, courses: false, cornice: 'eaves', plinth: 'stone', roof: 'hipped', slope: 0.5, timber: true, chimneys: 0, palette: P({ wall: 'e4dcc8', wall2: '8c8273', trim: '4a3424', roof: 'b5562f', roof2: '9c4527', frame: '4a3424', shutter: '6b4a2e', accent: '4a3424', core: 'd4ccb8', slab: '6b4a2e' }) },
  ],
  steampunk: [
    { ...BASE, id: 'stazione-cupola', name: 'sala della stazione di ferro scuro e ottone, alte finestre ad arco, la cupola di vetro a costoloni', use: 'dwelling', window: 'arched', width: 10, height: 18, sill: 6, cornice: 'plain', plinth: 'stone', roof: 'dome', slope: 1, texture: 'brick', chimneys: 0, mezzanine: false, palette: P({ wall: '584a40', wall2: '4e4842', trim: 'b08a3a', roof: '96b8b4', roof2: 'b08a3a', frame: '2b2b2b', shutter: '2b2b2b', terrace: '6a5a4a', core: '4e4038', slab: '4e3e30' }) },
  ],
};

/**
 * The typologies of the precincts (T742, docs/design/catena-delle-scale.md § 4.7), last of all (so no program of before moves its indices),
 * each worn by its massing by id (`MassingSpec.typology`): neapolis's shopping centre of the nineties, light stone panels and much glass,
 * the band of petrol-blue metal under the cornice, the red signs of its shops, the low roof of grey sheet metal.
 */
const PRECINCT_TYPOLOGIES: Record<Setting, ToolTypology[]> = {
  neapolis: [
    { ...BASE, id: 'centro-commerciale', name: 'centro commerciale degli anni Novanta: pannelli di pietra chiara, grandi vetrate, la fascia di metallo color petrolio, le insegne rosse, il tetto basso di lamiera grigia', use: 'shop', window: 'glazing', width: 22, height: 20, sill: 5, cornice: 'plain', plinth: 'stone', ground: 'shops', signs: true, roof: 'hipped', slope: 0.5, chimneys: 0, texture: 'stone', stairwell: 'strip', mezzanine: false, massings: ['galleria'], palette: P({ wall: 'd6d0c4', wall2: '8c8a86', trim: '2e6e7a', roof: '8a8a86', roof2: '7e7e7a', frame: '3a3e42', shutter: '3a3e42', terrace: 'b4b0a8', core: 'ccc6ba', slab: '9a968e', accent: '2e6e7a', sign: 'c0392b', glass: '4a7f94' }) },
  ],
  aurora: [],
  steampunk: [],
};

/**
 * The typologies of aurora's castle (T837; the author's fort, its stones and what it is made of), last of all, worn by the castle's massings by id
 * (`CASTLE_TYPOLOGIES`): the curtain wall with the way on top, the towers and the gate in a darker stone, the keep; inside the court the hall, the
 * guards' house, the chapel, of the same stone under steep roofs. What defends has slits and merlons, never a row of windows; what one lives in inside
 * the walls has windows on the court and no merlon.
 */
const CASTLE: ToolTypology[] = [
  { ...BASE, id: 'castello-cortina', name: 'cortina di grosse pietre grigie col camminatoio merlato e le feritoie', use: 'dwelling', window: 'slit', width: 4, height: 13, sill: 10, courses: false, cornice: 'none', plinth: 'stone', roof: 'hipped', slope: 0.5, chimneys: 0, texture: 'stone', mezzanine: false, walk: true, entry: 'court', parapet: 'merlons', palette: P({ wall: '8b8a85', wall2: '77756f', trim: 'b6b2a8', roof: '5a5f66', frame: '2e2a26', shutter: '4a3424', terrace: 'a8a294', core: '84827c', slab: '6a5a48', accent: '4a3424' }) },
  { ...BASE, id: 'castello-torre', name: 'torre di pietra scura con la scala a chiocciola, merli sui beccatelli, feritoie; la porta con la grata di ferro', use: 'dwelling', window: 'slit', width: 4, height: 14, sill: 9, courses: false, cornice: 'none', plinth: 'none', roof: 'hipped', slope: 0.5, chimneys: 0, texture: 'stone', mezzanine: false, walk: true, entry: 'court', parapet: 'merlons', relief: 6, palette: P({ wall: '73716a', wall2: '65635d', trim: 'b6b2a8', roof: '4a4f56', frame: '2e2a26', shutter: '4a3424', terrace: 'a8a294', core: '73716a', slab: '6a5a48', accent: '4a3424' }) },
  { ...BASE, id: 'castello-mastio', name: 'mastio a quattro piani di pietra chiara, feritoie strette, merli sui beccatelli, il terrazzo della vedetta', use: 'dwelling', window: 'slit', width: 4, height: 14, sill: 9, courses: false, cornice: 'none', plinth: 'stone', roof: 'hipped', slope: 0.5, chimneys: 0, texture: 'stone', mezzanine: false, entry: 'court', parapet: 'merlons', cellar: 'cell', palette: P({ wall: '9c968a', wall2: '7e7a70', trim: 'c0bbae', roof: '5a5f66', frame: '2e2a26', shutter: '4a3424', terrace: 'aca698', core: '928c80', slab: '6a5a48', accent: '4a3424' }) },
  { ...BASE, id: 'castello-sala', name: 'sala grande di pietra col tetto ripido d’ardesia, alte finestre ad arco, il camino', use: 'dwelling', window: 'arched', width: 8, height: 17, sill: 8, courses: false, cornice: 'eaves', plinth: 'stone', roof: 'pitched', slope: 1, chimneys: 2, texture: 'stone', mezzanine: false, entry: 'court', palette: P({ wall: 'a09a8c', wall2: '7e7a70', trim: 'ccc6b6', roof: '4f555d', roof2: '444a52', frame: '4a3424', shutter: '4a3424', core: '948e80', slab: '6a5a48', accent: '4a3424' }) },
  { ...BASE, id: 'castello-guardia', name: 'casa delle guardie di pietra a due piani, finestrelle con gli scuri, tetto a falde di coppi', use: 'dwelling', window: 'small', width: 8, height: 10, sill: 10, courses: false, cornice: 'eaves', plinth: 'stone', roof: 'pitched', slope: 1, chimneys: 1, texture: 'stone', mezzanine: false, entry: 'court', palette: P({ wall: '958f82', wall2: '7e7a70', trim: '4a3424', roof: 'a2553a', roof2: '8e4830', frame: '3a2a1e', shutter: '6b4a2e', core: '8a8478', slab: '6a5a48', accent: '4a3424' }) },
  { ...BASE, id: 'castello-cappella', name: 'cappella del castello di pietra chiara, monofore alte, tetto ripido d’ardesia', use: 'dwelling', window: 'arched', width: 6, height: 19, sill: 7, courses: false, cornice: 'eaves', plinth: 'stone', roof: 'pitched', slope: 1, chimneys: 0, texture: 'stone', mezzanine: false, entry: 'court', palette: P({ wall: 'b2ab9a', wall2: '8a8478', trim: 'd8d2c2', roof: '4f555d', roof2: '444a52', frame: '4a3424', shutter: '4a3424', core: 'a69f8e', slab: '6a5a48', accent: '4a3424' }) },
];

export const TYPOLOGIES: Record<Setting, ToolTypology[]> = {
  neapolis: [...NEAPOLIS, ...STATION.neapolis, ...PRECINCT_TYPOLOGIES.neapolis],
  aurora: [...AURORA, ...STATION.aurora, ...PRECINCT_TYPOLOGIES.aurora, ...CASTLE],
  steampunk: [...STEAMPUNK, ...STATION.steampunk, ...PRECINCT_TYPOLOGIES.steampunk],
};

/**
 * The colours of the structure outside any building, by setting (T568's `OUTSIDE`): the ground (streets, yards, lanes, gardens, fences)
 * and the parts a building's palette repaints, as they stand on a street, a bridge, a yard. The set's letters say them in each module.
 */
export const OUTSIDE: Record<Setting, Record<string, string>> = {
  neapolis: { r: '6a6866', c: '8f8c86', l: '9e9a92', g: '6f9a4a', f: '3a3a3a', W: 'cbbfae', T: 'cbbfae', F: 'a89880', C: 'e6cf96', R: 'cbbfae', N: '2e2a26', k: 'cbbfae', Q: 'cbbfae' },
  aurora: { r: '9a8a70', c: 'a8977a', l: 'a08c6c', g: '6f9a4a', f: '6b4a2e', W: 'ddd3bf', T: 'ddd3bf', F: 'a89880', C: '5a3a22', R: 'cbbfae', N: '2e2a26', k: 'ddd3bf', Q: 'ddd3bf' },
  // The steampunk's metals (T616): the brass of the handrails, of the bridges' arches and of the vanes (`A`), the copper of the boilers and
  // of the stacks' bands (`U`), the dark iron of the decks, the stairs and the stacks (`J`), the wrought iron of the railings (`Y`).
  steampunk: { r: '6e6a66', c: '7e7872', l: '76706a', g: '5f7f45', f: '2e2e2e', W: '7a5a4a', T: '7a5a4a', F: 'a89880', C: '3a3a3a', R: 'cbbfae', N: '2e2a26', k: '7a5a4a', Q: '7a5a4a', A: 'b08a3a', U: 'b06a34', J: '3a3430', Y: '26221e' },
};

/** The height of a storey of each setting's complexes, in voxels (D3 A: per universe; the steampunk's a touch taller). */
export const STOREYS: Record<Setting, number> = { neapolis: 32, aurora: 32, steampunk: 34 };

const draw = (as: ToolTypology[], weights: Record<string, number>): Draw => ({ typologies: as.map((a) => ({ id: a.id, weight: weights[a.id] ?? 0 })) });

/** A massing as the module says it, with its program. */
export interface ToolMassing {
  name: string;
  concept: string;
  ground: 'lot' | 'block';
  layers: number;
  weight: number;
  flow?: 'ours';
  /** Its file in the module (two massings may share one: T543's insulae on a lot and on a block). */
  file: string;
  xml: string;
  /** What it promises of its buildings (T594), beside the setting's `PREMISES`. */
  premises?: MassingPremises;
  /** The body of the void it is for (T597): a station. */
  body?: 'station';
  /** A building on a lot of its own (T615: neapolis's tower): the setting's bound on the buildings does not hold for it. */
  landmark?: true;
  /** The file of the program of its underground in the module (T612, undermassing.ts: `under-block`, `under-lot`), if it has one. */
  under?: string;
  /** The typology all its buildings wear, by id (T742: a precinct's, whatever index its choice holds in a universe's list). */
  typology?: string;
  /** The typologies its symbols name, by id, and which are the wings of another's building (T837: a castle's). */
  typologies?: string[];
  wings?: Record<string, string>;
  /** How much stands outdoors, where it is less than among houses (T837). */
  props?: { bare?: number; most?: number };
}

/** The station of a setting (T597): its hall and, where the setting lets a building be of one storey, the modules of its hull. */
function stationOf(setting: Setting, T: ToolTypology[]): ToolMassing {
  const hall = draw(T, { 'stazione-cupola': 1 });
  const hull = setting === 'steampunk' ? undefined : draw(T, { 'stazione-modulo': 1 });
  const xml = stationXml(hall, hull, { modules: hull ? 1 : 0, green: setting === 'aurora', piers: setting === 'aurora' ? 1 : 4 });
  // The hall alone where the setting has no modules of the hull (the steampunk): a building on a lot of its own (T616), as neapolis's tower.
  return { name: 'station', concept: 'una sala della stazione con la cupola', ground: 'lot', layers: 5, weight: 1, file: 'station', xml, body: 'station', ...(hull ? {} : { landmark: true as const }) };
}

/**
 * The author's premises for every setting (T594, M4; the author's of 28/11, docs/design/strutture-modulari.md § 14.3), what every massing of
 * the module keeps, the seed's and the Architect's: aurora never more than three storeys, small houses never stuck together, gardens around
 * them; neapolis up to the tower of ten storeys; the steampunk in between, two to four storeys, workshops apart by a lane or a yard.
 * aurora's buildings mostly of one or two storeys, rarely of three (T689, the author's of 6/12: the shares the kernel draws them from).
 * The attics (T728, D7 B of T680): the top storey set back from the street with the home's terrace, on a third of the palazzi of neapolis
 * and a quarter of the houses of the steampunk; none in aurora's borgo.
 */
export const PREMISES: Record<Setting, MassingPremises> = {
  aurora: { storeys: { max: 3 }, footprint: { max: 12 }, touching: { max: 0 }, green: { min: 0.5 }, storeyShares: { 1: 0.45, 2: 0.5, 3: 0.05 } },
  neapolis: { storeys: { max: 10 }, buildings: { min: 2 }, attic: 0.35 },
  steampunk: { storeys: { min: 2, max: 4 }, footprint: { max: 16 }, buildings: { min: 2 }, attic: 0.25 },
};

/**
 * The author's premises for the undergrounds of every setting (T614, U4; D4 A to T598), what every program of the underground of the module
 * keeps, the seed's and the Architect's (`proveUnder`): neapolis's cellars, sewers and metro; aurora's cellars and crypts under its houses,
 * under most of their cores; the steampunk's sewers and steam galleries (the metro's letters), no cellars.
 */
export const UNDER_PREMISES: Record<Setting, UnderPremises> = {
  neapolis: { nets: ['cellar', 'sewer', 'metro'], cellars: { min: 0.4 } },
  aurora: { nets: ['cellar'], cellars: { min: 0.5 } },
  steampunk: { nets: ['sewer', 'metro'] },
};

/**
 * The author's premises for the great works of every setting (T846, ADR-0462): the roles one of its lands may ask a whole work of, and what such a
 * work is there, for the Architect who writes it. Where a set has a quarter of that role already (aurora's castle) none is asked. Never `civic`,
 * `craft` or `farm`: many unlike lands of a world are led by them (a hospital, a garden, a town hall), and one same work would stand in all. A
 * harbour stands beside what its shore draws (`beside`), a castle or a sanctuary in place of it. A church or a warehouse promised by its name is a building
 * of the library, never another sanctuary nor another harbour (`land`); a stronghold promised is one (ADR-0454).
 */
export const WORK_PREMISES: Record<Setting, WorkPremise[]> = {
  aurora: [
    { role: 'defense', about: 'a castle or a walled stronghold: the curtain wall with the way on top, its towers, the gate, the keep, the hall and the guards’ house round the court' },
    { role: 'worship', about: 'a great sanctuary or an abbey, larger and older than any church of a village: the church with its bell tower, the house of who keeps it with its refectory and its dormitory, the store, round a court or a cloister entered by a gate', land: true },
    { role: 'harbour', about: 'the harbour house of a lake or of a coast: long stone warehouses round a paved yard, the customs hall, the lodging of the boatmen, a tower one climbs to watch the water', beside: true, land: true },
  ],
  neapolis: [
    { role: 'defense', about: 'an old fortress over the city, of tufa or of brick, now a barracks or a museum: thick low walls with the way on top, corner towers, a gate, a parade court, the governor’s house' },
    { role: 'worship', about: 'a great sanctuary of the city: the church with its bell tower, the cloister, the house of the friars with the refectory and the dormitory, the hall for the pilgrims', land: true },
    { role: 'harbour', about: 'the harbour station of a river or of the sea: the warehouses of brick or concrete round a paved yard, the hall of the travellers, the offices, a control tower', beside: true, land: true },
  ],
  steampunk: [
    { role: 'defense', about: 'a fortress of brick and iron of the age of steam: low walls with the way on top, round-stair towers, an armoury, the barracks round the parade court' },
    { role: 'worship', about: 'a great abbey or cathedral close of soot-dark stone and brick: the church with its tower, the chapter house, the dormitory and the refectory round a cloister', land: true },
    { role: 'harbour', about: 'the docks: tall brick warehouses round a paved yard, the customs hall, the dockers’ dormitory, the tower of the time signal', beside: true, land: true },
  ],
};

/** The massings of a setting, with their programs. */
export function massingsOf(setting: Setting): ToolMassing[] {
  const T = TYPOLOGIES[setting];
  if (setting === 'neapolis') {
    // Both architectures (T593): T568's palazzine and T543's, the brutalist slab and the tenements among them.
    const insulae = neapolisXml(draw(T, { 'palazzina-ocra': 0.14, 'palazzina-rosa': 0.11, 'palazzina-gialla': 0.09, 'palazzina-tufo': 0.09, 'palazzina-mattoni': 0.18, 'palazzina-travertino': 0.12, popolare: 0.1, stecca: 0.13 }));
    return [
      // The underground (T612): the cellars, the sewers and, under a block, the metro (D4 A to T598: neapolis first).
      { name: 'lot', concept: 'un isolato di palazzine', ground: 'lot', layers: 5, weight: 2, flow: 'ours', file: 'insulae', xml: insulae, premises: { storeys: { max: 4 }, touching: { min: 0.5 } }, under: 'under-lot' },
      { name: 'villa', concept: 'una villetta di cemento', ground: 'lot', layers: 4, weight: 1, file: 'villa', xml: villaXml(draw(T, { villetta: 1 }), 4), premises: { buildings: { max: 3 }, storeys: { max: 3 }, green: { min: 0.5 } }, under: 'under-lot' },
      { name: 'tower', concept: 'una torre di cemento', ground: 'lot', layers: 11, weight: 1, file: 'tower', xml: towerXml(draw(T, { torre: 1 }), 10), premises: { buildings: { max: 1 }, storeys: { min: 8 } }, landmark: true, under: 'under-lot' },
      { name: 'block', concept: 'un quartiere di palazzine', ground: 'block', layers: 5, weight: 1, flow: 'ours', file: 'insulae', xml: insulae, premises: { storeys: { max: 4 }, touching: { min: 0.5 } }, under: 'under-block' },
      stationOf(setting, T),
      // The shopping centre (T742, a precinct): never drawn for a place (weight 0), the precinct asks it; one building, its typology by id.
      { name: 'galleria', concept: 'un centro commerciale con la galleria coperta', ground: 'block', layers: 3, weight: 0, file: 'galleria', xml: galleriaXml(draw(T, { 'centro-commerciale': 1 })), premises: { buildings: { max: 1 }, storeys: { min: 2, max: 2 } }, landmark: true, typology: 'centro-commerciale' },
    ];
  }
  if (setting === 'aurora') {
    const d = draw(T, { 'graticcio-bianco': 0.35, 'graticcio-ocra': 0.25, pietra: 0.25, 'intonaco-rosa': 0.2 });
    return [
      // The underground (T614): the cellars and the crypts under the houses' cores, no sewer nor metro (D4 A to T598).
      { name: 'lot', concept: 'un gruppo di case con i giardini', ground: 'lot', layers: 5, weight: 1, file: 'houses-lot', xml: auroraXml(d, { houses: 6, storeys: 5, stairs: 0 }), under: 'under-lot' },
      { name: 'block', concept: 'un borgo di case con i giardini', ground: 'block', layers: 5, weight: 1, file: 'houses-block', xml: auroraXml(d, { houses: 40, storeys: 5, stairs: 1 }), under: 'under-block' },
      stationOf(setting, T),
      // The castle (T837): never drawn for a place of houses (weight 0), the great work of a place that asks a defence (the quarter `castello`); on
      // a block of places the author's fort at half its width, on the lot of one a small rocca; its dungeon under the keep and the guards' house.
      { name: 'castle-block', concept: 'un castello con le mura, le torri e il mastio', ground: 'block', layers: 5, weight: 0, file: 'castle-block', xml: castleBlockXml(), landmark: true, premises: { storeys: { max: 4 }, footprint: { max: 64 }, buildings: { min: 3, max: 5 }, touching: { min: 0.5 }, green: { max: 0.7 } }, typologies: CASTLE_TYPOLOGIES, wings: CASTLE_WINGS, under: 'under-castle', props: { bare: 0.5, most: 2 } },
      { name: 'castle-lot', concept: 'una rocca col mastio e la porta fra due torri', ground: 'lot', layers: 5, weight: 0, file: 'castle-lot', xml: castleLotXml(), landmark: true, premises: { storeys: { max: 4 }, footprint: { max: 24 }, buildings: { min: 2, max: 2 }, touching: { min: 0.5 }, green: { max: 0.2 } }, typologies: CASTLE_TYPOLOGIES.slice(0, 3), wings: CASTLE_WINGS, under: 'under-castle', props: { bare: 0.5, most: 2 } },
    ];
  }
  // The Victorian London of the rows (T616): the houses drawn among the brick, the plaster, the workshop and the hotel; the tower its own.
  const houses = draw(T, { 'casa-mattoni': 0.35, 'casa-intonaco': 0.3, officina: 0.2, 'albergo-ghisa': 0.15 });
  const towers = draw(T, { 'torre-orologio': 1 });
  return [
    // The underground (T614): the sewers with their manholes and the steam galleries with their station under a block, no cellars.
    // The lot of a place is one front on its street (a row, a pair, the tower and its house, two houses and the bridge), the yard behind.
    { name: 'lot', concept: 'una schiera di case col cortile', ground: 'lot', layers: 6, weight: 1, file: 'rows-lot', xml: rowsXml(houses, towers, { fronts: 1, escapes: 1, bridges: 1, tower: 4, towerWays: 1, turrets: 0.5, storeys: 6 }), under: 'under-lot' },
    // A block, a front on every quarter of it and the bridges across its streets; the tower a storey lower, its dome under the five layers.
    { name: 'block', concept: 'un isolato di case a schiera', ground: 'block', layers: 5, weight: 1, file: 'rows-block', xml: rowsXml(houses, towers, { fronts: 8, escapes: 3, bridges: 4, tower: 3, towerWays: 3, turrets: 0.5, storeys: 5 }), under: 'under-block' },
    stationOf(setting, T),
  ];
}

/**
 * The quarters of every setting (T595, M5; D10 A to T568): the concentrations a region chooses among (the Cartographer, or the kernel's rule
 * with the local models), each the weights of the massings and of the typologies («palazzine 60 %, popolari 30 %, una villetta ogni tanto»);
 * a region that wants others has the Cartographer write a new one. neapolis: the old centre of tufo and travertine, the quarter of the coloured
 * palazzine, the concrete outskirts with the towers; aurora: the timbered borgo, the stone contrada; the steampunk: the works, the avenues of
 * the hotels.
 */
export const QUARTERS: Record<Setting, QuarterSpec[]> = {
  neapolis: [
    { name: 'centro', concept: 'il centro dei palazzi di tufo e di travertino', massings: { lot: 0.6, block: 0.4 }, typologies: { 'palazzina-mattoni': 0.3, 'palazzina-travertino': 0.25, 'palazzina-tufo': 0.25, 'palazzina-ocra': 0.1, 'palazzina-gialla': 0.1 } },
    { name: 'rione', concept: 'il rione delle palazzine colorate', massings: { lot: 0.6, block: 0.3, villa: 0.1 }, typologies: { 'palazzina-ocra': 0.25, 'palazzina-rosa': 0.25, 'palazzina-gialla': 0.2, 'palazzina-mattoni': 0.15, 'palazzina-tufo': 0.15, villetta: 1 } },
    { name: 'periferia', concept: 'la periferia di cemento', massings: { lot: 0.4, tower: 0.3, villa: 0.1, block: 0.2 }, typologies: { popolare: 0.5, stecca: 0.3, 'palazzina-gialla': 0.1, 'palazzina-rosa': 0.1, torre: 1, villetta: 1 } },
  ],
  aurora: [
    // The inn one building in ten (T689: a borgo has an inn or two, not a palazzo every five houses).
    { name: 'borgo', concept: 'il borgo delle case a graticcio', massings: { lot: 0.6, block: 0.4 }, typologies: { 'graticcio-bianco': 0.5, 'graticcio-ocra': 0.4, 'intonaco-rosa': 0.1 } },
    { name: 'contrada', concept: 'la contrada delle case di pietra', massings: { lot: 0.7, block: 0.3 }, typologies: { pietra: 0.65, 'graticcio-ocra': 0.25, 'intonaco-rosa': 0.1 } },
    // The castle (T837): no quarter of houses, the great work of a place that asks a defence.
    { name: 'castello', concept: 'il castello di pietra', role: 'defense', massings: { 'castle-block': 0.7, 'castle-lot': 0.3 }, typologies: Object.fromEntries(CASTLE_TYPOLOGIES.map((id) => [id, 1])) },
  ],
  steampunk: [
    { name: 'fabbriche', concept: 'il quartiere delle fabbriche', massings: { lot: 0.5, block: 0.5 }, typologies: { officina: 0.45, 'casa-mattoni': 0.35, 'casa-intonaco': 0.2, 'torre-orologio': 1 } },
    { name: 'viali', concept: 'i viali delle botteghe', massings: { lot: 0.5, block: 0.5 }, typologies: { 'casa-intonaco': 0.4, 'casa-mattoni': 0.3, 'albergo-ghisa': 0.3, 'torre-orologio': 1 } },
  ],
};
