// The places of a thing (T832, ADR-0451): where a body sits on it, lies on it, rides it or holds its controls. A bench was a thing to stand beside
// and a carriage a floor to stand on: who asked to sit stood on the roof. Now a model says its places with the letters of its palette, as a ship
// says its helm (`area="seat"`, `"bed"`, `"saddle"`, `"driver"`, `SEAT_AREAS`), and where it says none the kernel reads them from the shape: a flat
// piece as high as a chair, a bench or a bed, free above, with the floor lower before it and mostly something to lean on behind. No furniture
// sculpted before is sculpted again.
//
// - what a thing is for its own world says (`FurnitureSpec.seat` of `world.settings`, by the words that name a kind): one sits on a chair, lies on a
//   bed, does neither on a table; a thing no kind names has a place only where its shape leaves no doubt (a back and a free front: a throne);
// - a vehicle is read by its shape too: the benches on its deck; and, where nobody can stand on it, the place of who drives it, never its roof;
// - a place is of one body: who is there is said by what they are carried by (`carrier.ts`, `seat`), at that point of the thing.
//
// Pure functions on a grid, in the voxels of the model: the kernel turns them into places of the world (`Kernel.seatsAt`), the server and every
// client the same. The figure that sits is the skeleton's (src/mj/posture.ts).

import type { PaletteEntry } from '../mj/engine';
import { hexColor } from '../mj/palette';
import { surfaces, type Levels, type VoxelGrid } from '../mj/mesh';
import type { Posture } from '../mj/posture';

/** The posture one takes on a place: every one but standing. */
export type SeatPosture = Exclude<Posture, 'stand'>;
/** Those of who has the controls of what they are on. */
export const DRIVEN: ReadonlySet<Posture> = new Set(['straddle', 'drive']);

/** The areas of a model that are places, and the posture of who is there: the letter of the cushion, of the mattress, of the saddle, of the driver's seat. */
export const SEAT_AREAS = { seat: 'sit', bed: 'lie', saddle: 'straddle', driver: 'drive' } as const satisfies Record<string, SeatPosture>;
export type SeatArea = keyof typeof SEAT_AREAS;

/** Whether the text of a program marks a place with one of its letters: asked before its form is made. */
const MARKED = new RegExp(String.raw`\barea\s*=\s*["'](?:${Object.keys(SEAT_AREAS).join('|')})["']`);
export const marksSeats = (xml: string | undefined): boolean => !!xml && MARKED.test(xml);

/** What one does on a kind of furniture, as its world says it (`FurnitureSpec.seat`). */
export const SEAT_USES = ['sit', 'lie'] as const;
export type SeatUse = (typeof SEAT_USES)[number];

/** A place of a model, in its voxels: the middle of where the body rests, over the ground of the model. */
export interface ModelSeat {
  posture: SeatPosture;
  /** From the corner of the grid, and from the model's ground up. */
  x: number;
  y: number;
  z: number;
  /** Which way one faces, turned as a model is (0: its front, large y); lying, where the feet point. */
  yaw: number;
  /** How long the bed is. */
  long?: number;
  /** Nothing to lean on: one may face the other way as well (a stool, a bench without a back). */
  open?: true;
}

/** A place in the frame of its thing, in tiles: from its middle, +y where it faces, over its ground. */
export interface BodySeat {
  posture: SeatPosture;
  lx: number;
  ly: number;
  up: number;
  yaw: number;
  long?: number;
  open?: true;
}

/** A place of a model in the frame of the thing that wears it. */
export const bodySeatOf = (s: ModelSeat, g: Pick<VoxelGrid, 'X' | 'Y'>, vpt: number): BodySeat => ({
  posture: s.posture,
  lx: (s.x - g.X / 2) / vpt,
  ly: (s.y - g.Y / 2) / vpt,
  up: s.z / vpt,
  yaw: s.yaw,
  ...(s.long !== undefined ? { long: s.long / vpt } : {}),
  ...(s.open ? { open: true as const } : {}),
});

/** What the kernel knows of a thing beside its shape. */
export interface SeatAsk {
  /** What one does on its kind, what it is for first; empty for a kind one does neither on; undefined where no kind names it. */
  uses?: readonly SeatUse[];
  /** It is a vehicle (its benches are on a deck). */
  vehicle?: boolean;
  /** It is a vehicle somebody walks behind and pushes (T833, a handcart): who has its controls stands between its handles. */
  afoot?: boolean;
  /** Only what the model says with its letters, never what its shape would (T833: the checks of the Sculptor). */
  declared?: boolean;
}

