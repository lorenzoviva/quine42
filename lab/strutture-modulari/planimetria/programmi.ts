// The rooms of a unit as a program of the library (T696, docs/design/catena-delle-scale.md § 4): what the author asked after T680, tried
// with the kernel's own engine. A **kind of unit** is an entry of the library: a MarkovJunior program on a sheet the kernel prepares, the
// uses its letters stand for, the rooms it must have (its minimums) and the fewest bays it takes. The kernel:
//
//   1. prepares the **sheet** of the unit: a cell a bay, `U` its bays, `E` the bay behind its door, and around them what stands beyond every
//      side (`O` the open, where a window may be; `S` the street; `X` a blind wall: another unit, another building; `N` the common part
//      its door opens on); everything else is the empty cell;
//   2. runs the program at a seed of the unit (`runOn`, within a few thousand steps);
//   3. **reads** it: the rooms are the bays of one letter side by side, their use the letter's; a bay left undecided, a letter the kind
//      does not say, a room nobody reaches without crossing a bathroom, a minimum not met send the program back: the next seed, a few
//      times, then the kernel's own rule (pianta.ts, `dwellingRooms`);
//   4. gives the rooms their doors (one a room, a tree from the unit's door: pianta.ts, `linkRooms`).
//
// The program decides what goes where; the kernel guarantees what must hold whatever the program is. Nothing of the game is changed.

import { compileMjx } from '../../../src/mj/model';
import { runOn, type Grid3 } from '../../../src/mj/engine';
import { hash32 } from '../../../src/kernel/rng';
import { DX, DY } from '../../../src/mj/wfc';
import type { FloorAsk, PlanUse, UnitKind, ZoneAsk, ZoneRoom, ZoneSide } from './pianta';

/** A kind of unit of the library: the program of its rooms, what its letters are, what it must have. */
export interface UnitProgram {
  id: string;
  /** What the world calls it. */
  name: string;
  /** The kind of unit of a storey it lays out. */
  unit: UnitKind;
  xml: string;
  /** The use of the rooms of each letter the program leaves on a bay. */
  letters: Readonly<Record<string, PlanUse>>;
  /** The fewest rooms of a use it must have (the author's minimums: a dwelling a kitchen, a bathroom and a bedroom). */
  needs: Readonly<Partial<Record<PlanUse, number>>>;
  /** The fewest bays it takes. */
  least: number;
}

/** The letters of a sheet the kernel prepares: the first is the empty cell. */
const SHEET = 'AUEOSXN';

/** What is not of the unit, and what is (whatever it has become): the unions every program of a unit may use. */
const UNIONS = (mine: string) => `<union symbol="~" values="AOSXN"/><union symbol="?" values="${mine}"/>`;

/**
 * A flat: one bathroom on a dead end of the unit (the word that it is there runs through the unit, so the second try is made only where
 * the first found none), one bedroom (with a wall onto the open if it can), the kitchen beside the entrance and the entrance the living
 * room, or the entrance the kitchen where no bay is left beside it; a closet on a blind dead end; the rest bedrooms.
 */
const FLAT = `<sequence values="${SHEET}WVeKLDdC" symmetry="(xy)">
  ${UNIONS('UEVeWKLDdC')}
  <one steps="1" in="*~*/~U?/*~*" out="***/*W*/***"/>
  <all><rule in="WU" out="WV"/><rule in="WE" out="We"/><rule in="VU" out="VV"/><rule in="VE" out="Ve"/><rule in="eU" out="eV"/></all>
  <one steps="1" in="UU/U?" out="W*/**"/>
  <all><rule in="WU" out="WV"/><rule in="WE" out="We"/><rule in="VU" out="VV"/><rule in="VE" out="Ve"/><rule in="eU" out="eV"/></all>
  <all in="U" out="V"/>
  <all in="E" out="e"/>
  <one steps="1"><rule in="VO" out="D*"/><rule in="V" out="D"/></one>
  <one steps="1" in="eV" out="LK"/>
  <all in="e" out="K"/>
  <one steps="1" in="*X*/XV?/*X*" out="***/*C*/***"/>
  <all in="V" out="D"/>
  <all in="DD" out="Dd"/>
</sequence>`;

