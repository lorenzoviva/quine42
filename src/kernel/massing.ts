// The massings of the complexes as the Council writes them (T594, M4 of the chain of docs/design/strutture-modulari.md § 11; ADR-0301): what
// a massing is measured by, the premises it keeps, the choice of the typologies the kernel adds to it, and the proof a massing passes before
// it comes into a module of the universe.
//
// - **The measures** (`measureMassing`): the fifth trial's premises (lab/strutture-modulari/coerenti/coerenza.ts, `premisesOf`, T568), read on
//   the massing's letters instead of the voxels: how many buildings, the storeys of rooms of each, the bays each covers, the share of the
//   buildings with a column beside another's (side by side or apart), the gap to the nearest, the green of the open ground, the density.
// - **The premises** (`MassingPremises`, complex.ts): what the author said of every universe on 28/11 (aurora never more than three storeys,
//   small houses apart with their gardens; neapolis T543's insulae side by side, the villa, the tower of ten storeys; the steampunk in
//   between), in the module (`premises`, every massing of it keeps them) and in a massing (its own, what it promises). A massing that breaks
//   one on the seeds of proof does not come in (rule 2), and goes back to the Architect with the reason.
// - **The choice** (`choiceXml`, `withChoice`): the layer of the buildings holds a class a column (`a`-`d`: one letter a building, two buildings
//   side by side two letters); the kernel adds the node that draws every building's typology once, by the weights, before the wave (T568).
// - **The proof** (`proveMassing`): the shape, the program run on the seeds of proof (it ends, it leaves only the letters of `MASSING_ROLES`,
//   every seed has a building, every building a storey), the premises, and the wave of the module's set on the lot of a place at three seeds
//   (`MASSING_WEAVE_SEEDS`, T617: a massing one of them does not weave is fragile, and does not come in), with the kernel's walk
//   (`buildComplex`, bare: the passes do not change what is reached).

import { buildComplex, drawnStoreys, normalShares, SMALL_BUILDINGS, STOREY_LETTERS, COMPLEX_GROUNDS, COMPLEX_LIMITS, FIRST_BUILDING_SYMBOL, MASSING_PROGRAM_RE, massingsErrors, PREMISE_KEYS, runMassing, type ComplexBuilding, type ComplexModule, type ComplexMassing, type MassingPremises, type MassingSpec, type PremiseBound, type SmallRun, type TypologySpec, type UnderPremises } from './complex';
import { UNDER_LIMITS, underNetsOf, type UnderAsk } from './complexunder';
import type { BrickSetSpec } from './bricks';
import { hash32, hashStr } from './rng';

/** The letters of a storey one lives in: rooms, porticoes and pilotis, the stair core's segments under the roof (complex.ts holds them, T689). */
export { STOREY_LETTERS };

/** The classes the layer of the buildings may hold in a massing the Council writes: one letter a building, the kernel's choice reads them. */
export const BUILDING_CLASSES = ['a', 'b', 'c', 'd'] as const;

/** The seeds a massing is proved on (rule 2): its premises hold on all of them. */
export const MASSING_PROOF_SEEDS = [1, 2, 3, 4, 5, 6] as const;

/**
 * The seeds the proof weaves (T617, D2 A of T596): the wave of each closes on its own, never at its next, as every massing of the seed weaves
 * at each of the six; the walk reaches every room of the ground at the seed or at one of the two after it (D8 A, as before). A massing one
 * of them does not weave goes back to the Architect with the seed and why; the world, where a place's seed does not weave, takes the next
 * (`COMPLEX_RETRIES`).
 */
export const MASSING_WEAVE_SEEDS = [1, 2, 3] as const;

/** A spread of a measure over the buildings of a seed. */
export interface Spread {
  min: number;
  max: number;
  mean: number;
}

/** What the kernel measures of a massing at a seed (the fifth trial's premises, on the letters). */
export interface MassingMeasure {
  seed: number;
  buildings: number;
  /** Storeys of rooms of the buildings (`STOREY_LETTERS` in a column, the tallest column of a building). */
  storeys: Spread;
  /** Bays of ground a building covers. */
  footprint: Spread;
  /** The share of the buildings with a column beside a column of another one. */
  touching: number;
  /** Bays of open ground from a building to the nearest other one, on average (0 side by side). */
  gap: number;
  /** The share of the open ground inside the ring that is a garden (`G`). */
  green: number;
  /** The share of the ground inside the ring under a building. */
  density: number;
  /**
   * What the kernel made of the buildings too small to live in (T721, `smallBuildings`): the annexes of one bay, the bays joined to a building
   * beside, the bays become terraces on the ground. Absent, none measured.
   */
  annexes?: number;
  merged?: number;
  terraces?: number;
}

const round = (v: number) => Math.round(v * 1000) / 1000;
const spread = (vs: number[]): Spread => (vs.length ? { min: Math.min(...vs), max: Math.max(...vs), mean: round(vs.reduce((a, b) => a + b, 0) / vs.length) } : { min: 0, max: 0, mean: 0 });

/**
 * The buildings of a massing as one sees them: the columns of a building side by side. Two houses apart that drew the same typology and
 * class hold the same symbol (the choice draws by symbol), and are two buildings to the eye and to the premises.
 */
