// The massings of the fifth trial (T568): the distribution of the mass depends on the universe (the author, 28/11): how many buildings, how
// tall, how close and with how much room around them is reasoned for each setting, not one for all. Every massing is a MarkovJunior program
// run by the game's engine on the grid of bays the kernel prepares (T543's, `prepared`), with one layer more on top: the **layer of the
// buildings**, where every column of a building holds the building's symbol (`#100` and on). The symbol is drawn once for the building,
// before the wave, by the program itself (the choice, `choiceXml`): it says the building's typology — style, palette, windows, the rhythm
// of its bays, its roof (edifici.ts) — and makes it one building: the kernel never opens a passage between two symbols (party walls).
//
// - `neapolis`: T543's massing, «perfect, it stays» (the author): the insulae around a courtyard, palazzi of one to four storeys along the
//   streets, a core for every palazzo of two storeys or more, the androne, porticoes, bridges. Two additions, both outside the program's
//   own rules: the copy of every palazzo's letter into the layer of the buildings just before the storeys are raised (the palazzo as T543
//   defines it: its columns of the same height, side by side), and the choice at the end. The copy is a rule node more, so the run draws
//   otherwise from the same seed (the androne and the porticoes fall elsewhere); the rules are T543's. Run under the flow of before, as T543.
//   And two grounds of their own, brutalist as the author wants them: the **villetta** (a villa of the rich in its garden, its terrace
//   reached by its core) and the **torre** (a tower of ten storeys on pilotis on the lot of one place: the block's grid cannot hold it).
// - `aurora` (medieval): never more than three storeys, small buildings, **never houses stuck together**: every footprint is placed only
//   where its border is free (a garden, a lane, a street around it); a house of two or three storeys on 3 × 3 bays has a core in a corner, one
//   of two storeys on a smaller footprint the outdoor stair (the «profferlo») up to the door of the upper storey; gardens in the free bays.
//   Pitched roofs only.
// - `steampunk` (orichalcum): in between: buildings of two to four storeys on footprints of 3 × 3 and 3 × 4 bays, apart by a lane or a yard,
//   the core in a corner, with the turret on some of them (a terrace) and the top without it on the others (a pitched roof); yards of cobbles.
//
// Every core and every outdoor stair is written by the rule that places its building (one each, by construction), the landing's door toward
// the building. The new programs run under the contract's semantics (the original's); T543's under the flow of before, as its laboratory
// measured it.

import { compileMjx } from '../../../src/mj/model';
import { runOn, type Grid3 } from '../../../src/mj/engine';
import { hash32 } from '../../../src/kernel/rng';
import { symbolName } from '../../../src/mj/symbols';
import type { Semantics } from '../../../src/mj/random';
import { MASSING_XML, prepared as t543Prepared } from '../grande/massa';
import { ROLES } from './tasselli';

export type Setting = 'neapolis' | 'aurora' | 'steampunk';
/** Where a complex stands: the lot of one place, the lot of a block (T543's), and the two lots of neapolis's additions. */
export type Ground = 'lotto' | 'blocco' | 'villetta' | 'torre';

/** The first number of the buildings' symbols: `#100` + k·4 + h (k the typology, h the height class it was drawn for). */
export const FIRST_SYMBOL = 100;

/** The typologies a massing draws among, with their weights (edifici.ts says what each is). */
export interface Draw {
  typologies: Array<{ id: string; weight: number }>;
}

/**
 * The choice, a MarkovJunior node on the layer of the buildings: a building whose columns hold one of `classes[h]` (its raw letters, the
 * height class h) not yet chosen gets a typology k, drawn by weight (`one`), and the symbol floods its columns of the same class (`all`):
 * one symbol per building, before the wave.
 */