/** The measures, in tiles. */
export const SEAT_LIMITS = {
  /** How high a seat is over the floor before it: a low bench of a carriage, a stool of a counter; of a thing no kind names. */
  sit: [0.12, 0.85],
  strict: [0.25, 0.65],
  /** How high a bed is, over the ground of its model: the upper one of two is a bed too. */
  lie: [0.1, 1],
  /** The room over who sits, and over who lies. */
  head: 0.8,
  under: 0.18,
  /** The least of a seat, across and deep; of a bed, along and across. */
  wide: 0.24,
  deep: 0.14,
  long: 0.7,
  /** The same of what is made to lie on: many a bed is short, and who lies in it draws up their legs. */
  cot: 0.55,
  across: 0.22,
  /** How much of a bench one body takes. */
  each: 0.65,
  /** How much longer than wide a bed for one is, and how wide the one of two bodies is. */
  stretch: 1.25,
  double: 0.9,
  /** How far from the back of a seat the middle of the body is. */
  lean: 0.22,
  /** How high what one leans on rises over the seat, at the least; and of a thing nobody names as a seat, which only a real back tells from a ledge. */
  back: 0.1,
  tall: 0.22,
  /** The most places of a thing. */
  most: 24,
} as const;

/** How far around the edge of a seat one looks for its back and for the floor before it (tiles); how near two heights are the same seat (voxels). */
const BESIDE = 0.15;
const SAME = 1;
/** A plank from side to side of a deck one sits on with nothing behind (a boat's thwart): narrower it is a crate, deeper a table or a hatch. */
const THWART = { wide: 0.8, deep: 0.6 } as const;
/** How high over its deck the bench of a vehicle is at the most. */
const BENCH = 0.6;
/** A seat nobody names as one is most of the thing it is of: not a ledge of a loom. */
const MOSTLY = 0.45;
/** Astride of what is no wider than this at its top; in what is wider one sits, as deep as the shoulders are at its roof. */
const ASTRIDE = 0.5;
const SHOULDERS = 0.55;
const SADDLE_SPAN = 0.15;
/** How high the box of a carriage is at the least: what is lower is the bonnet of a car. */
const BOX = 0.65;

const DIRS = [[0, 1], [1, 0], [0, -1], [-1, 0]] as const;
const yawOf = ([dx, dy]: readonly [number, number]): number => Math.atan2(dx, dy);

/** A flat piece of a shape: its columns, the box around them, how high it is. */
interface Flat {
  cells: number[];
  x0: number;
  y0: number;
  x1: number;
  y1: number;
  h: number;
}

/** What is beside a flat piece on one of its sides. */
interface Side {
  /** How high what stands there rises over it (tiles, less the farther it is). */
  rise: number;
  /** The share of the side with nothing over the piece. */
  open: number;
  /** How much lower the floor is there (tiles), where there is nothing over it. */
  drop: number;
  /** The share of the side where that floor is the thing's own (a deck), not the ground it stands on. */
  own: number;
}

/** A model as the places read it. */
class Shape {
  readonly X: number;
  readonly Y: number;
  readonly v: number;
  readonly base: number;
  private readonly lv: Levels;
  constructor(
    private readonly g: VoxelGrid,
    private readonly palette: Record<string, PaletteEntry>,
    vpt: number,
    base: number,
  ) {
    this.X = g.X;
    this.Y = g.Y;
    this.v = vpt;
    this.base = base;
    this.lv = surfaces(g, palette, 1, 2);
  }

  /** The floors of a column, from the lowest: each with the room over it. */
  floors(i: number): Array<{ z: number; room: number }> {
    const { start, z, base } = this.lv, out: Array<{ z: number; room: number }> = [];
    for (let l = start[i]; l < start[i + 1]; l++) if (z[l] >= this.base) out.push({ z: z[l], room: l + 1 < start[i + 1] ? base[l + 1] - z[l] : Infinity });
    return out;
  }

  /** How many voxels what stands in a column rises over a height, counting what begins at a hand's breadth over it (the slats of a back). */
  rise(i: number, h: number): number {
    const { start, z, base } = this.lv;
    let top = 0;
    for (let l = start[i]; l < start[i + 1]; l++) if (z[l] > h + SAME && z[l] > base[l] && base[l] < h + 0.35 * this.v) top = Math.max(top, z[l] - h);
    return Math.min(top, 0.6 * this.v);
  }

