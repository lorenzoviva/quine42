// The massings and the typologies of the seed's complexes (T592, M2; ADR-0297; docs/design/strutture-modulari.md § 14.3): the programs and
// the choices of the fifth trial (lab/strutture-modulari/coerenti/masse.ts and edifici.ts, T568), written here once and by `seme.ts` into
// the modules of the structural sets, beside `bricks` (`massings`, `typologies`; the author's D9: the package is a module of the universe,
// the programme of the distribution of the mass too). The kernel never imports this file: it reads the module (src/kernel/complex.ts).
//
// - `neapolis`: T543's insulae («perfect, it stays», the author), with the copy of every palazzo into the layer of the buildings and the
//   choice at the end (under the flow of before, as T543 measured it), the palazzi of one storey split in «bassi» (D6 A), two palazzi of
//   different heights at least on every lot (T615); on lots of their own the brutalist villa with its annexes and the tower of ten storeys
//   (D4 A: a tower on the lot of one place, beside the blocks; the only massing with one building, T615).
// - `aurora` (medieval): never more than three storeys, small houses never stuck together, apart by a lane or a garden; pitched roofs.
// - `steampunk` (orichalcum): in between, footprints of 3 × 3 and 3 × 4 bays apart by a lane or a yard, two to four storeys, the turret on
//   some of them.

import type { Setting } from './builders';

// The choice of the typologies is the kernel's (T594): the same node it adds to a massing the Architect writes.
export { choiceXml, type Draw } from '../../src/kernel/massing';
import { choiceXml, type Draw } from '../../src/kernel/massing';
import type { MassingPremises, QuarterSpec, UnderPremises } from '../../src/kernel/complex';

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
 * The workshops of steampunk: 3 × 3 and 3 × 4 footprints apart by a lane or a yard, two to four storeys, the turret on some; the fire escape
 * of dark iron against the brick of `escapes` of them, to a door on the first storey (T593: the wave no longer scatters it in the yards).
 */
export function steampunkXml(draw: Draw, o: { buildings: number; storeys: number; escapes: number }): string {
  const choice = choiceXml(draw, ['b', 'c', 'd']);
  const LAND = 'efgimp', FLIGHT = 'rstavw'; // never x u z Z L: the fire escape's
  const kinds: Array<{ h: string; n: number; land: string; flight: string; turret: boolean }> = [];
  ['b', 'c', 'd'].forEach((h, i) => {
    kinds.push({ h, n: i + 2, land: LAND[i], flight: FLIGHT[i], turret: true });
    kinds.push({ h, n: i + 2, land: LAND[i + 3], flight: FLIGHT[i + 3], turret: false });
  });
  const place: string[] = [];
  const escapes: string[] = [];
  for (const k of kinds) {
    escapes.push(placeRule([k.h.repeat(3), k.land + k.h.repeat(2), k.flight + k.h.repeat(2), k.h.repeat(3)], 1, 1));
    escapes.push(placeRule([k.h.repeat(3), k.land + k.h.repeat(2), k.flight + k.h.repeat(2)], 1, 2));
  }
  for (const k of kinds) {
    const w34 = k.n >= 3 ? 0.5 : 0.25, w33 = k.n === 2 ? 0.4 : 0.3;
    const t = k.turret ? 0.45 : 0.55;
    place.push(placeRule([k.h.repeat(3), k.land + k.h.repeat(2), k.flight + k.h.repeat(2), k.h.repeat(3)], w34 * t));
    place.push(placeRule([k.h.repeat(3), k.land + k.h.repeat(2), k.flight + k.h.repeat(2)], w33 * t));
  }
  const copy: Record<string, string> = { b: 'b', c: 'c', d: 'd' };
  for (const k of kinds) (copy[k.land] = k.h), (copy[k.flight] = k.h);
  const up: string[] = [];
  for (const h of ['b', 'c', 'd']) {
    const n = 'bcd'.indexOf(h) + 2;
    up.push(`<rule in="${col([h, ...Array(n).fill('A')])}" out="${col(['H', ...Array(n - 1).fill('B'), 'F'])}"/>`);
  }
  for (const k of kinds) {
    const mid = Array(Math.max(0, k.n - 2)).fill('k');
    const midQ = Array(Math.max(0, k.n - 2)).fill('K');
    up.push(`<rule in="${col([k.land, ...Array(k.n).fill('A')])}" out="${col(['q', ...mid, ...(k.turret ? ['k', 'T'] : ['j', 'F'])])}"/>`);
    up.push(`<rule in="${col([k.flight, ...Array(k.n).fill('A')])}" out="${col(['Q', ...midQ, ...(k.turret ? ['K', 'V'] : ['J', 'F'])])}"/>`);
  }
  return `<sequence values="ASUOYGHBRFqQkKTVjJbcdxuzZL${LAND}${FLIGHT}${choice.symbols}" symmetry="(xy)">
  <!-- the fire escapes first (T593: the stairs inside, the iron one outside on a few, a door at its head), then the others -->${o.escapes ? `
  <one steps="${o.escapes}">
    ${escapes.join('\n    ')}
  </one>` : ''}
  <one steps="${o.buildings}">
    ${place.join('\n    ')}
  </one>
  <prl>
    ${copyRules(copy, o.storeys)}
  </prl>
  <!-- up, and the fire escape to the first storey -->
  <prl>
    ${up.join('\n    ')}
    <rule in="${col(['x', 'A'])}" out="${col(['x', 'z'])}"/>
    <rule in="${col(['u', 'A'])}" out="${col(['u', 'Z'])}"/>
  </prl>
  <!-- a building whose core has the turret: its roof is a terrace (R), the turret's door opens on it; the others' stay pitched (F) -->
  <all in="TF" out="TR"/>
  <all in="VF" out="VR"/>
  <all in="RF" out="RR"/>
  <prl in="U" out="Y"/>
  <prl in="O" out="S"/>
  <prl in="L" out="Y"/>
  ${choice.xml}
</sequence>`;
}