export function choiceXml(draw: Draw, classes: string[], split: Record<number, number> = {}): { xml: string; symbols: string } {
  const sym = (k: number, h: number) => `#${FIRST_SYMBOL + k * 4 + h}`;
  const flood: string[] = [];
  const seed: string[] = [];
  draw.typologies.forEach((a, k) =>
    classes.forEach((cls, h) => {
      if (a.weight <= 0) return;
      flood.push(`<rule in="${sym(k, h)}[${cls}]" out="${sym(k, h)}${sym(k, h)}"/>`);
      seed.push(`<rule in="[${cls}]" out="${sym(k, h)}" p="${a.weight}"/>`);
    }),
  );
  const used = draw.typologies.flatMap((a, k) => (a.weight > 0 ? classes.map((_c, h) => sym(k, h)) : []));
  // A colour for every symbol (a numbered symbol has none of its own); the layer of the buildings is never drawn.
  const colors = used.map((s) => `<color symbol="${s}" value="808080"/>`).join('\n    ');
  // A class split into several buildings (the low palazzi of a row, each its own: they have no core to share): seeds drawn on it at once,
  // each a building of its own typology, that grow side by side (the `all` of the flood). `s`, T543's seed, is free by then.
  const pre = Object.entries(split)
    .map(([h, p]) => {
      const k = Number(h);
      const rules = draw.typologies.flatMap((a, i) => (a.weight > 0 ? [`<rule in="s" out="${sym(i, k)}" p="${a.weight}"/>`] : [])).join('\n    ');
      return `<prl in="[${classes[k]}]" out="s" p="${p}" steps="1"/>\n  <one>\n    ${rules}\n  </one>\n  `;
    })
    .join('');
  return { xml: `${pre}<markov>\n    ${colors}\n    <all>\n      ${flood.join('\n      ')}\n    </all>\n    <one>\n      ${seed.join('\n      ')}\n    </one>\n  </markov>`, symbols: used.join('') };
}

/** The typology of a building's symbol (its index in the draw), or undefined. */
export function typologyOf(ch: string): number | undefined {
  const name = symbolName(ch);
  if (!name.startsWith('#')) return undefined;
  const n = Number(name.slice(1)) - FIRST_SYMBOL;
  return n >= 0 ? Math.floor(n / 4) : undefined;
}

export interface Massing {
  setting: Setting;
  ground: Ground;
  /** The grid as the program left it: `storeys` layers of bays, and the layer of the buildings on top. */
  grid: Grid3;
  /** Layers of bays (rooms, roofs, turrets): the wave's grid. */
  storeys: number;
  ms: number;
  /** The letter of a bay (`ROLES`; the air "A", out of the grid the street at the bottom). */
  letter: (x: number, y: number, z: number) => string;
  /** The symbol of the building a column belongs to, if it belongs to one. */
  building: (x: number, y: number) => string | undefined;
}

const compiled = new Map<string, ReturnType<typeof compileMjx>>();
function compiledOf(xml: string, size: [number, number, number], semantics: Semantics) {
  const key = `${semantics}|${size.join(',')}|${xml}`;
  if (!compiled.has(key)) compiled.set(key, compileMjx(xml, { size, semantics }));
  return compiled.get(key)!;
}

/** A prepared grid with more layers (T543's prepares the ground only). */
function deeper(g: Grid3, Z: number): Grid3 {
  const out: Grid3 = { X: g.X, Y: g.Y, Z, cells: new Uint8Array(g.X * g.Y * Z), alphabet: [...g.alphabet], log: [], epoch: 0 };
  out.cells.set(g.cells.subarray(0, g.X * g.Y));
  return out;
}

function finish(setting: Setting, ground: Ground, grid: Grid3, storeys: number, ms: number): Massing {
  const letter = (x: number, y: number, z: number) => {
    if (x < 0 || y < 0 || x >= grid.X || y >= grid.Y || z < 0 || z >= storeys) return z === 0 ? 'S' : 'A';
    const ch = grid.alphabet[grid.cells[x + y * grid.X + z * grid.X * grid.Y]];
    return ch === '.' ? 'A' : ch;
  };
  const building = (x: number, y: number) => {
    if (x < 0 || y < 0 || x >= grid.X || y >= grid.Y) return undefined;
    const ch = grid.alphabet[grid.cells[x + y * grid.X + storeys * grid.X * grid.Y]];
    return typologyOf(ch) === undefined ? undefined : ch;
  };
  for (let z = 0; z < storeys; z++)
    for (let y = 0; y < grid.Y; y++)
      for (let x = 0; x < grid.X; x++) if (!ROLES.includes(letter(x, y, z))) throw new Error(`la massa ${setting} ${ground} lascia "${symbolName(letter(x, y, z))}" in ${x},${y},${z}`);
  return { setting, ground, grid, storeys, ms, letter, building };
}