export function apartBuildings(buildings: readonly ComplexBuilding[]): Array<Pick<ComplexBuilding, 'columns'>> {
  const out: Array<Pick<ComplexBuilding, 'columns'>> = [];
  for (const b of buildings) {
    const left = new Map(b.columns.map((c) => [`${c.x},${c.y}`, c]));
    for (const start of b.columns) {
      if (!left.has(`${start.x},${start.y}`)) continue;
      const part: ComplexBuilding['columns'] = [];
      const stack = [start];
      left.delete(`${start.x},${start.y}`);
      while (stack.length) {
        const c = stack.pop()!;
        part.push(c);
        for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
          const k = `${c.x + dx},${c.y + dy}`;
          const n = left.get(k);
          if (n) left.delete(k), stack.push(n);
        }
      }
      out.push({ columns: part });
    }
  }
  return out;
}

/** The measures of a massing run (`runMassing`), on its buildings as one sees them (`apartBuildings`); with `small`, what the kernel made of the small ones (T721). */
export function measureMassing(m: ComplexMassing, drawn: readonly ComplexBuilding[], seed = 0, small?: SmallRun): MassingMeasure {
  const { X, Y, Z } = m;
  const buildings = apartBuildings(drawn);
  const storeysOf = (x: number, y: number) => {
    let n = 0;
    for (let z = 0; z < Z; z++) if (STOREY_LETTERS.has(m.letter(x, y, z))) n++;
    return n;
  };
  const storeys = buildings.map((b) => Math.max(0, ...b.columns.map((c) => storeysOf(c.x, c.y))));
  let touching = 0, gapSum = 0, gapN = 0;
  for (const b of buildings) {
    let touch = false, nearest = Infinity;
    for (const c of b.columns)
      for (const o of buildings) {
        if (o === b) continue;
        for (const d of o.columns) {
          if (Math.abs(d.x - c.x) + Math.abs(d.y - c.y) === 1) touch = true;
          nearest = Math.min(nearest, Math.max(Math.abs(d.x - c.x), Math.abs(d.y - c.y)) - 1);
        }
      }
    if (touch) touching++;
    if (nearest < Infinity) (gapSum += Math.max(0, nearest)), gapN++;
  }
  let inner = 0, built = 0, open = 0, green = 0;
  for (let y = 1; y < Y - 1; y++)
    for (let x = 1; x < X - 1; x++) {
      inner++;
      if (m.building(x, y) >= 0) built++;
      else {
        open++;
        if (m.letter(x, y, 0) === 'G') green++;
      }
    }
  return {
    seed,
    buildings: buildings.length,
    storeys: spread(storeys),
    footprint: spread(buildings.map((b) => b.columns.length)),
    touching: round(buildings.length ? touching / buildings.length : 0),
    gap: round(gapN ? gapSum / gapN : 0),
    green: round(open ? green / open : 0),
    density: round(inner ? built / inner : 0),
    ...(small ? { annexes: drawn.filter((b) => b.annex).length, merged: small.merged, terraces: small.terraces } : {}),
  };
}

/** Two bounds as one: the higher min, the lower max (what both promise). */
const meet = (a: PremiseBound | undefined, b: PremiseBound | undefined): PremiseBound | undefined => {
  if (!a) return b;
  if (!b) return a;
  const min = a.min === undefined ? b.min : b.min === undefined ? a.min : Math.max(a.min, b.min);
  const max = a.max === undefined ? b.max : b.max === undefined ? a.max : Math.min(a.max, b.max);
  return { ...(min !== undefined ? { min } : {}), ...(max !== undefined ? { max } : {}) };
};

/**
 * The premises a massing of a module keeps: the module's (the author's for the universe) and its own. A landmark, which is what the houses of its
 * universe are not (neapolis's tower, T615; a castle over its village of small houses, T837), keeps its own in place of the module's where it says
 * them, and never the module's number of buildings.
 */
export function premisesFor(mod: Pick<ComplexModule, 'premises'>, m: Pick<MassingSpec, 'premises' | 'landmark'>): MassingPremises {
  const out: MassingPremises = {};
  for (const k of PREMISE_KEYS) {
    const b = meet(m.landmark === true && (k === 'buildings' || m.premises?.[k]) ? undefined : mod.premises?.[k], m.premises?.[k]);
    if (b && (b.min !== undefined || b.max !== undefined)) out[k] = b;
  }
  // The shares of the storeys (T689): the massing's own, else the module's; a landmark only its own (as `storeySharesFor`).
  const shares = m.premises?.storeyShares ?? (m.landmark === true ? undefined : mod.premises?.storeyShares);
  if (shares) out.storeyShares = shares;
  // The attics (T728): likewise.
  const attic = m.premises?.attic ?? (m.landmark === true ? undefined : mod.premises?.attic);
  if (attic !== undefined) out.attic = attic;
  return out;
}

const PREMISE_WORDS: Readonly<Record<(typeof PREMISE_KEYS)[number], string>> = {
  storeys: 'piani di un edificio',
  footprint: 'vani di un edificio',
  buildings: 'edifici',
  touching: 'quota degli edifici accostati a un altro',
  green: 'quota di verde della terra libera',
};

