// The doors dressed by their kind (T680, docs/design/planimetria-complessi.md § 6): the author's «porte scritte a posteriori con un
// programma MJ sulla base della planimetria». The set's bricks leave every door as the same bare opening (12 voxels wide, 27 high, a
// frame); the plan says what each is. As the facades (`dressFacades`, complexpasses.ts): the kernel lays every door of the complex on a
// sheet, a strip a door (the wall and what is before and behind it), with the marks of its kind, and **one MarkovJunior program**
// (`DOORS_XML`) draws them all; what it changed goes back into the complex in the colours of the door's building.
//
// - the **street door** of a building (`main`, the «portone»): its top corners rounded, a surround of the building's trim a voxel out, two half
//   leaves open into the hall;
// - the **door of a dwelling** (`front`): a leaf open into the dwelling, a brass plate over it on the landing;
// - a **door between two rooms** (`inner`): a lighter leaf open into the room;
// - a **shop** (`shop`): a glazed leaf, the shop window grown either side of the door through the wall, with its frame, an awning;
// - a **garage** (`garage`): the opening widened to 20 voxels, its iron frame, the box of the rolled shutter over it;
// - a **terrace** (`terrace`): two glazed half leaves open onto it.
//
// Every leaf stands open beside its opening, never in it, and never on the floor before another door of its bay (its apron: the trial found
// a leaf closing the door on the next wall of a corner): the passage the bricks' faces promise stays (rule 10), and the kernel's walk proves
// the complex after this pass as before it.

import type { Fabric } from '../../../src/kernel/bricks';
import type { ComplexBuilding, ComplexMassing } from '../../../src/kernel/complex';
import { compileMjx } from '../../../src/mj/model';
import { runOn, type Grid3 } from '../../../src/mj/engine';
import { FORM_LIMITS } from '../../../src/mj/run';
import { hash32 } from '../../../src/kernel/rng';
import { DX, DY } from '../../../src/mj/wfc';
import type { Plan, PlanDoor } from './pianta';

/**
 * The program of the doors. The kernel's marks: `W` the wall, `n` the jambs and the lintel of a shop's door, `o` an opening, `O` a street
 * door's, `G` a garage's, `K` the surround of a street door, `P` `H` `I` `V` the hinge of a leaf (a street door's half, a dwelling's, a
 * room's, a shop's glazed one), `T` the hinge of a terrace's half leaf, `v` the seed of a shop window, `Y` an awning's, `B` a brass
 * plate, `R` the box of a shutter. What it writes: `s` the trim, `l` `h` `i` the leaves, `g` glass, `f` a frame, `a` the awning, `b`
 * brass, `r` iron.
 */
export const DOORS_XML = `<sequence values="AxWnoOGKPHIVvYTBRslhigabrf" symmetry="(x)">
  <!-- the street door: the top corners of its opening rounded, the surround, two half leaves open into the hall -->
  <all in="WO WW" out="Ws WW" steps="1"/>
  <all steps="1">
    <rule in="sO WW" out="ss WW"/>
    <rule in="WO Ws" out="Ws Ws"/>
  </all>
  <all in="K" out="s"/>
  <all in="P/." out="P/P" steps="5"/>
  <all in="P" out="l"/>
  <!-- the door of a dwelling: a leaf open into it, the brass plate -->
  <all in="H/." out="H/H" steps="11"/>
  <all in="H" out="h"/>
  <all in="B" out="b"/>
  <!-- a door between two rooms -->
  <all in="I/." out="I/I" steps="11"/>
  <all in="I" out="i"/>
  <!-- a shop: its glazed leaf, the window grown either side of the door through the wall, its frame, the awning -->
  <all in="V/." out="V/V" steps="11"/>
  <all in="V" out="g"/>
  <all in="vW" out="vv" steps="5"/>
  <all>
    <rule in="Wv" out="fv"/>
    <rule in="W v" out="f v"/>
    <rule in="v W" out="v f"/>
  </all>
  <all in="v" out="g"/>
  <all in="./Y" out="Y/Y" steps="3"/>
  <all in="Y" out="a"/>
  <!-- a garage: the opening widened, its iron frame, the box of the rolled shutter -->
  <all in="GW" out="GG" steps="4"/>
  <all>
    <rule in="GW" out="Gr"/>
    <rule in="G W" out="G r"/>
  </all>
  <all in="R" out="r"/>
  <!-- a terrace: two glazed half leaves open onto it -->
  <all in="./T" out="T/T" steps="5"/>
  <all in="T" out="g"/>
</sequence>`;