// ---------------------------------------------------------------- neapolis: T543's insulae

/** T543's palazzi by their height class: the letter of the palazzo (a one storey; m e E two, n f F three, o g G four: rooms, core). */
export const NEAPOLIS_CLASSES = ['a', 'meE', 'nfF', 'ogG'];
/** The copy of a palazzo's letter into the layer of the buildings, just before the storeys are raised (the layer is the sixth). */
const COPY = `<prl>
    ${[...'amnoeEfFgG'].map((ch) => `<rule in="A A A A A ${ch}" out="${ch} A A A A ${ch}"/>`).join('\n    ')}
  </prl>
  <!-- up:`;

/** T543's program with the copy and the choice. */
export function neapolisXml(draw: Draw): string {
  // The palazzi of one storey (no core) are split into buildings of their own, the «bassi» along the street.
  const choice = choiceXml(draw, NEAPOLIS_CLASSES, { 0: 0.22 });
  return MASSING_XML.replace('values="ASUYOwxsabcdmnoefgEFGHBRqQkKTVPNZ"', `values="ASUYOwxsabcdmnoefgEFGHBRqQkKTVPNZ${choice.symbols}"`)
    .replace('<!-- up:', COPY)
    .replace(/<\/sequence>\s*$/, `  <!-- T568: the choice, once per palazzo, on the layer of the buildings -->\n  ${choice.xml}\n</sequence>`);
}

// ---------------------------------------------------------------- the new massings

/** The grid of a new massing: T543's ground (the streets of the block, the ring), `storeys` layers and the layer of the buildings. */
function preparedFor(ground: Ground, storeys: number): Grid3 {
  const g = t543Prepared(ground === 'blocco' ? 'blocco' : 'lotto');
  return deeper(g, storeys + 1);
}

/** A column rule, the bottom first (XML writes the layers from the top). */
const col = (cells: string[]) => [...cells].reverse().join(' ');

/**
 * A rule that places a footprint where its border is free (a street, the ring, a free bay: never another building), so no two buildings
 * touch: `inner` the footprint's rows as the bays it writes, `stair` the column of an outdoor stair of two bays beyond its first row (its
 * foot `x`, its head `u` against the building: it rises toward it), and before its foot the bay one climbs it from, kept free as a lane
 * (`L`: a border may hold it, never a footprint nor a stair; the kernel's walk found stairs whose foot gave onto another house's wall, or
 * onto the foot of another stair).
 * With the root's symmetry every turn of it.
 */