  /** Whether something of a column is between two heights over the ground of the model. */
  between(i: number, lo: number, hi: number): boolean {
    const { start, z, base } = this.lv;
    for (let l = start[i]; l < start[i + 1]; l++) if (z[l] > base[l] && base[l] - this.base < hi && z[l] - this.base > lo) return true;
    return false;
  }

  /** The top of a column: its highest voxel, the ground of the model where there is none. */
  top(i: number): number {
    const { start, z } = this.lv;
    return start[i + 1] > start[i] ? Math.max(this.base, z[start[i + 1] - 1]) : this.base;
  }

  /** How many columns have something of the thing. */
  footprint(): number {
    let n = 0;
    for (let i = 0; i < this.X * this.Y; i++) if (this.top(i) > this.base) n++;
    return n;
  }

  /** The floor of a column at a height or under it. */
  floorUnder(i: number, h: number): number {
    const { start, z } = this.lv;
    let f = this.base;
    for (let l = start[i]; l < start[i + 1]; l++) if (z[l] <= h + SAME) f = Math.max(f, z[l]);
    return f;
  }

  /** The flat pieces at a height with `room` over them, the gaps of their slats closed, the widest first. */
  flats(h: number, room: number, only?: Uint8Array): Flat[] {
    const { X, Y } = this;
    const on = new Uint8Array(X * Y), clear = new Uint8Array(X * Y);
    for (let i = 0; i < X * Y; i++) {
      for (const f of this.floors(i)) if (Math.abs(f.z - h) <= SAME && f.room >= room && (!only || only[i])) on[i] = 1;
      clear[i] = this.rise(i, h) ? 0 : 1;
    }
    const all = Uint8Array.from(on);
    for (let y = 0; y < Y; y++)
      for (let x = 0; x < X; x++) {
        const i = x + y * X;
        if (on[i] || !clear[i]) continue;
        for (const [dx, dy] of [[1, 0], [0, 1]] as const) {
          let a = false, b = false;
          for (let d = 1; d <= 2; d++) {
            a ||= x - dx * d >= 0 && y - dy * d >= 0 && !!on[x - dx * d + (y - dy * d) * X];
            b ||= x + dx * d < X && y + dy * d < Y && !!on[x + dx * d + (y + dy * d) * X];
          }
          if (a && b) all[i] = 1;
        }
      }
    // What is thinner than a seat is no part of one (the inside of a hull at the height of its thwarts): only what a square as deep as a seat covers.
    const m = only ? 1 : Math.max(2, Math.ceil(SEAT_LIMITS.deep * this.v)), kept = new Uint8Array(X * Y);
    for (let y = 0; y + m <= Y; y++)
      for (let x = 0; x + m <= X; x++) {
        let whole = true;
        for (let j = 0; j < m && whole; j++) for (let i = 0; i < m; i++) if (!all[x + i + (y + j) * X]) whole = false;
        if (whole) for (let j = 0; j < m; j++) for (let i = 0; i < m; i++) kept[x + i + (y + j) * X] = 1;
      }
    const seen = new Uint8Array(X * Y), out: Flat[] = [];
    for (let i = 0; i < X * Y; i++) {
      if (!kept[i] || seen[i]) continue;
      const f: Flat = { cells: [], x0: X, y0: Y, x1: -1, y1: -1, h };
      const stack = [i];
      seen[i] = 1;
      while (stack.length) {
        const c = stack.pop()!, x = c % X, y = (c - x) / X;
        f.cells.push(c);
        (f.x0 = Math.min(f.x0, x)), (f.x1 = Math.max(f.x1, x)), (f.y0 = Math.min(f.y0, y)), (f.y1 = Math.max(f.y1, y));
        for (const [dx, dy] of DIRS) {
          const nx = x + dx, ny = y + dy, n = nx + ny * X;
          if (nx < 0 || ny < 0 || nx >= X || ny >= Y || !kept[n] || seen[n]) continue;
          seen[n] = 1;
          stack.push(n);
        }
      }
      f.h = this.usual(f.cells, h);
      out.push(f);
    }
    return out.sort((a, b) => b.cells.length - a.cells.length);
  }

  /** The height most of some columns have their floor at, about `h`: a cushion between two arms is as high as the cushion. */
  private usual(cells: readonly number[], h: number): number {
    const n = new Map<number, number>();
    for (const i of cells) for (const f of this.floors(i)) if (Math.abs(f.z - h) <= SAME) n.set(f.z, (n.get(f.z) ?? 0) + 1);
    return [...n].sort((a, b) => b[1] - a[1] || a[0] - b[0])[0]?.[0] ?? h;
  }