/** A room to let (the tavern of aurora, the hostel of neapolis): the room, and a bathroom where the unit has a dead end to spare. */
const GUESTROOM = `<sequence values="${SHEET}WR" symmetry="(xy)">
  ${UNIONS('UEWR')}
  <one steps="1" in="*~*/~U?/*~*" out="***/*W*/***"/>
  <all in="E" out="R"/>
  <all in="U" out="R"/>
</sequence>`;

/** A shop: the floor on the street, a back room on a blind dead end. */
const SHOP = `<sequence values="${SHEET}PM" symmetry="(xy)">
  ${UNIONS('UEPM')}
  <one steps="1" in="*X*/XU?/*X*" out="***/*M*/***"/>
  <all in="E" out="P"/>
  <all in="U" out="P"/>
</sequence>`;

/** A clothes shop: the fitting rooms on a dead end (any bay but the entrance where it has none), a storeroom on a blind one, the rest the floor with the tills. */
const CLOTHES = `<sequence values="${SHEET}PFMVe" symmetry="(xy)">
  ${UNIONS('UEVePFM')}
  <one steps="1" in="*~*/~U?/*~*" out="***/*F*/***"/>
  <all><rule in="FU" out="FV"/><rule in="FE" out="Fe"/><rule in="VU" out="VV"/><rule in="VE" out="Ve"/><rule in="eU" out="eV"/></all>
  <one steps="1" in="U" out="F"/>
  <all in="U" out="V"/>
  <all in="E" out="e"/>
  <one steps="1" in="*X*/XV?/*X*" out="***/*M*/***"/>
  <all in="e" out="P"/>
  <all in="V" out="P"/>
</sequence>`;

export const UNIT_PROGRAMS: readonly UnitProgram[] = [
  { id: 'flat', name: 'un appartamento', unit: 'dwelling', xml: FLAT, letters: { W: 'bathroom', K: 'kitchen', L: 'living', D: 'bedroom', d: 'bedroom', C: 'storeroom' }, needs: { kitchen: 1, bathroom: 1, bedroom: 1 }, least: 3 },
  { id: 'guestroom', name: 'una camera da affittare', unit: 'lodging', xml: GUESTROOM, letters: { R: 'hotel-room', W: 'bathroom' }, needs: { 'hotel-room': 1 }, least: 1 },
  { id: 'shop', name: 'una bottega', unit: 'shop', xml: SHOP, letters: { P: 'shop', M: 'storeroom' }, needs: { shop: 1 }, least: 1 },
  { id: 'clothes', name: 'un negozio di vestiti', unit: 'shop', xml: CLOTHES, letters: { P: 'shop', F: 'fitting', M: 'storeroom' }, needs: { shop: 1, fitting: 1 }, least: 2 },
];

const LETTER_OF: Record<Exclude<ZoneSide, 'in'>, string> = { open: 'O', street: 'S', blind: 'X', common: 'N' };

/** The sheet of a unit: its bays and what stands beyond them, a cell a bay, a ring of one around its box. */
export function unitSheet(ask: ZoneAsk): { grid: Grid3; x0: number; y0: number } {
  const xs = ask.bays.map((b) => b.x), ys = ask.bays.map((b) => b.y);
  const x0 = Math.min(...xs) - 1, y0 = Math.min(...ys) - 1;
  const X = Math.max(...xs) - x0 + 2, Y = Math.max(...ys) - y0 + 2;
  const alphabet = ['.', ...SHEET.slice(1)];
  const code = (ch: string) => alphabet.indexOf(ch);
  const cells = new Uint8Array(X * Y);
  for (const b of ask.bays) cells[b.x - x0 + (b.y - y0) * X] = code(b.i === ask.entrance ? 'E' : 'U');
  for (const b of ask.bays)
    for (let d = 0; d < 4; d++) {
      const s = ask.side(b.i, d);
      if (s === 'in') continue;
      const at = b.x + DX[d] - x0 + (b.y + DY[d] - y0) * X;
      // A cell beyond two bays keeps the first that is not blind: a window, the street, the common part.
      if (!cells[at] || cells[at] === code('X')) cells[at] = code(LETTER_OF[s]);
    }
  return { grid: { X, Y, Z: 1, cells, alphabet, log: [], epoch: 0 }, x0, y0 };
}

/** What a run of the programs did (the measure of the study). */
export interface ZoneStats {
  asked: number;
  /** Units a program laid out, by the seed that held (0 the first). */
  held: number[];
  /** Units no program of their kind could lay out, and why (the first reason of each). */
  failed: number;
  why: Record<string, number>;
  /** Units smaller than every program of their kind takes. */
  small: number;
  ms: number;
  byProgram: Record<string, number>;
}
export const newStats = (): ZoneStats => ({ asked: 0, held: [], failed: 0, why: {}, small: 0, ms: 0, byProgram: {} });