const outOf = (v: number, b: PremiseBound) => (b.min !== undefined && v < b.min) || (b.max !== undefined && v > b.max);
const boundText = (b: PremiseBound) => (b.min !== undefined && b.max !== undefined ? `da ${b.min} a ${b.max}` : b.min !== undefined ? `almeno ${b.min}` : `al più ${b.max}`);

/** What a massing's measures break of its premises (the reasons, in the words the Council reads back), none if it keeps them all. */
export function premisesBroken(measures: readonly MassingMeasure[], p: MassingPremises): string[] {
  const out: string[] = [];
  if (!measures.length) return out;
  for (const k of ['storeys', 'footprint'] as const) {
    const b = p[k];
    if (!b) continue;
    const lo = Math.min(...measures.map((m) => m[k].min)), hi = Math.max(...measures.map((m) => m[k].max));
    if ((b.min !== undefined && lo < b.min) || (b.max !== undefined && hi > b.max)) out.push(`${PREMISE_WORDS[k]} ${lo === hi ? lo : `da ${lo} a ${hi}`}, la premessa ${boundText(b)}`);
  }
  if (p.buildings) {
    const bad = measures.filter((m) => outOf(m.buildings, p.buildings!));
    if (bad.length) out.push(`${PREMISE_WORDS.buildings} ${bad.map((m) => `${m.buildings} al seme ${m.seed}`).slice(0, 3).join(', ')}, la premessa ${boundText(p.buildings)}`);
  }
  for (const k of ['touching', 'green'] as const) {
    const b = p[k];
    if (!b) continue;
    const mean = round(measures.reduce((a, m) => a + m[k], 0) / measures.length);
    if (outOf(mean, b)) out.push(`${PREMISE_WORDS[k]} ${mean} in media, la premessa ${boundText(b)}`);
  }
  return out;
}

// ---------------------------------------------------------------- the choice of the typologies

/** The weights of a massing's typologies, by the index of the typology in the module (0 the ones it never draws). */
export interface Draw {
  typologies: Array<{ id: string; weight: number }>;
}

/**
 * The choice (T568), a MarkovJunior node on the layer of the buildings: a building whose columns hold one of `classes[h]` not yet chosen
 * gets a typology k, drawn by weight (`one`), and the symbol `#100 + 4k + h` floods its columns of the same class (`all`): one symbol per
 * building, before the wave. `split` breaks a class into several buildings first (the «bassi» of neapolis, D6 A). Its symbols go in the
 * program's `values`.
 */
export function choiceXml(draw: Draw, classes: readonly string[], split: Record<number, number> = {}, first = 0): { xml: string; symbols: string } {
  // `first`: the class index of `classes[0]` (T597: two choices in a program, each its typologies, never the same symbol).
  const sym = (k: number, h: number) => `#${FIRST_BUILDING_SYMBOL + k * 4 + h + first}`;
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
  const colors = used.map((s) => `<color symbol="${s}" value="808080"/>`).join('\n    ');
  // A class split into several buildings (the low palazzi of a row, each its own: they have no core to share).
  const pre = Object.entries(split)
    .map(([h, p]) => {
      const k = Number(h);
      const rules = draw.typologies.flatMap((a, i) => (a.weight > 0 ? [`<rule in="s" out="${sym(i, k)}" p="${a.weight}"/>`] : [])).join('\n    ');
      return `<prl in="[${classes[k]}]" out="s" p="${p}" steps="1"/>\n  <one>\n    ${rules}\n  </one>\n  `;
    })
    .join('');
  return { xml: `${pre}<markov>\n    ${colors}\n    <all>\n      ${flood.join('\n      ')}\n    </all>\n    <one>\n      ${seed.join('\n      ')}\n    </one>\n  </markov>`, symbols: used.join('') };
}

/** Whether a program already draws the buildings' typologies itself (a symbol `#1nn` of the layer of the buildings). */
const drawsItself = (xml: string): boolean => /#1\d\d\b/.test(xml);

/**
 * A massing the Council wrote with the choice the kernel adds (T594): its root a `<sequence values="…">` whose letters hold the classes of
 * the buildings it uses (`BUILDING_CLASSES`); the choice by the weights (typology id → weight, the rest 0) goes last, its symbols in the
 * values. A program that draws itself stays as it is. Throws why not.
 */
export function withChoice(xml: string, typologies: readonly TypologySpec[], weights: Readonly<Record<string, number>>): string {
  if (drawsItself(xml)) return xml;
  const root = /^((?:\s*<!--[\s\S]*?-->)*\s*<sequence\b[^>]*?\bvalues=")([^"]*)(")/.exec(xml);
  if (!root) throw new Error('il programma comincia con <sequence values="…">');
  const end = xml.lastIndexOf('</sequence>');
  if (end < 0 || xml.slice(end + '</sequence>'.length).trim()) throw new Error('il programma finisce con </sequence>');
  const classes = BUILDING_CLASSES.filter((c) => root[2].includes(c));
  if (!classes.length) throw new Error(`i valori non hanno nessuna classe degli edifici (${BUILDING_CLASSES.join(' ')})`);
  const draw: Draw = { typologies: typologies.map((t) => ({ id: t.id, weight: Math.max(0, Math.min(1, Number(weights[t.id]) || 0)) })) };
  if (!draw.typologies.some((t) => t.weight > 0)) throw new Error('nessuna tipologia ha un peso');
  const choice = choiceXml(draw, classes);
  const body = xml.slice(root[0].length, end);
  return `${root[1]}${root[2]}${choice.symbols}${root[3]}${body.replace(/\s*$/, '')}\n  <!-- the choice, once per building (the kernel's, T594) -->\n  ${choice.xml}\n</sequence>\n`;
}

