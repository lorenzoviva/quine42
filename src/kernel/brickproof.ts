// The proof of a structural set with the kernel's walk (T591, ADR-0295; the author's D8 to T568, study § 4.3 points 4-5, § 14.7 point 3).
// The faces say where one enters a bay, not whether one gets across it: in the fifth trial the walk found three bricks of T543 that shut a
// door the faces called open (the poles of the laundry before the middle of a side, a crown at a man's height, a bench before a door). So a
// set passes only if (1) in every brick a body walks from one of its passages to every other and to every bay its seams say one stands in (a
// stair climbs, a mezzanine's gallery is reached), on foot, with the walk of the kernel (`walkIn`) on its voxels; and (2) on a test massing
// woven by hand from the set — the stairwell from the street to its turret, a house with a mezzanine behind its front door — the walk on the
// voxels reaches exactly the bays the graph of the faces reaches. `compareWalk` is the same test for any woven grid: M2 runs it on every seed
// of a complex (a seed that leaves a room out passes to the next).

import type { PaletteEntry } from '../mj/engine';
import { walkIn } from './forms';
import { BAY, BRICK_VPT, FACE_STEP, STOREY, reachedBays, sidesMeet, stacks, stretchedHeight, stretchVoxels, walkable, fabricVoxels, type Brick, type BrickSet, type Face, type Pattern, type Fabric } from './bricks';

/** The colours of a set's letters, as the walk reads a palette (no letter of a set is hidden). */
export const paletteOfSet = (set: BrickSet): Record<string, PaletteEntry> => Object.fromEntries(Object.entries(set.spec.letters).map(([ch, l]) => [ch, { name: l.name, color: `#${l.color}` }]));

const passage = (f: Face): f is Extract<Face, { k: 'P' | 'D' }> => f.k === 'P' || f.k === 'D';

/** Where a body stands just inside a passage of a bay (voxels of the bay): the middle of its run, a body's radius and a voxel in. */
function mouthCells(f: Extract<Face, { k: 'P' | 'D' }>, side: number): Array<[number, number]> {
  const out: Array<[number, number]> = [];
  const lo = Math.min(f.u0 + 4, Math.floor((f.u0 + f.u1) / 2)), hi = Math.max(f.u1 - 4, Math.ceil((f.u0 + f.u1) / 2));
  for (let u = lo; u <= hi; u++)
    for (let v = 5; v <= 7; v++) out.push(side === 0 ? [BAY - 1 - v, u] : side === 2 ? [v, u] : side === 1 ? [u, BAY - 1 - v] : [u, v]);
  return out;
}

interface Mouth {
  bay: [number, number, number];
  side: number;
  z: number;
  cells: Array<[number, number]>;
  text: string;
}

/** The columns a walk reached, each with the heights of the feet. */
function reachedColumns(celle: ReadonlyArray<{ x: number; y: number; z: number }>, X: number): Map<number, number[]> {
  const out = new Map<number, number[]>();
  for (const c of celle) {
    const i = c.x + c.y * X;
    const l = out.get(i);
    if (l) l.push(c.z);
    else out.set(i, [c.z]);
  }
  return out;
}

const SIDE = ['+x', '+y', '-x', '-y'];
/** The ring of wall round a brick on its own, its passages carried out through it (voxels). */
const PAD = 8;

/**
 * What is wrong with a brick for the kernel's walk: a passage, or a bay its seams name, a body does not get to from its first passage. At
 * the height of the universe's storeys (`storey`, T592, D3 A): the brick stretched as a complex stretches it.
 */