const compiled = new Map<string, ReturnType<typeof compileMjx>>();
const SEEDS = 4;

/** A unit laid out by a program at a seed: its rooms, or why not. */
export function runUnit(p: UnitProgram, ask: ZoneAsk, seed: number): ZoneRoom[] | string {
  const { grid, x0, y0 } = unitSheet(ask);
  const key = `${p.id}|${grid.X},${grid.Y}`;
  let c = compiled.get(key);
  if (!c) {
    c = compileMjx(p.xml, { size: [grid.X, grid.Y, 1], semantics: 'mj' });
    compiled.set(key, c);
  }
  const r = runOn(grid, c.program, seed, 4000, { side: 64, cells: 4096 }, { semantics: 'mj' });
  if (!r.finished) return 'il programma non finisce';
  // The rooms: the bays of one letter side by side.
  const at = (x: number, y: number) => grid.alphabet[grid.cells[x - x0 + (y - y0) * grid.X]!]!;
  const byBay = new Map(ask.bays.map((b) => [`${b.x},${b.y}`, b] as const));
  const seen = new Set<number>();
  const rooms: ZoneRoom[] = [];
  for (const b of ask.bays) {
    if (seen.has(b.i)) continue;
    const L = at(b.x, b.y);
    const use = p.letters[L];
    if (!use) return `una casella resta "${L}"`;
    const part = [b];
    seen.add(b.i);
    for (let k = 0; k < part.length; k++)
      for (let d = 0; d < 4; d++) {
        const n = byBay.get(`${part[k]!.x + DX[d]},${part[k]!.y + DY[d]}`);
        if (n && !seen.has(n.i) && at(n.x, n.y) === L) (seen.add(n.i), part.push(n));
      }
    rooms.push({ use, bays: part.map((q) => q.i) });
  }
  // The minimums of the kind.
  for (const [use, n] of Object.entries(p.needs)) if (rooms.filter((room) => room.use === use).length < (n ?? 0)) return `manca ${use}`;
  // Every room is reached from the entrance's without crossing a bathroom, a storeroom or the fitting rooms.
  const roomOf = new Map<number, number>();
  rooms.forEach((room, k) => room.bays.forEach((i) => roomOf.set(i, k)));
  const first = roomOf.get(ask.entrance)!;
  const dead = (k: number) => ['bathroom', 'storeroom', 'fitting'].includes(rooms[k]!.use);
  if (dead(first)) return `si entra da ${rooms[first]!.use}`;
  const reached = new Set([first]);
  const queue = [first];
  for (let q = 0; q < queue.length; q++) {
    if (dead(queue[q]!)) continue;
    for (const i of rooms[queue[q]!]!.bays) {
      const b = ask.bays.find((x) => x.i === i)!;
      for (let d = 0; d < 4; d++) {
        const n = byBay.get(`${b.x + DX[d]},${b.y + DY[d]}`);
        const k = n ? roomOf.get(n.i)! : -1;
        if (k >= 0 && !reached.has(k)) (reached.add(k), queue.push(k));
      }
    }
  }
  if (reached.size < rooms.length) return 'una stanza si raggiunge solo attraverso un bagno o un ripostiglio';
  return rooms;
}

/**
 * The hook of pianta.ts: the kinds of unit a storey may take (`pick`: by the kind of the unit, what its building is for, its size), the
 * first that lays the unit out at one of a few seeds; undefined where none does (the kernel's rule keeps the unit).
 */
export function zoneWith(pick: (ask: ZoneAsk) => UnitProgram[], stats: ZoneStats): (ask: ZoneAsk) => ZoneRoom[] | undefined {
  return (ask) => {
    const t0 = performance.now();
    stats.asked++;
    const pool = pick(ask);
    const fits = pool.filter((p) => ask.bays.length >= p.least);
    try {
      if (!fits.length) {
        if (pool.length) stats.small++;
        return undefined;
      }
      let why = '';
      for (const p of fits)
        for (let n = 0; n < SEEDS; n++) {
          const got = runUnit(p, ask, hash32(ask.seed, 9001, n));
          if (typeof got !== 'string') {
            stats.held[n] = (stats.held[n] ?? 0) + 1;
            stats.byProgram[p.id] = (stats.byProgram[p.id] ?? 0) + 1;
            return got;
          }
          why ||= `${p.id}: ${got}`;
        }
      stats.failed++;
      stats.why[why] = (stats.why[why] ?? 0) + 1;
      return undefined;
    } finally {
      stats.ms += performance.now() - t0;
    }
  };
}