// ---------------------------------------------------------------- the proof

/**
 * The turrets that open on nothing (T596): the turret of a core (`T` the landing, `V` the flight, the set's `torrino`, the same in every
 * setting) has its door only on the side of `T` away from `V`, so the bay there on the same layer must be a terrace (`R`); else the wave of
 * the set cannot close («le condizioni iniziali sono contraddittorie»), which says nothing the Architect can mend. Said bay by bay, before the wave.
 */
export function turretErrors(m: Pick<ComplexMassing, 'X' | 'Y' | 'Z' | 'letter'>): string[] {
  const out: string[] = [];
  const sides = [[1, 0], [-1, 0], [0, 1], [0, -1]] as const;
  for (let z = 0; z < m.Z; z++)
    for (let y = 0; y < m.Y; y++)
      for (let x = 0; x < m.X; x++) {
        if (m.letter(x, y, z) !== 'T') continue;
        const d = sides.find(([dx, dy]) => m.letter(x + dx, y + dy, z) === 'V');
        if (!d) {
          out.push(`il torrino in ${x},${y},${z} non ha la sua rampa (\`V\` accanto a \`T\`)`);
          continue;
        }
        const bx = x - d[0], by = y - d[1];
        const there = m.letter(bx, by, z);
        if (there !== 'R') out.push(`il torrino in ${x},${y},${z} si apre solo dal lato di \`T\` opposto a \`V\`, verso ${bx},${by}: lì ci vuole una terrazza \`R\` sullo stesso strato, non \`${there}\``);
      }
  return out;
}

/** The landings of the stair core and their flights (T634): the brick of a segment is the landing and the flights side by side. */
const CORE_PAIRS: ReadonlyArray<readonly [string, string]> = [['q', 'Q'], ['k', 'K'], ['j', 'J']];
const LANDING_FLIGHT: Readonly<Record<string, string>> = { q: 'Q', k: 'K', j: 'J', T: 'V' };
/** The letters an outdoor stair may stand on in any set of the seed (the foot and the head; neapolis's also on a yard or a terrace). */
const STAIR_FEET: ReadonlySet<string> = new Set([...'xuYR']);

/**
 * The letters a set's bay over the air may stand on (T634): those under a brick's bay that may stand on the air (`A`), as the outdoor
 * stair's over its foot and its head; a door may give on that air (the stair's landing). Neapolis's stairs stand also on a yard or a
 * terrace, aurora's and the steampunk's only where the massing puts them.
 */
export function stairFeetOf(spec: Pick<BrickSetSpec, 'bricks'>): Set<string> {
  const out = new Set<string>();
  for (const b of spec.bricks ?? [])
    for (const [cell, letters] of Object.entries(b.roles ?? {})) {
      const m = /^(\d),(\d),(\d)$/.exec(cell);
      if (!m || m[3] === '0' || !String(letters).includes('A')) continue;
      const under = b.roles[`${m[1]},${m[2]},${Number(m[3]) - 1}`];
      for (const c of String(under ?? '')) out.add(c);
    }
  return out;
}
/** What may face a passage (a door, a room's open side) in the sets of the seed (T634, read on their faces): never a flight, a well, a wall. */
const OPENS = new Set([...'ASYGPHBRFqkTjNxZ']);
/** What may stand over a room, a portico, the top of the core (a ceiling, `stacks`): never the air nor a segment of the core. */
const OVER_COVERED = new Set([...'SYGPHBRFNxu']);
const COVERED = new Set([...'HBPjJ']);
const SIDES = [[1, 0], [-1, 0], [0, 1], [0, -1]] as const;

/**
 * The bays the wave of the set can never close on, read on the letters before it (T634, D3 B of T596, ADR-0320: what `waveWhy` found,
 * T618, ADR-0315), the same in the three sets of the seed, so never a massing that weaves (`tests/massing.test.ts`):
 * - **the landing's door** (`q` `k` `j`, as the turret's, `turretErrors`): only on the side of the landing away from its flights (`Q` `K`
 *   `J`), so the bay there on the same layer is never the air (unless an outdoor stair of the set may stand under it,
 *   `stairFeetOf`), a flight or a well, nor a bay of another building (between two buildings a wall); a landing without its flights, a
 *   flight without its landing, never;
 * - **a room has a way in** (`H` `B`): a side at least toward a bay of its own building or the open ground that a door or an open side meets
 *   (a room, a portico, a terrace, the street, the landing whose door faces it…), never only the air, a flight, another building;
 * - **a ceiling** over a room, a portico and the top of the core (`H` `B` `P` `j` `J`): never the air, nor a segment of the core; over a
 *   landing (`q` `k`) its segment above or its top (`k` `j` `T`), over the flights (`Q` `K`) theirs (`K` `J` `V`). The top layer of the grid
 *   has nothing over it in the wave (the roofs are the kernel's pass).
 * Said bay by bay, at most `max`, after the turret's.
 */