export function walkBrick(set: BrickSet, brick: Brick, storey = STOREY): string[] {
  const own = (set.byBrick.get(brick.name) ?? []).filter((p) => p.t === 0);
  const mouths: Mouth[] = [];
  for (const p of own)
    for (let d = 0; d < 4; d++) {
      const f = p.faces[d];
      if (!passage(f)) continue;
      const [cx, cy, cz] = p.orig.split(',').map(Number);
      mouths.push({ bay: [cx, cy, cz], side: d, z: stretchedHeight(cz * STOREY + f.h, storey), cells: mouthCells(f, d).map(([x, y]) => [cx * BAY + x, cy * BAY + y]), text: `${p.orig} ${SIDE[d]}` });
    }
  const stand = new Set((brick.walk ?? []).flat().filter((c) => !(brick.void ?? []).includes(c)));
  if (!mouths.length) return stand.size ? [`${brick.name}: nessun passaggio, e i vani ${[...stand].join(' ')} si dicono camminati`] : [];
  // The brick in a ring of wall, each of its passages carried out through the ring as the neighbour that meets it would carry it (its edge
  // columns, on its storey): outside the grid the walk sees the ground at 0, so a body would not stand at the head of a stair by the edge,
  // and without the wall it would walk round what shuts a bay.
  const v = stretchVoxels(brick.voxels, storey);
  const M = PAD;
  const X = v.X + 2 * M, Y = v.Y + 2 * M, Z = v.Z;
  const cells = new Uint8Array(X * Y * Z).fill(Math.max(1, set.alphabet.indexOf('W')));
  for (let z = 0; z < Z; z++) for (let y = 0; y < v.Y; y++) cells.set(v.cells.subarray(y * v.X + z * v.X * v.Y, (y + 1) * v.X + z * v.X * v.Y), M + (y + M) * X + z * X * Y);
  for (const m of mouths) {
    const f = (set.byBrick.get(brick.name) ?? []).find((p) => p.t === 0 && p.orig === m.bay.join(','))!.faces[m.side] as Extract<Face, { k: 'P' | 'D' }>;
    const [cx, cy, cz] = m.bay;
    for (let u = f.u0; u <= f.u1; u++)
      for (let k = 0; k < M; k++) {
        const [ex, ey, tx, ty] =
          m.side === 0 ? [cx * BAY + BAY - 1, cy * BAY + u, v.X + M + k, cy * BAY + u + M] : m.side === 2 ? [0, cy * BAY + u, M - 1 - k, cy * BAY + u + M] : m.side === 1 ? [cx * BAY + u, cy * BAY + BAY - 1, cx * BAY + u + M, v.Y + M + k] : [cx * BAY + u, 0, cx * BAY + u + M, M - 1 - k];
        for (let z = cz * storey; z < (cz + 1) * storey; z++) cells[tx + ty * X + z * X * Y] = v.cells[ex + ey * v.X + z * v.X * v.Y];
      }
  }
  const grid = { X, Y, Z, cells, alphabet: set.alphabet };
  const from = mouths[0].cells.map(([x, y]) => [x + M, y + M, mouths[0].z] as const);
  const walked = walkIn(grid, paletteOfSet(set), BRICK_VPT, 0, [], 1, { jumps: false, from, closed: true });
  const cols = reachedColumns(walked.celle, X);
  const problems: string[] = [];
  // How far from a passage's floor the feet may stand where the walk finds them (its run lies a body's radius in, on a stair it is a step
  // or two lower): a face's step, stretched with the storeys.
  const near = storey === STOREY ? FACE_STEP : Math.ceil(((FACE_STEP + 1) * storey) / STOREY);
  for (const m of mouths.slice(1)) {
    const ok = m.cells.some(([x, y]) => (cols.get(x + M + (y + M) * X) ?? []).some((z) => Math.abs(z - m.z) <= near));
    if (!ok) problems.push(`${brick.name}: dal passaggio ${mouths[0].text} il cammino del kernel non arriva al passaggio ${m.text}`);
  }
  for (const c of stand) {
    const [cx, cy, cz] = c.split(',').map(Number);
    const ok = walked.celle.some((p) => p.x >= M && p.y >= M && Math.floor((p.x - M) / BAY) === cx && Math.floor((p.y - M) / BAY) === cy && Math.min(brick.size[2] - 1, Math.floor(p.z / storey)) === cz);
    if (!ok) problems.push(`${brick.name}: dal passaggio ${mouths[0].text} il cammino del kernel non arriva nel vano ${c}`);
  }
  return problems;
}

/** The graph and the walk on a woven grid, from the bays `from` (their passages are where the walk starts too), bay by bay. */
export interface WalkComparison {
  graph: Uint8Array;
  walk: Uint8Array;
  both: number;
  onlyGraph: string[];
  onlyWalk: string[];
}

/**
 * Compares the graph of the faces and the kernel's walk on the voxels of a woven grid (study § 7.1): both start from the bays `from` (the walk
 * at the middle of each), and every walkable bay is reached by both or by neither. `closed` keeps the walk in the grid.
 */