  /** What is beside a flat piece toward a side. */
  side(f: Flat, [dx, dy]: readonly [number, number]): Side {
    const { X, Y } = this, reach = Math.max(2, Math.round(BESIDE * this.v));
    // The outermost column of the piece on every line across the side.
    const edge = new Map<number, number>();
    for (const c of f.cells) {
      const x = c % X, y = (c - x) / X, line = dx ? y : x, out = dx ? x * dx : y * dy;
      if (out > (edge.get(line) ?? -Infinity)) edge.set(line, out);
    }
    let rise = 0, open = 0, drop = 0, own = 0;
    for (const [line, out] of edge) {
      let up = 0, low = 0, floor = this.base;
      for (let d = 1; d <= reach; d++) {
        const x = dx ? (out + d) * dx : line, y = dy ? (out + d) * dy : line;
        if (x < 0 || y < 0 || x >= X || y >= Y) {
          // Out of its grid is the ground it stands on.
          low = Math.max(low, f.h - this.base);
          continue;
        }
        const r = this.rise(x + y * X, f.h);
        up = Math.max(up, r / (1 + 0.5 * (d - 1)));
        if (!r) (floor = this.floorUnder(x + y * X, f.h)), (low = Math.max(low, f.h - floor));
      }
      rise += up;
      if (up <= SAME) (open += 1), (drop += low), (own += floor > this.base ? 1 : 0);
    }
    const n = Math.max(1, edge.size);
    return { rise: rise / n / this.v, open: open / n, drop: open ? drop / open / this.v : 0, own: own / n };
  }

  /** The columns with a letter of these on top of something free, and the heights they have it at. */
  marked(letters: ReadonlySet<number>): Map<number, Uint8Array> {
    const { g } = this, XY = this.X * this.Y, out = new Map<number, Uint8Array>();
    for (let i = 0; i < XY; i++)
      for (const f of this.floors(i)) {
        if (f.z < 1 || !letters.has(g.cells[i + (f.z - 1) * XY])) continue;
        let m = out.get(f.z);
        if (!m) out.set(f.z, (m = new Uint8Array(XY)));
        m[i] = 1;
      }
    return out;
  }

  /** The columns with a letter of an area, at any height; undefined where the model has none. */
  over(area: string): Uint8Array | undefined {
    const { g } = this, XY = this.X * this.Y;
    const letters = g.alphabet.map((ch) => this.palette[ch]?.area === area);
    if (!letters.includes(true)) return undefined;
    const out = new Uint8Array(XY);
    for (let i = 0; i < g.cells.length; i++) if (letters[g.cells[i]]) out[i % XY] = 1;
    return out;
  }

  /** How light the top of a column is at a height (0 black, 1 white): a pillow is lighter than a blanket. */
  light(i: number, h: number): number {
    const z = this.floorUnder(i, h + 2 * SAME), XY = this.X * this.Y;
    const hex = z > 0 ? hexColor(this.palette[this.g.alphabet[this.g.cells[i + (z - 1) * XY]]]?.color) : undefined;
    const c = /^#?([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(hex ?? '');
    return c ? (parseInt(c[1], 16) + parseInt(c[2], 16) + parseInt(c[3], 16)) / 765 : 0;
  }
}

/** The places along a flat piece one sits on, facing `front`: as many as the bodies it holds side by side. */
function along(s: Shape, f: Flat, front: readonly [number, number], leans: boolean, posture: SeatPosture): ModelSeat[] {
  const [dx, dy] = front, v = s.v;
  const [a0, a1] = dx ? [f.y0, f.y1 + 1] : [f.x0, f.x1 + 1];
  const [b0, b1] = dx ? [f.x0, f.x1 + 1] : [f.y0, f.y1 + 1];
  const wide = a1 - a0, deep = b1 - b0;
  const n = posture === 'sit' ? Math.max(1, Math.floor((wide / v + 0.15) / SEAT_LIMITS.each)) : 1;
  const c = leans ? Math.min(SEAT_LIMITS.lean * v, Math.max(deep / 2, deep - 0.5)) : deep / 2;
  const b = (dx || dy) > 0 ? b0 + c : b1 - c;
  return Array.from({ length: n }, (_, k) => {
    const a = a0 + ((k + 0.5) * wide) / n;
    return { posture, x: dx ? b : a, y: dx ? a : b, z: f.h - s.base, yaw: yawOf(front), ...(leans ? {} : { open: true as const }) };
  });
}