export function bayErrors(m: Pick<ComplexMassing, 'X' | 'Y' | 'Z' | 'letter' | 'building'>, o: { feet?: ReadonlySet<string>; max?: number } = {}): string[] {
  const feet = o.feet ?? STAIR_FEET, max = o.max ?? 6;
  const out = turretErrors(m);
  const inGrid = (x: number, y: number) => x >= 0 && y >= 0 && x < m.X && y < m.Y;
  const other = (x: number, y: number, nx: number, ny: number) => inGrid(nx, ny) && m.building(nx, ny) >= 0 && m.building(nx, ny) !== m.building(x, y) && m.building(x, y) >= 0;
  /** Whether the bay at n may hold an opening toward the bay at (x, y, z): its letter, its building, an outdoor stair under the air. */
  const opens = (x: number, y: number, z: number, nx: number, ny: number) => {
    if (other(x, y, nx, ny)) return false;
    const L = m.letter(nx, ny, z);
    if (!OPENS.has(L)) return false;
    // A landing opens only on its door's side: its flight beyond it, in the same line (the turret's onto a terrace).
    const flight = LANDING_FLIGHT[L];
    if (flight) return m.letter(2 * nx - x, 2 * ny - y, z) === flight;
    return L !== 'A' || (inGrid(nx, ny) && z > 0 && feet.has(m.letter(nx, ny, z - 1)));
  };
  /** The sides of a landing's door: away from each flight beside it (the brick may turn toward any). */
  const doors = (x: number, y: number, z: number, flight: string) => SIDES.filter(([dx, dy]) => m.letter(x + dx, y + dy, z) === flight).map(([dx, dy]) => [-dx, -dy] as const);
  for (let z = 0; z < m.Z && out.length < max; z++)
    for (let y = 0; y < m.Y && out.length < max; y++)
      for (let x = 0; x < m.X && out.length < max; x++) {
        const L = m.letter(x, y, z);
        const pair = CORE_PAIRS.find((p) => p.includes(L));
        if (pair) {
          const [landing, flight] = pair;
          const mate = L === landing ? flight : landing;
          if (!SIDES.some(([dx, dy]) => m.letter(x + dx, y + dy, z) === mate)) {
            out.push(L === landing ? `il pianerottolo \`${L}\` in ${x},${y},${z} non ha la sua rampa (\`${flight}\` accanto)` : `la rampa \`${L}\` in ${x},${y},${z} non ha il suo pianerottolo (\`${landing}\` accanto)`);
            continue;
          }
          if (L === landing) {
            const ways = doors(x, y, z, flight);
            if (!ways.some(([dx, dy]) => opens(x, y, z, x + dx, y + dy))) {
              const [dx, dy] = ways[0];
              const bx = x + dx, by = y + dy;
              const why = other(x, y, bx, by) ? 'un altro edificio (fra due edifici c\'è sempre muro)' : `\`${m.letter(bx, by, z)}\``;
              out.push(`il pianerottolo \`${L}\` in ${x},${y},${z} ha la porta solo sul lato opposto alla rampa \`${flight}\`, verso ${bx},${by}: lì c'è ${why}; ci vuole una stanza dello stesso edificio (o, al pian terreno, la strada, il cortile, il giardino)`);
              continue;
            }
          }
          if (z + 1 < m.Z) {
            const up = m.letter(x, y, z + 1), want = L === 'q' || L === 'k' ? 'kjT' : L === 'Q' || L === 'K' ? 'KJV' : '';
            if (want && !want.includes(up)) out.push(`sopra \`${L}\` in ${x},${y},${z} c'è \`${up}\`: il nucleo sale coi suoi segmenti (${[...want].map((c) => `\`${c}\``).join(' ')}) fino alla cima`);
          }
        }
        if ((L === 'H' || L === 'B') && !SIDES.some(([dx, dy]) => opens(x, y, z, x + dx, y + dy)))
          out.push(`la stanza \`${L}\` in ${x},${y},${z} non ha da dove entrare: attorno solo aria, rampe del nucleo o un altro edificio (fra due edifici c'è sempre muro); accanto ci vuole una stanza dello stesso edificio, il pianerottolo con la porta verso di lei${z === 0 ? ', la strada, il cortile o il giardino' : ', una terrazza'}`);
        if (COVERED.has(L) && z + 1 < m.Z) {
          const up = m.letter(x, y, z + 1);
          if (!OVER_COVERED.has(up)) out.push(`sopra \`${L}\` in ${x},${y},${z} c'è \`${up}\`: una stanza, un portico, la cima del nucleo vogliono un solaio sopra (\`B\`, \`F\`, \`R\`), mai ${up === 'A' ? "l'aria" : 'un segmento del nucleo'}`);
        }
      }
  return out.slice(0, max);
}

export interface MassingProof {
  errors: string[];
  measures: MassingMeasure[];
}