export function compareWalk(w: Fabric, from: readonly number[], storey = STOREY): WalkComparison {
  const { X, Y, Z, set } = w;
  const graph = reachedBays(w, from);
  const v = stretchVoxels(fabricVoxels(w), storey);
  const grid = { X: v.X, Y: v.Y, Z: v.Z, cells: v.cells, alphabet: set.alphabet };
  const starts = from.map((i) => {
    const x = i % X, y = Math.floor(i / X) % Y, z = Math.floor(i / (X * Y));
    return [x * BAY + BAY / 2, y * BAY + BAY / 2, stretchedHeight(z * STOREY + 2, storey)] as const;
  });
  const walked = walkIn(grid, paletteOfSet(set), BRICK_VPT, 0, [], 1, { jumps: false, from: starts, closed: true });
  const walk = new Uint8Array(X * Y * Z);
  for (const c of walked.celle) walk[Math.floor(c.x / BAY) + Math.floor(c.y / BAY) * X + Math.min(Z - 1, Math.floor(c.z / storey)) * X * Y] = 1;
  let both = 0;
  const onlyGraph: string[] = [], onlyWalk: string[] = [];
  for (let i = 0; i < X * Y * Z; i++) {
    const p = set.patterns[w.at[i]];
    if (!walkable(p)) continue;
    const at = `${i % X},${Math.floor(i / X) % Y},${Math.floor(i / (X * Y))} ${p.brick.name}`;
    if (graph[i] && walk[i]) both++;
    else if (graph[i]) onlyGraph.push(at);
    else if (walk[i]) onlyWalk.push(at);
  }
  return { graph, walk, both, onlyGraph, onlyWalk };
}

/** The pairs of a woven grid the set does not allow (faces that do not meet, stacks that do not stand). */
export function fabricConflicts(w: Fabric): string[] {
  const { X, Y, Z, set, at } = w;
  const out: string[] = [];
  for (let z = 0; z < Z; z++)
    for (let y = 0; y < Y; y++)
      for (let x = 0; x < X; x++) {
        const p = set.patterns[at[x + y * X + z * X * Y]];
        if (x + 1 < X && !sidesMeet(p.faces[0], set.patterns[at[x + 1 + y * X + z * X * Y]].faces[2])) out.push(`${x},${y},${z} +x`);
        if (y + 1 < Y && !sidesMeet(p.faces[1], set.patterns[at[x + (y + 1) * X + z * X * Y]].faces[3])) out.push(`${x},${y},${z} +y`);
        if (z + 1 < Z) {
          const q = set.patterns[at[x + y * X + (z + 1) * X * Y]];
          if (!stacks(p.faces[4], q.faces[5], !!q.brick.spans)) out.push(`${x},${y},${z} +z`);
        }
      }
  return out;
}

/** A pattern of a brick's bay whose faces pass `test` (the first, in the set's order), for weaving a test massing by hand. */
export function orient(set: BrickSet, name: string, cell: string, test: (f: Face[]) => boolean = () => true, t?: number): Pattern | undefined {
  return (set.byBrick.get(name) ?? []).find((p) => p.orig === cell && (t === undefined || p.t === t) && test(p.faces));
}

/** A brick placed whole on a test grid, its symmetry `t` (its bays where `orient` puts them). */
function place(set: BrickSet, at: Int32Array, X: number, Y: number, name: string, t: number, x0: number, y0: number, z0: number): boolean {
  const ps = (set.byBrick.get(name) ?? []).filter((p) => p.t === t);
  if (!ps.length) return false;
  for (const p of ps) at[x0 + p.cell[0] + (y0 + p.cell[1]) * X + (z0 + p.cell[2]) * X * Y] = p.index;
  return true;
}