/**
 * The villa of neapolis (of the rich, brutalist): 3 × 3 bays and two storeys in a corner of its garden, the core up to the turret, its roof a
 * terrace; one or two annexes of one storey along the street (T615: the lot of a place is a small quarter, never one house alone on it).
 */
export function villaXml(draw: Draw, storeys: number): string {
  const choice = choiceXml(draw, ['v', 'g']);
  return `<sequence values="ASUOYGHBRFqQkKTVvwWg${choice.symbols}" symmetry="(xy)">
  <!-- the villa in a corner of the lot (T615: never alone on it), the core on the street or on the garden -->
  <one>
    <rule in="OOOOO/OUUUU/OUUUU/OUUUU/OUUUU" out="*****/*vvv*/*wvv*/*Wvv*/*****"/>
    <rule in="OOOOO/OUUUU/OUUUU/OUUUU/OUUUU" out="*****/*vvv*/*vvw*/*vvW*/*****"/>
  </one>
  <!-- one or two annexes of one storey along the street, apart from the villa by the garden: the garage, the studio, the guests' -->
  <one steps="2">
    ${placeRule(['ggg'], 1)}
    ${placeRule(['gg'], 1)}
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
 * places, the domed hall (3 × 3 bays, two storeys, the core inside, its dome the roof), the low modules of the hull beside it (`modules`, at
 * most two, never where the setting wants every building of two storeys), apart by the decks; from every building a pier runs straight
 * out to the edge of the lot, to the station's floor around. The open bays a yard of plates, or (`green`) the gardens of the station.
 */
export function stationXml(hall: Draw, hull: Draw | undefined, o: { modules: number; green: boolean; piers: number }): string {
  const halls = choiceXml(hall, ['b'], {}, 1);
  const hulls = hull ? choiceXml(hull, ['a']) : undefined;
  return `<sequence values="ASUOYGHBRFqQjJLabdDe${halls.symbols}${hulls?.symbols ?? ''}" symmetry="(xy)">
  <!-- the domed hall first, its core inside -->
  <one steps="1">
    ${placeRule(['bbb', 'dbb', 'Dbb'], 1)}
  </one>${hull && o.modules ? `
  <!-- the modules of the hull, where there is room, apart -->
  <one steps="${o.modules}">
    ${placeRule(['aa', 'aa'], 1)}
    ${placeRule(['aaa'], 1)}
    ${placeRule(['aa'], 1)}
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
  palette: Record<'wall' | 'wall2' | 'trim' | 'frame' | 'shutter' | 'roof' | 'roof2' | 'terrace' | 'core' | 'slab' | 'accent' | 'sign', string>;
  window: 'shutters' | 'framed' | 'ribbon' | 'glazing' | 'small' | 'twin' | 'arched' | 'porthole';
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
  { ...BASE, id: 'intonaco-rosa', name: 'locanda intonacata di rosa, scuri verdi, cornice di pietra, tetto a padiglione, l’insegna', use: 'inn', window: 'small', width: 8, height: 12, sill: 9, courses: true, cornice: 'plain', plinth: 'stone', roof: 'hipped', slope: 1, chimneys: 1, signs: true, rooms: { ground: ['tavern', 'kitchen', 'storeroom'] }, palette: P({ wall: 'd9a89a', wall2: '8c8273', trim: 'efe6d6', roof: 'b5562f', roof2: '9c4527', frame: '4a3424', shutter: '3f6b45', core: 'c99888', slab: '6b4a2e' }) },
];

/**
 * The typologies of steampunk (orichalcum): brick and iron, copper roofs gone green, tall chimneys; the mezzanines of metal (the set's), the
 * fire escape of dark iron on the brick (rare: the stairs inside, T593); the hotel of yellow brick with its iron balconies.
 */
const STEAMPUNK: ToolTypology[] = [
  { ...BASE, id: 'mattoni-rossi', name: 'casa di mattoni rossi, alte finestre ad arco cerchiate di ferro, tetto di rame verde', use: 'dwelling', window: 'arched', width: 10, height: 18, sill: 6, cornice: 'plain', plinth: 'stone', roof: 'pitched', slope: 1, texture: 'brick', chimneys: 2, palette: P({ wall: 'a4523a', wall2: '5c5650', trim: '3a3a3a', roof: '5e9e8a', roof2: '4e8a76', frame: '2b2b2b', shutter: '2b2b2b', terrace: '7a6a5a', core: '8e4430', slab: '5c4a3a' }) },
  { ...BASE, id: 'mattoni-bruni', name: 'officina di mattoni bruni, oblò a due a due, tetto di rame, l’insegna', use: 'shop', window: 'porthole', pitch: 2, width: 9, height: 9, sill: 12, cornice: 'plain', plinth: 'stone', roof: 'hipped', slope: 1, texture: 'brick', chimneys: 3, signs: true, ground: 'shops', palette: P({ wall: '7a4a32', wall2: '4e4842', trim: '2e2e2e', roof: 'b87333', roof2: 'a06428', frame: '2b2b2b', shutter: '2b2b2b', terrace: '6a5a4a', core: '6a3e28', slab: '4e3e30' }) },
  { ...BASE, id: 'ferro-vetro', name: 'laboratorio di ferro e vetro, vetrate a griglia, mattoni scuri, il bar a terra', use: 'bar', window: 'glazing', width: 20, height: 20, sill: 5, cornice: 'plain', plinth: 'stone', roof: 'pitched', slope: 1, texture: 'brick', chimneys: 1, stairwell: 'strip', rooms: { ground: ['bar', 'kitchen', 'storeroom'] }, palette: P({ wall: '5e4038', wall2: '3e3a36', trim: '262626', roof: '5e9e8a', roof2: '4e8a76', frame: '1e1e1e', shutter: '1e1e1e', terrace: '5a4a3e', core: '503630', slab: '3e3028' }) },
  { ...BASE, id: 'albergo-ghisa', name: 'albergo di mattoni gialli e ghisa, finestre incorniciate, balconi di ferro a ogni piano, tetto d’ardesia', use: 'inn', window: 'framed', width: 10, height: 16, sill: 7, balconies: 'all', cornice: 'cornice', plinth: 'stone', roof: 'hipped', slope: 1, texture: 'brick', chimneys: 2, signs: true, rooms: { ground: ['tavern', 'kitchen', 'storeroom'] }, palette: P({ wall: 'b89058', wall2: '4e4842', trim: '2b2b2b', roof: '5a5a5e', roof2: '4c4c50', frame: '2b2b2b', shutter: '2b2b2b', terrace: '6a5a4a', core: 'a88050', slab: '4e3e30' }) },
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

export const TYPOLOGIES: Record<Setting, ToolTypology[]> = { neapolis: [...NEAPOLIS, ...STATION.neapolis], aurora: [...AURORA, ...STATION.aurora], steampunk: [...STEAMPUNK, ...STATION.steampunk] };

/**
 * The colours of the structure outside any building, by setting (T568's `OUTSIDE`): the ground (streets, yards, lanes, gardens, fences)
 * and the parts a building's palette repaints, as they stand on a street, a bridge, a yard. The set's letters say them in each module.
 */
export const OUTSIDE: Record<Setting, Record<string, string>> = {
  neapolis: { r: '6a6866', c: '8f8c86', l: '9e9a92', g: '6f9a4a', f: '3a3a3a', W: 'cbbfae', T: 'cbbfae', F: 'a89880', C: 'e6cf96', R: 'cbbfae', N: '2e2a26', k: 'cbbfae', Q: 'cbbfae' },
  aurora: { r: '9a8a70', c: 'a8977a', l: 'a08c6c', g: '6f9a4a', f: '6b4a2e', W: 'ddd3bf', T: 'ddd3bf', F: 'a89880', C: '5a3a22', R: 'cbbfae', N: '2e2a26', k: 'ddd3bf', Q: 'ddd3bf' },
  steampunk: { r: '6e6a66', c: '7e7872', l: '76706a', g: '5f7f45', f: '2e2e2e', W: '7a5a4a', T: '7a5a4a', F: 'a89880', C: '3a3a3a', R: 'cbbfae', N: '2e2a26', k: '7a5a4a', Q: '7a5a4a' },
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
}

/** The station of a setting (T597): its hall and, where the setting lets a building be of one storey, the modules of its hull. */
function stationOf(setting: Setting, T: ToolTypology[]): ToolMassing {
  const hall = draw(T, { 'stazione-cupola': 1 });
  const hull = setting === 'steampunk' ? undefined : draw(T, { 'stazione-modulo': 1 });
  const xml = stationXml(hall, hull, { modules: hull ? 2 : 0, green: setting === 'aurora', piers: setting === 'aurora' ? 1 : 4 });
  return { name: 'station', concept: 'una sala della stazione con la cupola', ground: 'lot', layers: 5, weight: 1, file: 'station', xml, body: 'station' };
}

/**
 * The author's premises for every setting (T594, M4; the author's of 28/11, docs/design/strutture-modulari.md § 14.3), what every massing of
 * the module keeps, the seed's and the Architect's: aurora never more than three storeys, small houses never stuck together, gardens around
 * them; neapolis up to the tower of ten storeys; the steampunk in between, two to four storeys, workshops apart by a lane or a yard.
 */
export const PREMISES: Record<Setting, MassingPremises> = {
  aurora: { storeys: { max: 3 }, footprint: { max: 12 }, touching: { max: 0 }, green: { min: 0.5 } },
  neapolis: { storeys: { max: 10 }, buildings: { min: 2 } },
  steampunk: { storeys: { min: 2, max: 4 }, footprint: { max: 16 }, touching: { max: 0 } },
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
    ];
  }
  if (setting === 'aurora') {
    const d = draw(T, { 'graticcio-bianco': 0.35, 'graticcio-ocra': 0.25, pietra: 0.25, 'intonaco-rosa': 0.2 });
    return [
      // The underground (T614): the cellars and the crypts under the houses' cores, no sewer nor metro (D4 A to T598).
      { name: 'lot', concept: 'un gruppo di case con i giardini', ground: 'lot', layers: 5, weight: 1, file: 'houses-lot', xml: auroraXml(d, { houses: 6, storeys: 5, stairs: 0 }), under: 'under-lot' },
      { name: 'block', concept: 'un borgo di case con i giardini', ground: 'block', layers: 5, weight: 1, file: 'houses-block', xml: auroraXml(d, { houses: 40, storeys: 5, stairs: 1 }), under: 'under-block' },
      stationOf(setting, T),
    ];
  }
  const d = draw(T, { 'mattoni-rossi': 0.35, 'mattoni-bruni': 0.3, 'ferro-vetro': 0.2, 'albergo-ghisa': 0.15 });
  return [
    // The underground (T614): the sewers with their manholes and the steam galleries with their station under a block, no cellars.
    { name: 'lot', concept: 'un cortile di officine', ground: 'lot', layers: 5, weight: 1, file: 'workshops-lot', xml: steampunkXml(d, { buildings: 2, storeys: 5, escapes: 0 }), under: 'under-lot' },
    { name: 'block', concept: 'un quartiere di officine', ground: 'block', layers: 5, weight: 1, file: 'workshops-block', xml: steampunkXml(d, { buildings: 16, storeys: 5, escapes: 2 }), under: 'under-block' },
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
    { name: 'borgo', concept: 'il borgo delle case a graticcio', massings: { lot: 0.6, block: 0.4 }, typologies: { 'graticcio-bianco': 0.45, 'graticcio-ocra': 0.35, 'intonaco-rosa': 0.2 } },
    { name: 'contrada', concept: 'la contrada delle case di pietra', massings: { lot: 0.7, block: 0.3 }, typologies: { pietra: 0.6, 'graticcio-ocra': 0.2, 'intonaco-rosa': 0.2 } },
  ],
  steampunk: [
    { name: 'fabbriche', concept: 'il quartiere delle fabbriche', massings: { lot: 0.5, block: 0.5 }, typologies: { 'mattoni-bruni': 0.45, 'ferro-vetro': 0.35, 'mattoni-rossi': 0.2 } },
    { name: 'viali', concept: 'i viali degli alberghi', massings: { lot: 0.5, block: 0.5 }, typologies: { 'albergo-ghisa': 0.4, 'mattoni-rossi': 0.4, 'ferro-vetro': 0.2 } },
  ],
};