/**
 * Whether a massing may come into its module (rule 2): its shape, its program run on the seeds of proof (it ends, leaves only the letters of
 * the massing, a building at least on every seed, a storey in every building), the premises of the module and its own; with `weave`, the
 * wave of the module's set closes on each of `MASSING_WEAVE_SEEDS` (each on its own, T617) and the kernel's walk reaches every room of their
 * ground storeys (at the seed or at one of the two after it; `buildComplex`, bare), and before it, on every seed of proof, no bay breaks the
 * rules of the set's bricks on the letters (`bayErrors`, T634). `files` the module's files (`moduleFiles`); the program is `xml`, not yet among them;
 * `deadline` the milliseconds of each seed's weave.
 */
export function proveMassing(mod: ComplexModule, files: Readonly<Record<string, string>>, spec: MassingSpec, xml: string, o: { weave?: boolean; seeds?: readonly number[]; weaveSeeds?: readonly number[]; deadline?: number } = {}): MassingProof {
  const errors = massingsErrors([spec]);
  if (xml.length > COMPLEX_LIMITS.program) errors.push(`il programma è lungo ${xml.length} caratteri, al più ${COMPLEX_LIMITS.program}`);
  if (!(COMPLEX_GROUNDS as readonly string[]).includes(spec.ground)) return { errors, measures: [] };
  if (errors.length) return { errors, measures: [] };
  const measures: MassingMeasure[] = [];
  const feet = stairFeetOf(mod.spec);
  for (const seed of o.seeds ?? MASSING_PROOF_SEEDS) {
    let run: ReturnType<typeof runMassing>;
    try {
      run = runMassing(mod, spec, xml, seed, 5_000);
    } catch (e) {
      errors.push(`seme ${seed}: ${(e as Error).message}`);
      continue;
    }
    if (!run.buildings.length) {
      errors.push(`seme ${seed}: nessun edificio nel livello degli edifici (una classe ${BUILDING_CLASSES.join(' ')} su ogni colonna di un edificio, in cima)`);
      continue;
    }
    // The bays the wave cannot close on (T634) where the proof weaves, on every seed of proof (a check on the letters costs nothing); the
    // turret's always, as before (a block's proof does not weave, and the seed's own block does not close at every seed: the world passes on).
    const shut = o.weave ? bayErrors(run.massing, { feet }) : turretErrors(run.massing);
    if (shut.length) {
      errors.push(...shut.slice(0, 2).map((e) => `seme ${seed}: ${e}`));
      continue;
    }
    const m = measureMassing(run.massing, run.buildings, seed, run.small);
    if (m.storeys.min < 1) errors.push(`seme ${seed}: un edificio senza un piano di stanze (${[...STOREY_LETTERS].join('')})`);
    // The buildings too small to live in (T721, ADR-0380): the kernel joins them to the one beside and keeps a few as annexes of one bay; what
    // it must throw away (a terrace on the ground) the program should not have drawn.
    if (run.small.terraces) errors.push(`seme ${seed}: ${smallText(run.small)}`);
    measures.push(m);
  }
  if (errors.length) return { errors: errors.slice(0, 6), measures };
  errors.push(...premisesBroken(measures, premisesFor(mod, spec)));
  if (errors.length || !o.weave) return { errors, measures };
  const trial: ComplexModule = { ...mod, massings: [...mod.massings.filter((m) => m.name !== spec.name), spec] };
  const trialFiles = { ...files, [mod.dir + spec.program]: xml };
  const seeds = o.weaveSeeds ?? MASSING_WEAVE_SEEDS;
  const failed: string[] = [];
  for (const seed of seeds) {
    try {
      // The wave closes at the seed itself; the walk, as the world reaches it, at the seed or at one of the two after it.
      let r = buildComplex(trial, trialFiles, spec.name, seed, { bare: true, retries: 0, deadline: o.deadline ?? 25_000, explain: true });
      if (r.info.problems?.length) r = buildComplex(trial, trialFiles, spec.name, seed, { bare: true, retries: 2, deadline: o.deadline ?? 25_000 });
      if (r.info.problems?.length) failed.push(`seme ${seed}: il set non la regge del tutto: ${r.info.problems.slice(0, 2).join(' | ')}`);
    } catch (e) {
      // The chain of one seed says it as `seme <n>: why`.
      const why = (e as Error).message.replace(/^nessun seme regge [^:]*: /, '');
      failed.push(why.startsWith(`seme ${seed}:`) ? why : `seme ${seed}: ${why}`);
    }
  }
  if (failed.length) errors.push(`la massa è fragile: regge a ${seeds.length - failed.length} semi su ${seeds.length}, e deve reggere a tutti`, ...failed);
  return { errors, measures };
}

/**
 * Why the small buildings of a seed do not stand (T721): what the program drew without a square of 2 × 2 covered bays on the ground, and what the
 * kernel had to make a terrace of, with the rule (what the Architect reads back).
 */