/**
 * Which way one sits on a flat piece: with something behind, or, where it may be without (`back` false), toward its longest free side. On a `deck`
 * the feet are on the floor of the thing itself, before it and, for a plank from side to side with nothing to lean on, behind it too.
 */
function facing(s: Shape, f: Flat, o: { back: boolean; drop: number; deck?: boolean; rise?: number }): { front: readonly [number, number]; leans: boolean } | undefined {
  const sides = DIRS.map((d) => s.side(f, d));
  const lower = (k: number) => sides[k].open >= 0.6 && sides[k].drop >= o.drop && (!o.deck || (sides[k].own >= 0.6 && sides[k].drop <= BENCH));
  const across = (k: number) => (DIRS[k][0] ? f.y1 - f.y0 + 1 : f.x1 - f.x0 + 1);
  const most = Math.max(across(0), across(1));
  let best: number | undefined, score = 0;
  for (let k = 0; k < 4; k++) {
    if (sides[k].rise < (o.rise ?? SEAT_LIMITS.back) || !lower((k + 2) % 4)) continue;
    const v = sides[k].rise * Math.sqrt(across(k) / most);
    if (v > score + 1e-9) (best = k), (score = v);
  }
  if (best !== undefined) return { front: DIRS[(best + 2) % 4], leans: true };
  if (o.deck) return across(0) >= across(1) && lower(0) && lower(2) && f.y1 - f.y0 + 1 <= THWART.deep * s.v && f.x1 - f.x0 + 1 >= THWART.wide * s.v ? { front: DIRS[0], leans: false } : undefined;
  if (o.back) return undefined;
  for (let k = 0; k < 4; k++) if (lower(k) && (best === undefined || across(k) > across(best))) best = k;
  return best === undefined ? undefined : { front: DIRS[best], leans: false };
}

/** The heights of a shape with a floor worth looking at, the widest first. */
function heights(s: Shape, lo: number, hi: number, room: number, least: number): number[] {
  const n = new Map<number, number>();
  for (let i = 0; i < s.X * s.Y; i++) for (const f of s.floors(i)) if (f.z - s.base >= lo && f.z - s.base <= hi && f.room >= room) n.set(f.z, (n.get(f.z) ?? 0) + 1);
  const at = (z: number) => n.get(z) ?? 0;
  const about = (z: number) => at(z - 1) + at(z) + at(z + 1);
  // Between two heights a voxel apart from it each (a cushion on a plank) is one too, though nothing is just there.
  const all = [...new Set([...n.keys()].flatMap((z) => [z - 1, z, z + 1]))].filter((z) => about(z) >= least);
  return all.sort((a, b) => at(b) + about(b) - at(a) - about(a) || a - b);
}

/** Whether two flat pieces share a column. */
const overlaps = (a: Flat, b: Flat): boolean => a.x0 <= b.x1 && b.x0 <= a.x1 && a.y0 <= b.y1 && b.y0 <= a.y1;
const filled = (f: Flat): number => f.cells.length / ((f.x1 - f.x0 + 1) * (f.y1 - f.y0 + 1));

/**
 * Where one sits on a thing, by its shape: `strict`, with a back and a free front only (nobody said it is a seat); the benches on a `deck`; the
 * `box` of who drives, with a back and looking ahead, its feet over whatever is before it. `low`, of what one lies on too: the side of a bed is a seat, not the
 * upper one of a bunk.
 */
function sitting(s: Shape, how: 'kind' | 'strict' | 'deck' | 'box', low = false): ModelSeat[] {
  const { v } = s, L = SEAT_LIMITS, strict = how === 'strict', ride = how === 'deck' || how === 'box';
  const [lo, hi] = ride ? [0, Infinity] : strict ? L.strict : low ? [L.sit[0], L.strict[1]] : L.sit;
  const wide = (strict ? 1.4 : 1) * L.wide * v, deep = (strict ? 1.6 : 1) * L.deep * v;
  const whole = strict ? s.footprint() : 0, helm = ride ? s.over('helm') : undefined;
  const out: ModelSeat[] = [], taken: Flat[] = [];
  for (const h of heights(s, lo * v, hi * v, L.head * v, wide * deep * 0.6)) {
    for (const f of s.flats(h, L.head * v)) {
      const w = f.x1 - f.x0 + 1, d = f.y1 - f.y0 + 1;
      if (Math.max(w, d) < wide || Math.min(w, d) < deep || filled(f) < (ride ? 0.8 : 0.55) || taken.some((t) => overlaps(t, f))) continue;
      if (strict && f.cells.length < MOSTLY * whole) continue;
      // A flat piece is looked for a voxel up and down from a height: where it is counts.
      if (!ride && (f.h - s.base < lo * v - 0.5 || f.h - s.base > hi * v + 0.5)) continue;
      // The wheel, the levers: what one holds is no seat.
      if (ride && f.cells.filter((c) => helm?.[c]).length > 0.2 * f.cells.length) continue;
      const way = facing(s, f, { back: how !== 'kind', drop: L.sit[0] - 0.01, deck: how === 'deck', ...(strict ? { rise: L.tall } : {}) });
      if (!way || (how === 'box' && way.front !== DIRS[0])) continue;
      const across = way.front[0] ? d : w, into = way.front[0] ? w : d;
      if (across < wide || into < deep) continue;
      taken.push(f);
      out.push(...along(s, f, way.front, way.leans, 'sit'));
    }
    // A chair is one seat: its widest; a vehicle has as many benches as it has.
    if (out.length && !ride) break;
    if (out.length >= L.most) break;
  }
  return out.slice(0, L.most);
}