function placeRule(inner: string[], p: number, stair?: number): string {
  const h = inner.length, w = inner[0].length;
  const rows: string[] = [], out: string[] = [];
  if (stair !== undefined) {
    // The approach, three rows out: free, and kept free.
    rows.push([...Array(w + 2)].map((_v, x) => (x === stair + 1 ? '[USOL]' : '*')).join(''));
    out.push([...Array(w + 2)].map((_v, x) => (x === stair + 1 ? 'L' : '*')).join(''));
    // The stair's foot, two rows out from the building.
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
 * The houses of aurora. Footprints of 2 × 2, 2 × 3 and 3 × 3 bays (2.4 m a bay side: 5-7 m), placed where their border is free, so no two
 * houses touch; at most three storeys. A house of two or three storeys on 3 × 3 has its core in a corner, the landing's door toward the
 * house (j J its top, under the roof); one of two storeys on a smaller footprint the outdoor stair, the «profferlo», two bays from its side up
 * to the door of the upper storey. The rest are gardens; the ring and the block's streets lanes. Every roof pitched.
 */
export function auroraXml(draw: Draw, o: { houses: number; storeys: number }): string {
  const choice = choiceXml(draw, ['a', 'b', 'c']);
  // a one storey, b two, c three; the core d D (in a house of two), e E (of three); the stair x, its top z.
  return `<sequence values="ASUOYGHBRFqQkKjJxuzZLabcdDeE${choice.symbols}" symmetry="(xy)">
  <!-- the houses, apart -->
  <one steps="${o.houses}">
    ${placeRule(['aaa', 'aaa', 'aaa'], 0.3)}
    ${placeRule(['bbb', 'dbb', 'Dbb'], 0.6)}
    ${placeRule(['ccc', 'ecc', 'Ecc'], 0.45)}
    ${placeRule(['aa', 'aa', 'aa'], 0.5)}
    ${placeRule(['bb', 'bb', 'bb'], 0.4, 0)}
    ${placeRule(['bbb', 'bbb'], 0.4, 1)}
    ${placeRule(['aa', 'aa'], 0.35)}
    ${placeRule(['bb', 'bb'], 0.25, 0)}
  </one>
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
 * The workshops and houses of steampunk (orichalcum), between the two: footprints of 3 × 3 and 3 × 4 bays apart by a lane or a yard, two to
 * four storeys, the core in a corner; on some the turret and a terrace, on the others the top without it and a pitched roof. Yards of cobbles.
 */
export function steampunkXml(draw: Draw, o: { buildings: number; storeys: number }): string {
  const choice = choiceXml(draw, ['b', 'c', 'd']);
  // b two storeys, c three, d four. The core's two bays by height and kind (with the turret, or the top without it).
  const LAND = 'efgimp', FLIGHT = 'rstuvw';
  const kinds: Array<{ h: string; n: number; land: string; flight: string; turret: boolean }> = [];
  ['b', 'c', 'd'].forEach((h, i) => {
    kinds.push({ h, n: i + 2, land: LAND[i], flight: FLIGHT[i], turret: true });
    kinds.push({ h, n: i + 2, land: LAND[i + 3], flight: FLIGHT[i + 3], turret: false });
  });
  const place: string[] = [];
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
    // The rooms' columns: their roof is a terrace if the building's core has the turret (the copy says which: see below), else pitched.
    up.push(`<rule in="${col([h, ...Array(n).fill('A')])}" out="${col(['H', ...Array(n - 1).fill('B'), 'F'])}"/>`);
  }
  for (const k of kinds) {
    const mid = Array(Math.max(0, k.n - 2)).fill('k');
    const midQ = Array(Math.max(0, k.n - 2)).fill('K');
    up.push(`<rule in="${col([k.land, ...Array(k.n).fill('A')])}" out="${col(['q', ...mid, ...(k.turret ? ['k', 'T'] : ['j', 'F'])])}"/>`);
    up.push(`<rule in="${col([k.flight, ...Array(k.n).fill('A')])}" out="${col(['Q', ...midQ, ...(k.turret ? ['K', 'V'] : ['J', 'F'])])}"/>`);
  }
  return `<sequence values="ASUOYGHBRFqQkKTVjJbcd${LAND}${FLIGHT}${choice.symbols}" symmetry="(xy)">
  <one steps="${o.buildings}">
    ${place.join('\n    ')}
  </one>
  <prl>
    ${copyRules(copy, o.storeys)}
  </prl>
  <!-- up -->
  <prl>
    ${up.join('\n    ')}
  </prl>
  <!-- a building whose core has the turret: its roof is a terrace (R), the turret's door opens on it; the others' stay pitched (F) -->
  <all in="TF" out="TR"/>
  <all in="VF" out="VR"/>
  <all in="RF" out="RR"/>
  <prl in="U" out="Y"/>
  <prl in="O" out="S"/>
  ${choice.xml}
</sequence>`;
}

/**
 * The villetta of neapolis (a villa of the rich, brutalist): on the lot of one place, a villa of 3 × 3 bays and two storeys in the middle
 * of its garden, its core in a corner up to the turret, its roof a terrace (lived in: a pergola, plants), reached.
 */
export function villettaXml(draw: Draw, storeys: number): string {
  const choice = choiceXml(draw, ['v']);
  return `<sequence values="ASUOYGHBRFqQkKTVvwW${choice.symbols}" symmetry="(xy)">
  <one>
    ${placeRule(['vvv', 'wvv', 'Wvv'], 1)}
  </one>
  <prl>
    ${copyRules({ v: 'v', w: 'v', W: 'v' }, storeys)}
  </prl>
  <prl>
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
 * The tower of neapolis (brutalist): on the lot of one place, a tower of 4 × 4 bays and `floors` storeys on pilotis (the ground storey a
 * portico, the core closed), the core inside up to the turret, the roof a terrace; the ring a paved plaza.
 */
export function torreXml(draw: Draw, floors: number): string {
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

// ---------------------------------------------------------------- running them

export interface MassingSpec {
  setting: Setting;
  draw: Draw;
  /** Layers of bays on each ground (the wave's grid; the layer of the buildings is one more). */
  storeys: Partial<Record<Ground, number>>;
}

/** The text of a massing's program (for the report and the study). */
export function massingXml(spec: MassingSpec, ground: Ground): string {
  const storeys = spec.storeys[ground];
  if (storeys === undefined) throw new Error(`${spec.setting} non ha la massa ${ground}`);
  if (spec.setting === 'neapolis' && (ground === 'lotto' || ground === 'blocco')) return neapolisXml(spec.draw);
  if (ground === 'villetta') return villettaXml(spec.draw, storeys);
  if (ground === 'torre') return torreXml(spec.draw, storeys - 1);
  return spec.setting === 'aurora' ? auroraXml(spec.draw, { houses: ground === 'blocco' ? 40 : 6, storeys }) : steampunkXml(spec.draw, { buildings: ground === 'blocco' ? 16 : 2, storeys });
}

/** The massing of a setting on a ground at a seed. */
export function massing(spec: MassingSpec, ground: Ground, seed: number): Massing {
  const storeys = spec.storeys[ground];
  if (storeys === undefined) throw new Error(`${spec.setting} non ha la massa ${ground}`);
  const t0 = performance.now();
  const t543 = spec.setting === 'neapolis' && (ground === 'lotto' || ground === 'blocco');
  const semantics: Semantics = t543 ? 'ours' : 'mj';
  const grid = t543 ? deeper(t543Prepared(ground as 'lotto' | 'blocco'), storeys + 1) : preparedFor(ground, storeys);
  const p = compiledOf(massingXml(spec, ground), [grid.X, grid.Y, grid.Z], semantics);
  const r = runOn(grid, p.program, hash32(seed, 4321), 4_000_000, { side: 1024, cells: 64_000_000 }, { deadline: 30_000, semantics });
  if (!r.finished) throw new Error(`la massa ${spec.setting} ${ground} non finisce (${r.steps} passi; ${(r.unused ?? []).join('; ')})`);
  return finish(spec.setting, ground, grid, storeys, performance.now() - t0);
}

/** The massing as text, a storey after the other, the layer of the buildings last (its buildings as letters a, b, c…). */
export function massingText(m: Massing): string {
  const out: string[] = [];
  const syms = new Map<string, string>();
  for (let z = 0; z <= m.storeys; z++) {
    out.push(z < m.storeys ? `piano ${z}:` : 'edifici:');
    for (let y = m.grid.Y - 1; y >= 0; y--) {
      let row = '';
      for (let x = 0; x < m.grid.X; x++) {
        if (z < m.storeys) row += m.letter(x, y, z).replace('A', '.');
        else {
          const b = m.building(x, y);
          if (!b) row += '.';
          else {
            if (!syms.has(b)) syms.set(b, String.fromCharCode(97 + (syms.size % 26)));
            row += syms.get(b);
          }
        }
      }
      out.push(row);
    }
  }
  return out.join('\n');
}