export const smallText = (r: SmallRun): string =>
  `${r.before.small} edifici senza un quadrato di ${SMALL_BUILDINGS.side} × ${SMALL_BUILDINGS.side} vani coperti a terra (stanze, portici, il nucleo)${r.before.single ? `, ${r.before.single} di un vano solo` : ''}: il kernel ne fonde ${r.merged} vani con l'edificio accanto e ne tiene ${r.annexes.length} come annessi di un vano, ma ${r.terraces} vani diventano terrazze. Un edificio in cui si vive ha a terra almeno 2 × 2 vani (un vano è 2 × 2 caselle, la stanza abitabile è larga 3); un annesso di un vano (ripostiglio, rimessa) è raro: al più uno ogni tre edifici in cui si vive, uno almeno su ogni lotto`;

/** The measures of a massing in a line (what the Council is told and the feed says). */
export const measureText = (ms: readonly MassingMeasure[]): string => {
  if (!ms.length) return 'nessuna misura';
  const avg = (f: (m: MassingMeasure) => number) => round(ms.reduce((a, m) => a + f(m), 0) / ms.length);
  const annexes = ms.reduce((a, m) => a + (m.annexes ?? 0), 0);
  return `edifici ${Math.min(...ms.map((m) => m.buildings))}-${Math.max(...ms.map((m) => m.buildings))}${annexes ? ` (annessi di un vano ${annexes} in ${ms.length} semi)` : ''}, piani ${Math.min(...ms.map((m) => m.storeys.min))}-${Math.max(...ms.map((m) => m.storeys.max))}, vani a edificio ${Math.min(...ms.map((m) => m.footprint.min))}-${Math.max(...ms.map((m) => m.footprint.max))}, accostati ${avg((m) => m.touching)}, verde ${avg((m) => m.green)}, densità ${avg((m) => m.density)}`;
};

/** The shares of the storeys in words (T689): «1 piano il 45 %, 2 piani il 45 %, 3 piani il 10 %». */
export const sharesText = (shares: Readonly<Record<number, number>>): string =>
  Object.keys(shares)
    .map(Number)
    .sort((a, b) => a - b)
    .map((k) => `${k} ${k === 1 ? 'piano' : 'piani'} il ${Math.round(shares[k] * 100)} %`)
    .join(', ');

/** The premises in a line (what the Architect reads); the shares of the storeys with what the kernel does of them (T689). */
export const premisesText = (p: MassingPremises): string => {
  const shares = normalShares(p.storeyShares);
  const out = PREMISE_KEYS.flatMap((k) => (p[k] ? [`${PREMISE_WORDS[k]} ${boundText(p[k]!)}`] : []));
  if (shares) out.push(`gli edifici per piani: ${sharesText(shares)} (ogni edificio tira i suoi piani e il kernel abbassa i più alti: scrivili di quei piani o più alti)`);
  if (typeof p.attic === 'number' && p.attic > 0) out.push(`l'attico su ${Math.round(p.attic * 100)} % degli edifici di due piani o più (il kernel arretra dalla strada l'ultimo piano e ne fa il terrazzo della casa: lascia a quel piano tre vani di stanza accanto al pianerottolo)`);
  return out.join('; ') || 'nessuna';
};

/**
 * The storeys of a structure the Sculptor writes in a universe whose complexes say their storeys (T689, ADR-0365): drawn from the shares
 * from its id (never from the clock), among two storeys or more (a structure one enters has two, ADR-0162), and the most the universe
 * builds (the tallest share, within its bound on the storeys), never under two. Undefined in a universe without the shares.
 */
export function structureStoreys(p: Pick<MassingPremises, 'storeyShares' | 'storeys'> | undefined, id: string): { want: number; max: number } | undefined {
  const shares = normalShares(p?.storeyShares);
  if (!shares) return undefined;
  const keys = Object.keys(shares).map(Number);
  const max = Math.max(2, Math.min(Math.max(...keys), p?.storeys?.max ?? Infinity));
  const tall = Object.fromEntries(keys.filter((k) => k >= 2 && k <= max).map((k) => [k, shares[k]]));
  const total = Object.values(tall).reduce((x, y) => x + y, 0);
  if (!total) return { want: 2, max };
  return { want: drawnStoreys(tall, (hash32(hashStr(id), 6891) / 2 ** 32) * total), max };
}

// ---------------------------------------------------------------- the undergrounds (T614)

/** The seeds the program of an underground is proved on (T614): the complex is woven whole on each, so fewer than a massing's. */
export const UNDER_PROOF_SEEDS = [1, 2, 3] as const;

/** What the program of an underground dug at a seed of proof (T614). */
export interface UnderMeasure {
  seed: number;
  /** The cores of the ground storey that could go down, the cellars dug under them. */
  cores: number;
  cellars: number;
  sewer: boolean;
  metro: boolean;
}

/**
 * The networks of the world a proof offers a complex (T614): every backbone through it (a lot: one along x; a block: the four sides) and, under
 * a block, a line of the metro along x; the kernel keeps only those the module's set digs (`askWithin`).
 */
const proofAsk = (ground: string): UnderAsk => (ground === 'block' ? { sewer: [0, 1, 2, 3], metro: 0 } : { sewer: [0, 2] });