/** The pool of the trial: a flat for a dwelling, a room to let for a lodging, for a shop a clothes shop one time in three where it fits. */
export function trialPool(ask: ZoneAsk): UnitProgram[] {
  const of = (id: string) => UNIT_PROGRAMS.find((p) => p.id === id)!;
  if (ask.kind === 'dwelling') return [of('flat')];
  if (ask.kind === 'lodging') return [of('guestroom')];
  if (ask.kind === 'shop') return hash32(ask.seed, 31) % 3 === 0 ? [of('clothes'), of('shop')] : [of('shop')];
  return [];
}

// ------------------------------------------------------------------------------------------------- the storey: its units, by a program

/**
 * A storey of flats cut in `n` dwellings: each starts on a bay where its door may stand (`e`, the kernel's: before the front of the
 * landing, on its flanks, on the common hall) and they grow a ring of bays a turn, all together, until the part is taken.
 */
const flatsXml = (n: number) => `<sequence values="AUe${'abc'.slice(0, n)}" symmetry="(xy)">
  ${[...'abc'.slice(0, n)].map((u) => `<one steps="1" in="e" out="${u}"/>`).join('\n  ')}
  <all in="e" out="U"/>
  <all>${[...'abc'.slice(0, n)].map((u) => `<rule in="${u}U" out="${u}${u}"/>`).join('')}</all>
</sequence>`;

export interface FloorStats {
  asked: number;
  /** Parts a program cut, by the number of units and by the seed that held. */
  units: Record<string, number>;
  held: number[];
  /** Parts left to the kernel's rule. */
  failed: number;
  ms: number;
}
export const newFloorStats = (): FloorStats => ({ asked: 0, units: {}, held: [], failed: 0, ms: 0 });

/** The hook of pianta.ts for a storey of flats: the program of the most units the part may hold first, then of one less, each at a few seeds. */
export function floorWith(stats: FloorStats): (ask: FloorAsk) => number[][] | undefined {
  return (ask) => {
    const t0 = performance.now();
    stats.asked++;
    try {
      const xs = ask.bays.map((b) => b.x), ys = ask.bays.map((b) => b.y);
      const x0 = Math.min(...xs) - 1, y0 = Math.min(...ys) - 1;
      const X = Math.max(...xs) - x0 + 2, Y = Math.max(...ys) - y0 + 2;
      for (let n = Math.min(3, ask.most); n >= 1; n--)
        for (let k = 0; k < SEEDS; k++) {
          const alphabet = ['.', 'U', 'e'];
          const cells = new Uint8Array(X * Y);
          for (const b of ask.bays) cells[b.x - x0 + (b.y - y0) * X] = ask.entries.includes(b.i) ? 2 : 1;
          const grid: Grid3 = { X, Y, Z: 1, cells, alphabet, log: [], epoch: 0 };
          const key = `flats${n}|${X},${Y}`;
          let c = compiled.get(key);
          if (!c) compiled.set(key, (c = compileMjx(flatsXml(n), { size: [X, Y, 1], semantics: 'mj' })));
          const r = runOn(grid, c.program, hash32(ask.seed, 9101, n, k), 4000, { side: 64, cells: 4096 }, { semantics: 'mj' });
          if (!r.finished) continue;
          const groups = new Map<string, number[]>();
          let left = false;
          for (const b of ask.bays) {
            const L = grid.alphabet[grid.cells[b.x - x0 + (b.y - y0) * X]!]!;
            if (!'abc'.includes(L)) left = true;
            else groups.set(L, [...(groups.get(L) ?? []), b.i]);
          }
          const parts = [...groups.values()];
          if (left || !parts.length || parts.some((g) => g.length < ask.least || !g.some((i) => ask.entries.includes(i)))) continue;
          stats.units[parts.length] = (stats.units[parts.length] ?? 0) + 1;
          stats.held[k] = (stats.held[k] ?? 0) + 1;
          return parts;
        }
      stats.failed++;
      return undefined;
    } finally {
      stats.ms += performance.now() - t0;
    }
  };
}