/** The top of a thing over its middle, in voxels of its grid. */
function middleTop(s: Shape): number {
  const span = Math.max(1, Math.round(SADDLE_SPAN * s.v)), mx = Math.floor(s.X / 2), my = Math.floor(s.Y / 2);
  let top = s.base;
  for (let y = my - span; y <= my + span; y++) for (let x = mx - span; x <= mx + span; x++) if (x >= 0 && y >= 0 && x < s.X && y < s.Y) top = Math.max(top, s.top(x + y * s.X));
  return top;
}

/**
 * Where who drives a vehicle nobody can stand on is: on its box, looking ahead (a carriage); astride of its top where that is narrow (a scooter, a
 * bicycle, a canoe); else in it, the shoulders at its roof and never the feet on it.
 */
function controls(s: Shape): ModelSeat {
  const { v, X, Y } = s;
  const box = sitting(s, 'box').filter((b) => b.z >= BOX * v).sort((a, b) => b.y - a.y)[0];
  if (box) return { ...box, posture: 'drive' };
  const span = Math.max(1, Math.round(SADDLE_SPAN * v)), mx = Math.floor(X / 2), my = Math.floor(Y / 2);
  const top = middleTop(s);
  // How wide it is there, at the height of its top, where it is narrowest and the narrower way: many a bicycle was sculpted across its own.
  const high = (x: number, y: number) => x >= 0 && y >= 0 && x < X && y < Y && s.top(x + y * X) >= top - 0.15 * v;
  let across = Infinity, along = Infinity;
  for (let d = -span; d <= span; d++) {
    let a = 0, b = 0;
    for (let x = 0; x < X; x++) if (high(x, my + d)) a++;
    for (let y = 0; y < Y; y++) if (high(mx + d, y)) b++;
    if (a) across = Math.min(across, a);
    if (b) along = Math.min(along, b);
  }
  const h = top - s.base;
  if (Math.min(across, along) <= ASTRIDE * v) return { posture: 'straddle', x: X / 2, y: Y / 2, z: h, yaw: 0 };
  return { posture: 'drive', x: X / 2, y: Y / 2, z: Math.max(Math.min(h, 0.1 * v), h - SHOULDERS * v), yaw: 0 };
}

/** How far a body goes from its middle, how low what it walks over is and how high it stands (tiles), for who walks behind a vehicle. */
const WALKER = { side: 0.22, step: 0.2, high: 0.9, reach: 1.2 } as const;

/**
 * Where who pushes a vehicle stands (T833): on the ground between its handles (the letters `area="helm"`), or behind them where they are a bar from side to side,
 * looking at the bow. Undefined for a model that marks none.
 */
function pushing(s: Shape): ModelSeat | undefined {
  const at = helmOf(s);
  if (!at) return undefined;
  const { x, y } = at;
  const { v } = s, r = WALKER.side * v;
  const free = (cy: number): boolean => {
    for (let vy = Math.max(0, Math.floor(cy - r)); vy < Math.min(s.Y, Math.ceil(cy + r)); vy++)
      for (let vx = Math.max(0, Math.floor(x - r)); vx < Math.min(s.X, Math.ceil(x + r)); vx++) if (s.between(vx + vy * s.X, WALKER.step * v, WALKER.high * v)) return false;
    return true;
  };
  for (let d = 0; d <= WALKER.reach * v; d++) if (free(y - d)) return { posture: 'drive', x, y: y - d, z: 0, yaw: 0 };
  return { posture: 'drive', x, y: y - WALKER.reach * v, z: 0, yaw: 0 };
}