/** The premises of a module's undergrounds (T614): the author's, or what its set digs where the author said none. */
export function underPremisesOf(mod: Pick<ComplexModule, 'under' | 'underPremises'>): UnderPremises {
  if (mod.underPremises) return mod.underPremises;
  const n = underNetsOf(mod.under);
  const cellar = (mod.under?.bricks ?? []).some((b) => Object.values(b.roles ?? {}).some((l) => String(l).includes('C')));
  return { nets: [...(cellar ? (['cellar'] as const) : []), ...(n.sewer ? (['sewer'] as const) : []), ...(n.metro ? (['metro'] as const) : [])] };
}

/** The premises of the undergrounds in a line (what the Architect reads). */
export const underPremisesText = (p: UnderPremises): string =>
  [`le reti: ${p.nets.length ? p.nets.join(', ') : 'nessuna'} (nessun'altra)`, ...(p.cellars ? [`la quota dei nuclei del pian terreno che scendono a una cantina, in media, ${boundText(p.cellars)}`] : [])].join('; ');

/** The measures of an underground in a line (what the Council is told). */
export const underMeasureText = (ms: readonly UnderMeasure[]): string =>
  ms.length ? ms.map((m) => `seme ${m.seed}: cantine ${m.cellars} su ${m.cores} nuclei${m.sewer ? ', fogna' : ''}${m.metro ? ', metropolitana' : ''}`).join('; ') : 'nessuna misura';

/**
 * Whether the program of the underground of a massing may come into its module (T614, U4; rule 2), on the seeds of proof: the complex woven
 * whole with it (`buildComplex`, the world's networks offered by `proofAsk`), its underground there at every seed (it weaves, every bay a body
 * stands in is reached from the street and the world's cellar rule holds: a program that does not is taken away and says why), something dug
 * at a seed at least and no network out of the author's premises ever (they are the networks it may dig, not those it must), the share of the
 * cores with a cellar within its bound. `spec` is the massing (its program among `files`), `spec.under` the path the program will have; the
 * program is `xml`, not yet among them.
 */
export function proveUnder(mod: ComplexModule, files: Readonly<Record<string, string>>, spec: MassingSpec, xml: string, o: { seeds?: readonly number[]; deadline?: number } = {}): { errors: string[]; measures: UnderMeasure[] } {
  const errors: string[] = [];
  if (!mod.under) return { errors: ['il modulo non ha il set del sottosuolo (under)'], measures: [] };
  if (!spec.under || !MASSING_PROGRAM_RE.test(spec.under) || spec.under === spec.program) return { errors: ['under, il programma del sottosuolo, "massings/<nome>.xml", non quello della massa'], measures: [] };
  if (spec.body) return { errors: ['la stazione del vuoto non ha sottosuolo'], measures: [] };
  if (xml.length > UNDER_LIMITS.program) return { errors: [`il programma è lungo ${xml.length} caratteri, al più ${UNDER_LIMITS.program}`], measures: [] };
  const premises = underPremisesOf(mod);
  const trial: ComplexModule = { ...mod, massings: [...mod.massings.filter((m) => m.name !== spec.name), spec] };
  const trialFiles = { ...files, [mod.dir + spec.under]: xml };
  const measures: UnderMeasure[] = [];
  for (const seed of o.seeds ?? UNDER_PROOF_SEEDS) {
    let r: ReturnType<typeof buildComplex>;
    try {
      r = buildComplex(trial, trialFiles, spec.name, seed, { retries: 2, net: proofAsk(spec.ground), deadline: o.deadline ?? 40_000 });
    } catch (e) {
      errors.push(`seme ${seed}: il complesso non si tesse (${(e as Error).message.slice(0, 200)})`);
      continue;
    }
    if (r.info.underProblem) {
      errors.push(`seme ${seed}: ${r.info.underProblem.slice(0, 240)}`);
      continue;
    }
    const d = r.info.underDug;
    if (!d) {
      errors.push(`seme ${seed}: il programma del sottosuolo non gira`);
      continue;
    }
    measures.push({ seed: r.info.seed, ...d });
  }
  if (errors.length) return { errors: errors.slice(0, 6), measures };
  const any = (f: (m: UnderMeasure) => boolean) => measures.some(f);
  const allowed = new Set(premises.nets);
  if (!any((m) => m.cellars > 0 || m.sewer || m.metro)) errors.push(`non scava niente su nessuno dei ${measures.length} semi`);
  if (any((m) => m.cellars > 0) && !allowed.has('cellar')) errors.push('scava delle cantine, che questo universo non ha');
  if (any((m) => m.sewer) && !allowed.has('sewer')) errors.push('scava le fogne, che questo universo non ha');
  if (any((m) => m.metro) && !allowed.has('metro')) errors.push('scava la metropolitana, che questo universo non ha');
  const cores = measures.reduce((a, m) => a + m.cores, 0), cellars = measures.reduce((a, m) => a + m.cellars, 0);
  if (allowed.has('cellar') && cores > 0) {
    if (!cellars) errors.push(`nessuna cantina sotto i ${cores} nuclei che potevano scendere`);
    else if (premises.cellars && outOf(round(cellars / cores), premises.cellars)) errors.push(`la quota dei nuclei con la cantina è ${round(cellars / cores)}, ${boundText(premises.cellars)}`);
  }
  return { errors, measures };
}