const SHEET = ['.', 'x', 'W', 'n', 'o', 'O', 'G', 'K', 'P', 'H', 'I', 'V', 'v', 'Y', 'T', 'B', 'R'];
const C = 32;
/** A strip: rows of the outside before the wall, the wall's two voxels, rows of the room behind it; a row of blocked between two strips. */
const OUT = 6, IN = 14, ROWS = OUT + 2 + IN, STRIP = ROWS + 1;
const INDOOR = new Set(['room', 'corridor', 'stair', 'core', 'turret']);

let program: ReturnType<typeof compileMjx> | undefined;
const programOf = () => (program ??= compileMjx(DOORS_XML, { size: [64, 64, 32] }));

export interface DoorsRun {
  doors: number;
  /** Voxels the program changed, by what it wrote. */
  written: Record<string, number>;
  failed: number;
  ms: number;
}

/**
 * Dresses the doors of a complex in place, each by its kind in the plan (see the header). `grid` the complex's voxels before the
 * stretch (32 a storey), `code` the letter of a colour of the complex. The stair's own doors are left as the set makes them.
 */
export function dressDoors(grid: Grid3, f: Fabric, plan: Plan, buildings: readonly ComplexBuilding[], m: ComplexMassing, code: (key: string, name: string, colour: string) => number, seed: number): DoorsRun {
  const t0 = performance.now();
  const { X, Y } = m;
  const run: DoorsRun = { doors: 0, written: {}, failed: 0, ms: 0 };
  const familyAt = (x: number, y: number, z: number) => (x < 0 || y < 0 || x >= X || y >= Y || z >= m.Z ? 'air' : f.set.patterns[f.at[x + y * X + z * X * Y]].brick.family);
  // Every door from the bay of the unit it belongs to: the door of a dwelling the plan opened from a landing is seen from the dwelling.
  interface Strip { door: PlanDoor; bx: number; by: number; bz: number; d: number; a0: number; a1: number; indoorBeyond: boolean; building: number }
  const strips: Strip[] = [];
  for (const door of plan.doors) {
    if (door.type === 'stair') continue;
    let [bx, by, bz] = door.at;
    let d = door.d;
    if (!INDOOR.has(familyAt(bx, by, bz)) || familyAt(bx, by, bz) === 'core') (bx += DX[d]), (by += DY[d]), (d = (d + 2) % 4);
    if (familyAt(bx, by, bz) !== 'room') continue;
    const [a0, a1] = door.off === 'lo' ? [2, 13] : door.off === 'hi' ? [18, 29] : [10, 21];
    strips.push({ door, bx, by, bz, d, a0, a1, indoorBeyond: INDOOR.has(familyAt(bx + DX[d], by + DY[d], bz)), building: m.building(bx, by) });
  }
  if (!strips.length) return run;
  const perRow = 16;
  const SX = Math.min(strips.length, perRow) * C, SY = Math.ceil(strips.length / perRow) * STRIP, SZ = C;
  const L = (ch: string) => SHEET.indexOf(ch);
  const sheet = new Uint8Array(SX * SY * SZ).fill(L('x'));
  /** The voxel of the complex at (u along the side, t across the wall: 0 and 1 the wall, negative beyond it, 2 and more the room) of a strip. */
  const world = (s: Strip, u: number, t: number, z: number): number => {
    const ox = s.bx * C, oy = s.by * C;
    const [gx, gy] = s.d === 0 ? [ox + C - 1 - t, oy + u] : s.d === 1 ? [ox + u, oy + C - 1 - t] : s.d === 2 ? [ox + t, oy + u] : [ox + u, oy + t];
    const gz = s.bz * C + z;
    return gx < 0 || gy < 0 || gz < 0 || gx >= grid.X || gy >= grid.Y || gz >= grid.Z ? -1 : gx + gy * grid.X + gz * grid.X * grid.Y;
  };
  const origin = (k: number): [number, number] => [(k % perRow) * C, Math.floor(k / perRow) * STRIP];
  /** Where (u along a side d, t across its wall) lies in a bay, in voxels. */
  const inBay = (d: number, u: number, t: number): [number, number] => (d === 0 ? [C - 1 - t, u] : d === 1 ? [u, C - 1 - t] : d === 2 ? [t, u] : [u, t]);
  /**
   * The aprons of the doors of every bay: the floor before each opening, half a bay deep, on both its sides (a door is of the two bays it
   * joins). No leaf of another door may stand there: two doors on two walls of a corner, and the leaf of the one would close the way of
   * the other.
   */
  const aprons = new Map<string, Array<{ of: Strip; d: number; a0: number; a1: number }>>();
  for (const s of strips) {
    const sides: Array<[number, number, number]> = [[s.bx, s.by, s.d]];
    if (s.indoorBeyond) sides.push([s.bx + DX[s.d], s.by + DY[s.d], (s.d + 2) % 4]);
    for (const [x, y, d] of sides) {
      const key = `${x},${y},${s.bz}`;
      aprons.set(key, [...(aprons.get(key) ?? []), { of: s, d, a0: s.a0, a1: s.a1 }]);
    }
  }
  /** Whether a leaf from (u, t) for `n` voxels into the room keeps off the aprons of the bay's other doors. */
  const offAprons = (s: Strip, u: number, from: number, dir: number, n: number): boolean => {
    if (dir < 0) return true;
    for (const o of aprons.get(`${s.bx},${s.by},${s.bz}`) ?? []) {
      if (o.of === s) continue;
      for (let k2 = 0; k2 < n; k2++) {
        const [x, y] = inBay(s.d, u, from + dir * k2);
        // The same voxel as the other door sees it: along its side, across its wall.
        const [au, at] = o.d === 0 ? [y, C - 1 - x] : o.d === 1 ? [x, C - 1 - y] : o.d === 2 ? [y, x] : [x, y];
        if (au >= o.a0 - 2 && au <= o.a1 + 2 && at >= 0 && at < 18) return false;
      }
    }
    return true;
  };
  strips.forEach((s, k) => {
    const [sx, sy] = origin(k);
    const put = (u: number, t: number, z: number, ch: string, only?: string) => {
      const row = t + OUT;
      if (u < 0 || u >= C || row < 0 || row >= ROWS || z < 0 || z >= SZ) return;
      const i = sx + u + (sy + row) * SX + z * SX * SY;
      if (only === undefined || SHEET[sheet[i]] === only) sheet[i] = L(ch);
    };
    const get = (u: number, t: number, z: number) => {
      const row = t + OUT;
      return u < 0 || u >= C || row < 0 || row >= ROWS || z < 0 || z >= SZ ? 'x' : SHEET[sheet[sx + u + (sy + row) * SX + z * SX * SY]];
    };
    const type = s.door.type;
    const open = type === 'main' ? 'O' : type === 'garage' ? 'G' : 'o';
    // The wall, the opening, what stands before and behind.
    for (let z = 2; z < SZ; z++)
      for (let u = 0; u < C; u++)
        for (let t = -OUT; t < 2 + IN; t++) {
          const g = world(s, u, t, z);
          if (g < 0) continue;
          const solid = grid.cells[g] !== 0;
          const wall = t === 0 || t === 1 || (s.indoorBeyond && (t === -1 || t === -2));
          put(u, t, z, wall ? (solid ? 'W' : u >= s.a0 && u <= s.a1 && z <= 28 ? open : '.') : solid ? 'x' : '.');
        }
    // The first voxels free beyond the wall (the street, the terrace, the landing past the wall of the stair).
    const beyond = s.indoorBeyond ? -3 : -1;
    const freeDepth = (u: number, from: number, dir: number, n: number) => {
      for (let k2 = 0; k2 < n; k2++) for (const z of [4, 14, 24]) if (get(u, from + dir * k2, z) !== '.') return false;
      return true;
    };
    /** A leaf's hinge beside the opening, inside the room: the side with the room to open into, drawn from the seed. */
    const hinge = (mark: string, long: number) => {
      const sides = [s.a1 + 1, s.a0 - 1].filter((u) => freeDepth(u, 2, 1, long) && offAprons(s, u, 2, 1, long));
      if (!sides.length) return;
      const u = sides[hash32(seed, s.bx, s.by, s.bz, s.d) % sides.length];
      for (let z = 2; z <= 27; z++) put(u, 2, z, mark, '.');
    };
    if (type === 'main') {
      for (let z = 2; z <= 30; z++) for (const u of [s.a0 - 2, s.a0 - 1, s.a1 + 1, s.a1 + 2]) put(u, beyond, z, 'K', '.');
      for (const z of [29, 30]) for (let u = s.a0 - 2; u <= s.a1 + 2; u++) put(u, beyond, z, 'K', '.');
      for (const u of [s.a0 - 1, s.a1 + 1]) if (freeDepth(u, 2, 1, 6) && offAprons(s, u, 2, 1, 6)) for (let z = 2; z <= 27; z++) put(u, 2, z, 'P', '.');
    } else if (type === 'front') {
      hinge('H', 12);
      for (let u = s.a0 + 4; u <= s.a1 - 4; u++) put(u, beyond, 30, 'B', '.');
    } else if (type === 'inner') hinge('I', 12);
    else if (type === 'shop') {
      hinge('V', 12);
      // The jambs and the lintel stay: the window grows from beside them.
      for (const t of [0, 1]) {
        for (let z = 2; z <= 29; z++) for (const u of [s.a0 - 1, s.a1 + 1]) put(u, t, z, 'n', 'W');
        for (let u = s.a0 - 1; u <= s.a1 + 1; u++) put(u, t, 29, 'n', 'W');
        for (const u of [s.a0 - 2, s.a1 + 2]) if (u >= 3 && u <= 28) for (let z = 7; z <= 24; z++) put(u, t, z, 'v', 'W');
      }
      // The awning over the door and its window, under whatever the facade has there (a cornice, a string course): the highest free row.
      const row = [29, 28, 27].find((z) => Array.from({ length: 28 }, (_v, n) => n + 2).every((u) => get(u, beyond, z) === '.'));
      if (row !== undefined) for (let u = 2; u <= 29; u++) put(u, beyond, row, 'Y', '.');
    } else if (type === 'garage') {
      for (const t of [-2, -1]) for (let z = 29; z <= 31; z++) for (let u = Math.max(1, s.a0 - 6); u <= Math.min(30, s.a1 + 6); u++) put(u, t, z, 'R', '.');
    } else if (type === 'terrace') {
      for (const u of [s.a0 - 1, s.a1 + 1]) if (freeDepth(u, beyond, -1, 6)) for (let z = 2; z <= 27; z++) put(u, beyond, z, 'T', '.');
    }
  });
  const before = new Uint8Array(sheet);
  const g: Grid3 = { X: SX, Y: SY, Z: SZ, cells: sheet, alphabet: [...SHEET], log: [], epoch: 0 };
  const r = runOn(g, programOf().program, hash32(seed, 778), 2_000_000, FORM_LIMITS, { deadline: 10_000 });
  if (!r.finished) return { ...run, failed: 1, ms: performance.now() - t0 };
  // Back into the complex: only what changed, in the colours of the door's building.
  const safe = (key: string, name: string, colour: string): number | undefined => {
    try {
      return code(key, name, colour);
    } catch {
      return undefined;
    }
  };
  strips.forEach((s, k) => {
    const [sx, sy] = origin(k);
    const p = buildings[s.building]?.typology;
    if (!p) return;
    const pal = p.palette;
    const table: Record<string, number | undefined> = {
      s: safe(`${p.id}:facade:C`, 'cornice', pal.trim),
      l: safe(`${p.id}:facade:G`, 'persiana', pal.shutter),
      h: safe(`${p.id}:facade:G`, 'persiana', pal.shutter),
      i: safe('shared:leaf', 'porta', 'c9a878'),
      g: safe('shared:glass', 'vetro', '4f7fa8'),
      f: safe(`${p.id}:facade:f`, 'telaio', pal.frame),
      a: safe(`${p.id}:facade:s`, 'insegna', pal.sign),
      b: safe('shared:brass', 'ottone', 'c8a040'),
      r: safe('shared:shutter', 'serranda', '5a5a5a'),
    };
    run.doors++;
    for (let z = 2; z < SZ; z++)
      for (let u = 0; u < C; u++)
        for (let t = -OUT; t < 2 + IN; t++) {
          const i = sx + u + (sy + t + OUT) * SX + z * SX * SY;
          const was = SHEET[before[i]] ?? '?', now = g.alphabet[g.cells[i]];
          const at = world(s, u, t, z);
          if (at < 0) continue;
          // An opening is air (a garage's widened through the wall).
          if (now === 'o' || now === 'O' || now === 'G') {
            if (grid.cells[at]) (grid.cells[at] = 0), (run.written.air = (run.written.air ?? 0) + 1);
            continue;
          }
          if (now === was || table[now] === undefined) continue;
          grid.cells[at] = table[now]!;
          run.written[now] = (run.written[now] ?? 0) + 1;
        }
  });
  run.ms = performance.now() - t0;
  return run;
}