/** The middle of what one holds of a vehicle (the letters `area="helm"`), seen from above; undefined where its model says none. */
function helmOf(s: Shape): { x: number; y: number } | undefined {
  const at = s.over('helm');
  let x = 0, y = 0, n = 0;
  for (let i = 0; at && i < at.length; i++) if (at[i]) (x += (i % s.X) + 0.5), (y += Math.floor(i / s.X) + 0.5), n++;
  return n ? { x: x / n, y: y / n } : undefined;
}

/**
 * The places the letters of a vehicle say (T833), with who drives it at its controls: the nearest to them first, and one driver's seat alone, for a Sculptor gives the letter of the
 * cushion to the back of the bench too, whose top is as flat. A second saddle is of who goes with them.
 */
function atControls(s: Shape, places: ModelSeat[]): ModelSeat[] {
  const h = helmOf(s), far = (p: ModelSeat) => (h ? Math.hypot(p.x - h.x, p.y - h.y) : 0);
  const drives = places.filter((p) => DRIVEN.has(p.posture)).sort((a, b) => far(a) - far(b));
  return [...places.filter((p) => !DRIVEN.has(p.posture)), ...drives.filter((p, i) => i === 0 || p.posture !== 'drive')];
}

/** Where one lies on a flat piece: along it, the head where the pillow and the head of the bed are. */
function lying(s: Shape, f: Flat): ModelSeat[] {
  const { v, X } = s, w = f.x1 - f.x0 + 1, d = f.y1 - f.y0 + 1;
  const alongX = w > d * 1.1;
  const long = alongX ? w : d, across = alongX ? d : w;
  const ends = alongX ? ([[-1, 0], [1, 0]] as const) : ([[0, -1], [0, 1]] as const);
  // The head: what rises over that end (the headboard), and how light the bed is there (the pillow).
  const score = ends.map(([dx, dy]) => {
    let light = 0, n = 0;
    for (const c of f.cells) {
      const x = c % X, y = (c - x) / X, at = dx < 0 ? x - f.x0 : dx > 0 ? f.x1 - x : dy < 0 ? y - f.y0 : f.y1 - y;
      if (at >= long * 0.35) continue;
      light += s.light(c, f.h);
      n++;
    }
    return Math.min(1, s.side(f, [dx, dy]).rise / 0.3) + 2 * (light / Math.max(1, n));
  });
  // By its front a bed has its foot, where nothing says otherwise.
  const head = score[1] > score[0] + 0.05 ? 1 : 0;
  const feet = ends[1 - head];
  const n = across >= SEAT_LIMITS.double * v ? 2 : 1;
  return Array.from({ length: n }, (_, k) => {
    const a = (alongX ? f.y0 : f.x0) + ((k + 0.5) * across) / n, b = (alongX ? f.x0 : f.y0) + long / 2;
    return { posture: 'lie', x: alongX ? b : a, y: alongX ? a : b, z: f.h - s.base, yaw: yawOf(feet), long };
  });
}

/** How much of the smaller of two flat pieces is over or under the other, by the boxes around them. */
function shared(a: Flat, b: Flat): number {
  const w = Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0) + 1, d = Math.min(a.y1, b.y1) - Math.max(a.y0, b.y0) + 1;
  const area = (f: Flat) => (f.x1 - f.x0 + 1) * (f.y1 - f.y0 + 1);
  return w > 0 && d > 0 ? (w * d) / Math.min(area(a), area(b)) : 0;
}

/**
 * The beds of a thing one lies on, by its shape: the widest flat piece, and the one over or under it (a bunk; the top of its back is none). `bed`: it is what the
 * thing is for; on what is for sitting (a sofa, a bench) one lies only where it is long enough.
 */
function bedding(s: Shape, bed: boolean): ModelSeat[] {
  const { v } = s, L = SEAT_LIMITS, out: ModelSeat[] = [], kept: Flat[] = [], least = bed ? L.cot : L.long;
  for (const h of heights(s, L.lie[0] * v, L.lie[1] * v, L.under * v, least * L.across * v * v * 0.6)) {
    if (kept.some((k) => Math.abs(k.h - h) < L.under * v)) continue;
    const f = s.flats(h, L.under * v)[0];
    if (!f) continue;
    const w = f.x1 - f.x0 + 1, d = f.y1 - f.y0 + 1, long = Math.max(w, d), across = Math.min(w, d);
    if (long < least * v || across < L.across * v || filled(f) < 0.55 || kept.some((k) => shared(k, f) < 0.5)) continue;
    // The seat of an armchair is no bed: what holds one body is longer than it is wide.
    if (!bed && long < L.stretch * across && across < L.double * v) continue;
    kept.push(f);
    out.push(...lying(s, f));
    if (kept.length >= 2) break;
  }
  return out;
}