/** The test massings of a set: each a woven grid, the bays the walk starts from, the bays it must reach. */
export function testMassings(set: BrickSet): Array<{ name: string; weave: Fabric; from: number[]; must: number[] } | { name: string; missing: string }> {
  const air = orient(set, 'aria', '0,0,0');
  const street = set.bricks.find((b) => b.family === 'street' && !b.props?.length)?.name;
  const out: Array<{ name: string; weave: Fabric; from: number[]; must: number[] } | { name: string; missing: string }> = [];
  if (!air || !street) return [{ name: 'massa di prova', missing: "l'aria o una strada senza cose" }];
  const s0 = orient(set, street, '0,0,0')!;
  // The stairwell (T543's): the street at -y, the core's segments over each other up to the turret, and before the door of every storey
  // above a bridge over the street (what spans an open top), so no door gives onto the air.
  {
    const X = 1, Y = 3, Z = 3;
    const at = new Int32Array(X * Y * Z).fill(air.index);
    const bridge = orient(set, 'ponte', '0,0,0', (f) => f[1].k === 'P' && f[3].k === 'P');
    at[0] = s0.index;
    const okCore = !!bridge && place(set, at, X, Y, 'nucleo-terra', 0, 0, 1, 0) && place(set, at, X, Y, 'nucleo-piano', 0, 0, 1, 1) && place(set, at, X, Y, 'torrino', 0, 0, 1, 2);
    if (!okCore) out.push({ name: 'la tromba delle scale', missing: 'nucleo-terra, nucleo-piano, torrino, ponte' });
    else {
      at[X * Y] = at[2 * X * Y] = bridge!.index;
      out.push({ name: 'la tromba delle scale', weave: { set, X, Y, Z, at }, from: [0], must: [1, 1 + X * Y, 1 + 2 * X * Y, 2 * X * Y] });
    }
  }
  // A house: the street at +y, the front door, the room of two bays, behind it the mezzanine with its gallery; terraces over the front.
  {
    const X = 2, Y = 3, Z = 2;
    const at = new Int32Array(X * Y * Z).fill(air.index);
    const i = (x: number, y: number, z: number) => x + y * X + z * X * Y;
    const door = orient(set, 'ingresso-angolo', '0,0,0', (f) => f[1].k === 'D' && f[2].k === 'W');
    const corner = orient(set, 'angolo', '0,0,0', (f) => f[1].k === 'W' && f[0].k === 'W');
    const roofL = orient(set, 'tetto-angolo', '0,0,0', (f) => f[1].k !== 'P' && f[2].k !== 'P' && f[0].k === 'P' && f[3].k === 'P');
    const roofR = orient(set, 'tetto-angolo', '0,0,0', (f) => f[1].k !== 'P' && f[0].k !== 'P' && f[2].k === 'P' && f[3].k === 'P');
    if (!door || !corner || !roofL || !roofR || !place(set, at, X, Y, 'soppalco', 0, 0, 0, 0)) out.push({ name: 'la casa col soppalco', missing: 'ingresso-angolo, angolo, tetto-angolo, soppalco' });
    else {
      at[i(0, 1, 0)] = door.index;
      at[i(1, 1, 0)] = corner.index;
      at[i(0, 1, 1)] = roofL.index;
      at[i(1, 1, 1)] = roofR.index;
      at[i(0, 2, 0)] = s0.index;
      at[i(1, 2, 0)] = s0.index;
      out.push({ name: 'la casa col soppalco', weave: { set, X, Y, Z, at }, from: [i(0, 2, 0), i(1, 2, 0)], must: [i(0, 1, 0), i(1, 1, 0), i(0, 0, 0), i(1, 0, 0), i(1, 0, 1)] });
    }
  }
  return out;
}

export interface SetProof {
  problems: string[];
  bricks: number;
  massings: Array<{ name: string; both: number; onlyGraph: string[]; onlyWalk: string[]; conflicts: string[] }>;
  ms: number;
}

/**
 * The proof of a set (D8 A): the faces' checks, the walk across every brick, the test massings walked and compared with the graph; at 32 a
 * storey and, if the set says another height (`BrickSetSpec.storey`, T592, D3 A), at that one too: a step that the stretch makes too high is
 * a brick that does not hold in its universe.
 */
export function proveSet(set: BrickSet, storey = set.spec.storey ?? STOREY): SetProof {
  const t0 = performance.now();
  const problems = [...set.problems];
  const heights = storey === STOREY ? [STOREY] : [STOREY, storey];
  for (const h of heights) for (const b of set.bricks) problems.push(...walkBrick(set, b, h).map((p) => (h === STOREY ? p : `${p} (a ${h} voxel il piano)`)));
  // The variants (T595) in their brick's place: its passages, their voxels.
  for (const h of heights)
    for (const [name, vs] of set.variants) {
      const b = set.bricks.find((x) => x.name === name);
      if (b) for (const v of vs) problems.push(...walkBrick(set, { ...b, voxels: v.voxels }, h).map((p) => `${v.name}, variante di ${p}${h === STOREY ? '' : ` (a ${h} voxel il piano)`}`));
    }
  const massings: SetProof['massings'] = [];
  for (const m of testMassings(set)) {
    if ('missing' in m) {
      problems.push(`${m.name}: il set non ha ${m.missing}`);
      continue;
    }
    const conflicts = fabricConflicts(m.weave);
    const c = compareWalk(m.weave, m.from, storey);
    massings.push({ name: m.name, both: c.both, onlyGraph: c.onlyGraph, onlyWalk: c.onlyWalk, conflicts });
    if (conflicts.length) problems.push(`${m.name}: vani che il set non accosta (${conflicts.join('; ')})`);
    if (c.onlyGraph.length || c.onlyWalk.length) problems.push(`${m.name}: il grafo e il cammino non concordano (solo il grafo: ${c.onlyGraph.join('; ') || '—'}; solo il cammino: ${c.onlyWalk.join('; ') || '—'})`);
    const missed = m.must.filter((i) => !c.walk[i]);
    if (missed.length) problems.push(`${m.name}: il cammino del kernel non arriva ai vani ${missed.map((i) => `${i % m.weave.X},${Math.floor(i / m.weave.X) % m.weave.Y},${Math.floor(i / (m.weave.X * m.weave.Y))}`).join(' ')}`);
  }
  return { problems, bricks: set.bricks.length, massings, ms: performance.now() - t0 };
}