/** The places a model says itself, with the letters of its palette. */
function declared(s: Shape, g: VoxelGrid, palette: Record<string, PaletteEntry>): ModelSeat[] {
  const out: ModelSeat[] = [];
  for (const [area, posture] of Object.entries(SEAT_AREAS) as Array<[SeatArea, SeatPosture]>) {
    const letters = new Set(g.alphabet.map((ch, k) => (palette[ch]?.area === area ? k : -1)).filter((k) => k >= 0));
    if (!letters.size) continue;
    const seen: Flat[] = [];
    const byHeight = [...s.marked(letters)].sort((a, b) => b[1].reduce((n, x) => n + x, 0) - a[1].reduce((n, x) => n + x, 0));
    for (const [h, only] of byHeight)
      for (const f of s.flats(h, 1, only)) {
        // The rim of a cushion, a fold of a blanket: not a place of its own.
        if (f.cells.length < 4 || seen.some((t) => overlaps(t, f) && Math.abs(t.h - f.h) < SEAT_LIMITS.under * s.v)) continue;
        seen.push(f);
        if (posture === 'lie') out.push(...lying(s, f));
        // Who rides and who drives looks ahead: a vehicle's front is its bow.
        else if (posture !== 'sit') out.push(...along(s, f, DIRS[0], s.side(f, DIRS[2]).rise >= SEAT_LIMITS.back, posture));
        else {
          const way = facing(s, f, { back: false, drop: 0 }) ?? { front: DIRS[0], leans: false };
          out.push(...along(s, f, way.front, way.leans, 'sit'));
        }
      }
  }
  return out.slice(0, SEAT_LIMITS.most);
}

/** The areas of a model that say a place (its palette alone: a model that says one says all it has). */
export const saysSeats = (palette: Record<string, PaletteEntry>): boolean => Object.values(palette).some((p) => p.area !== undefined && Object.hasOwn(SEAT_AREAS, p.area));

/**
 * The places of a model, in its voxels (T832): what it says with the letters of its palette, else what its shape and its kind say. `base`: the
 * voxels of it under its ground (a hull under the water, a cellar).
 */
export function seatsOf(g: VoxelGrid, palette: Record<string, PaletteEntry>, vpt: number, base: number, ask: SeatAsk): ModelSeat[] {
  if (!(vpt >= 4)) return [];
  const own = saysSeats(palette);
  if (!own && !ask.vehicle && ask.uses && !ask.uses.length) return [];
  if (!own && ask.declared && !ask.afoot) return [];
  const s = new Shape(g, palette, vpt, base);
  // Who pushes it stands on the ground behind it, and what else its model says is of who goes with them (a bench over the wheels).
  const walks = ask.vehicle && ask.afoot ? pushing(s) : undefined;
  if (walks) return [walks, ...(own ? declared(s, g, palette).filter((p) => !DRIVEN.has(p.posture)) : [])].slice(0, SEAT_LIMITS.most);
  if (own) return ask.vehicle ? atControls(s, declared(s, g, palette)) : declared(s, g, palette);
  if (ask.declared) return [];
  // On a vehicle, its benches; and the place of who drives it, for the one nobody can stand on (the kernel knows which).
  if (ask.vehicle) return [...sitting(s, 'deck').slice(0, SEAT_LIMITS.most - 1), controls(s)];
  if (!ask.uses) return sitting(s, 'strict');
  const lies = ask.uses.includes('lie');
  return ask.uses.flatMap((u) => (u === 'lie' ? bedding(s, ask.uses![0] === 'lie') : sitting(s, 'kind', lies))).slice(0, SEAT_LIMITS.most);
}

/**
 * The top of a thing over its middle, for who wants to be there though it is no seat (the table one sits on, the rock, the back of a beast): where it is, in
 * its voxels; undefined for what does not rise from the ground.
 */
export function topOf(g: VoxelGrid, palette: Record<string, PaletteEntry>, vpt: number, base: number): Pick<ModelSeat, 'x' | 'y' | 'z'> | undefined {
  if (!(vpt >= 4)) return undefined;
  const z = middleTop(new Shape(g, palette, vpt, base)) - base;
  return z > 0 ? { x: g.X / 2, y: g.Y / 2, z } : undefined;
}
