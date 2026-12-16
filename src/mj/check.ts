// Judging voxel models, like src/kernel/validator.ts does for the game: the model a program builds is
// measured, and what makes it unusable (empty, floating, in pieces, too low) goes back to the sculptor.

import { DWELLING, HABITABLE, partVoxels, SMALL_DWELLING } from './classes';
import { AIR, type Grid3, type PaletteEntry, type RunResult, type Vec3 } from './engine';

export interface Analysis {
  voxels: number;
  /** Solid voxels over the volume of their bounding box. */
  density: number;
  /** Solid voxels over the whole grid. */
  fill: number;
  bbox: { min: Vec3; max: Vec3 } | null;
  grounded: boolean;
  /** Share of voxels in the largest 26-connected piece. */
  mainPart: number;
  parts: number;
  colors: Record<string, number>;
  steps: number;
  finished: boolean;
  ms: number;
  /** Reasons to send the program back. */
  errors: string[];
  /** Worth knowing, not worth a retry. */
  warnings: string[];
}

const visibleCodes = (g: Grid3, palette: Record<string, PaletteEntry>) => g.alphabet.map((c) => c !== AIR && !!palette[c]?.color && !palette[c]?.hidden);

/**
 * `groundJoins` (T370, ADR-0206): the pieces that rest on the bottom of the grid are one body, joined by the ground they stand on. A
 * structure that grows by rules is a whole of parts (the fences of the pastures, the fields, the towers of a long wall), not a body in one
 * piece: what is detached is what floats. `base` (T417, ADR-0091): the voxels of a cellar under the ground, the lowest of the grid; the ground
 * is `base` voxels up, so what rests on it is on the ground as what goes down to the bottom is, and the height counts from it.
 */
export function analyse(r: RunResult, palette: Record<string, PaletteEntry>, opts: { grounded?: boolean; minHeight?: number; groundJoins?: boolean; base?: number } = {}): Analysis {
  const base = opts.base && opts.base > 0 ? opts.base : 0;
  const g = r.grid;
  const vis = visibleCodes(g, palette);
  const XY = g.X * g.Y;
  const solid = new Uint8Array(g.cells.length);
  const colors: Record<string, number> = {};
  let voxels = 0;
  const min: Vec3 = [Infinity, Infinity, Infinity];
  const max: Vec3 = [-1, -1, -1];
  let ground = 0;
  let hasTranslucent = false;
  for (let i = 0; i < g.cells.length; i++) {
    if (!vis[g.cells[i]]) continue;
    solid[i] = 1;
    voxels++;
    const ch = g.alphabet[g.cells[i]];
    colors[ch] = (colors[ch] ?? 0) + 1;
    if ((palette[ch]?.alpha ?? 1) < 1) hasTranslucent = true;
    const p: Vec3 = [i % g.X, Math.floor(i / g.X) % g.Y, Math.floor(i / XY)];
    for (let a = 0; a < 3; a++) {
      min[a] = Math.min(min[a], p[a]);
      max[a] = Math.max(max[a], p[a]);
    }
    if (p[2] <= base) ground++;
  }
  // Connected pieces (26-neighbourhood).
  const seen = new Uint8Array(g.cells.length);
  let parts = 0;
  let biggest = 0;
  let biggestGrounded = false;
  let onGround = 0;
  for (let i = 0; i < g.cells.length; i++) {
    if (!solid[i] || seen[i]) continue;
    parts++;
    let size = 0;
    let grounded = false;
    const stack = [i];
    seen[i] = 1;
    while (stack.length) {
      const c = stack.pop()!;
      size++;
      const x = c % g.X, y = Math.floor(c / g.X) % g.Y, z = Math.floor(c / XY);
      if (z <= base) grounded = true;
      for (let dz = -1; dz <= 1; dz++)
        for (let dy = -1; dy <= 1; dy++)
          for (let dx = -1; dx <= 1; dx++) {
            const nx = x + dx, ny = y + dy, nz = z + dz;
            if (nx < 0 || ny < 0 || nz < 0 || nx >= g.X || ny >= g.Y || nz >= g.Z) continue;
            const n = nx + ny * g.X + nz * XY;
            if (solid[n] && !seen[n]) {
              seen[n] = 1;
              stack.push(n);
            }
          }
    }
    if (size > biggest) {
      biggest = size;
      biggestGrounded = grounded;
    }
    if (grounded) onGround += size;
  }
  // With the ground joining what stands on it, the main body is all that rests on the bottom, unless a floating piece is larger.
  const joined = !!opts.groundJoins && onGround >= biggest;
  const main = joined ? onGround : biggest;
  const bbox = voxels ? { min, max } : null;
  const boxVolume = bbox ? (max[0] - min[0] + 1) * (max[1] - min[1] + 1) * (max[2] - min[2] + 1) : 1;
  const a: Analysis = {
    voxels,
    density: voxels / boxVolume,
    fill: voxels / g.cells.length,
    bbox,
    grounded: ground > 0,
    mainPart: voxels ? main / voxels : 0,
    parts,
    colors,
    steps: r.steps,
    finished: r.finished,
    ms: r.ms,
    errors: [],
    warnings: [],
  };
  const pct = (v: number) => `${Math.round(v * 100)}%`;
  if (!voxels) a.errors.push('il modello è vuoto: nessun voxel visibile (i codici senza colore nella palette sono invisibili)');
  else {
    if (opts.grounded !== false && !a.grounded) a.errors.push(`non tocca terra: il voxel più basso è a z=${min[2]}, deve appoggiarsi a z=0`);
    else if (opts.grounded !== false && !biggestGrounded && !joined) a.errors.push('il corpo principale galleggia: la parte più grande non tocca z=0 (ciò che la regge è staccato)');
    if (a.mainPart < 0.92) a.errors.push(joined ? `pezzi staccati: ${pct(1 - a.mainPart)} dei voxel non poggia a terra né su ciò che vi poggia (${parts} pezzi)` : `pezzi staccati: ${pct(1 - a.mainPart)} dei voxel non è attaccato al corpo principale (${parts} pezzi)`);
    else if (parts > 1 && a.mainPart < 1) a.warnings.push(`${parts - 1} frammenti staccati (${pct(1 - a.mainPart)} dei voxel)`);
    if (a.fill > 0.8 && !hasTranslucent) a.errors.push(`riempie ${pct(a.fill)} della griglia: sembra un blocco, non una forma`);
    if (voxels < 12) a.errors.push(`troppo piccolo: solo ${voxels} voxel`);
    if (opts.minHeight && bbox && max[2] + 1 - base < opts.minHeight) a.errors.push(`troppo basso: alto ${max[2] + 1 - base} voxel, la sua classe chiede almeno ${opts.minHeight} (le cose simili hanno le stesse proporzioni)`);
    if (Object.keys(colors).length < 2) a.warnings.push('un solo colore: poca leggibilità, usa toni chiari e scuri');
    if (bbox && (min[0] === 0 || min[1] === 0 || max[0] === g.X - 1 || max[1] === g.Y - 1)) a.warnings.push('tocca i bordi laterali della griglia: forse è tagliato');
    if (bbox && max[2] === g.Z - 1) a.warnings.push('tocca il soffitto della griglia: forse è tagliato in alto');
  }
  if (!r.finished) a.errors.push(`non termina: dopo ${r.steps} passi riscrive ancora (metti "steps" ai nodi che crescono)`);
  const unused = Object.keys(palette).filter((k) => !palette[k].hidden && palette[k].color && !colors[k]);
  if (unused.length) a.warnings.push(`colori mai usati: ${unused.join(' ')}`);
  return a;
}

// The parts one lives in and what a structure contains (T338, ADR-0179): a small structure is not a large one drawn smaller.

/** What the walk found of the parts one lives in (`habitableParts` in src/kernel/forms.ts), as these checks read it. */
export interface PartsMeasured {
  rooms: Array<{ z: number; room: number; clear: number }>;
  doors: Array<{ width: number; height: number }>;
}

const tiles = (v: number, vpt: number) => (v / vpt).toFixed(2).replace('.', ',');

/**
 * A part one lives in under its least measure (`PARTS` in classes.ts, at the model's density): a door, a storey where one does
 * not stand, a building without a room where one stands. Each with the measure found and the one wanted, and what to do instead.
 */
export function partErrors(m: PartsMeasured, vpt: number): string[] {
  const p = partVoxels(vpt);
  const out: string[] = [];
  for (const d of m.doors)
    if (d.width < p.door.width || d.height < p.door.height) {
      out.push(`porta: ${d.width} × ${d.height} voxel (${tiles(d.width, vpt)} × ${tiles(d.height, vpt)} caselle), una porta è almeno ${p.door.width} × ${p.door.height} a ogni taglia`);
      break;
    }
  if (m.rooms.length) {
    const room = Math.max(...m.rooms.map((s) => s.room));
    const clear = Math.max(...m.rooms.map((s) => s.clear));
    if (clear < p.storey.clear) out.push(`piano: il soffitto più alto è a ${clear} voxel dal pavimento, ne servono ${p.storey.clear} per starci in piedi`);
    else if (room < p.room.side)
      out.push(
        `stanza: la più grande in cui si sta in piedi ha il lato di ${room} voxel (${tiles(room, vpt)} caselle), una stanza ne vuole almeno ${p.room.side} (${tiles(p.room.side, vpt)}) a ogni taglia: se l'area è piccola fai meno parti, non più piccole`,
      );
  }
  return out;
}

/** A room of the ground storey smaller than this, tiles² where a body's middle stands, is not one a way must reach (a closet, a gap between walls; T513). */
export const CLOSED_ROOM = 1;

/**
 * A room of the ground storey nobody gets into (T513): every room of at least `CLOSED_ROOM` tiles² must be reached on foot from the door
 * (`roomsReached` in src/kernel/interior.ts, the walk the storeys are measured on); a room behind a wall with no door in it, the stair in
 * it, is said with its size and what to do.
 */
export function closedRoomErrors(rooms: ReadonlyArray<{ area: number; reached: boolean }>): string[] {
  const shut = rooms.filter((r) => !r.reached && r.area >= CLOSED_ROOM);
  if (!shut.length) return [];
  return [
    `stanze: ${shut.length === 1 ? `una stanza a terra di ${sq(shut[0].area)} caselle² non si raggiunge` : `${shut.length} stanze a terra (${shut.map((r) => sq(r.area)).join(', ')} caselle²) non si raggiungono`} a piedi dalla porta: apri una porta (part-door) nella parete che la separa dalle altre`,
  ];
}

/** The ground storey's habitable floor as the walk from the door finds it (`habitableFloor` in src/kernel/forms.ts). */
export interface HabitableFloor {
  /** Covered floor on the ground storey reached on foot from the door, body half-width included (tiles²). */
  floor: number;
  /** How wide that floor is inside the walls: the shorter side of its box on rows and columns wider than a doorway (tiles). */
  side: number;
}

/**
 * A building one enters under the least habitable floor (`HABITABLE` in classes.ts, T700, T717, ADR-0374): less than `HABITABLE.floor`
 * tiles² of covered floor reached on foot from the door on the ground storey, or narrower than `HABITABLE.side` tiles inside the walls
 * (one voxel of tolerance on each side, as calibrated in `docs/design/taglia-minima-abitabile.md`). Applies to every building one enters,
 * dwelling or not (chapels, sheds, towers, storehouses).
 */
export function habitableErrors(m: HabitableFloor, vpt: number): string[] {
  if (!(vpt > 0)) return [];
  const floor = Number.isFinite(m.floor) ? Math.max(0, m.floor) : 0;
  const side = Number.isFinite(m.side) ? Math.max(0, m.side) : 0;
  // One voxel of tolerance on each side: a 3 × 3 room is 48 voxels at 16, 47 still passes.
  const leastSide = Math.max(0, HABITABLE.side - 1 / vpt);
  const leastFloor = Math.max(0, Math.sqrt(HABITABLE.floor) - 1 / vpt) ** 2;
  const scant = floor < leastFloor - 1e-9;
  const narrow = side < leastSide - 1e-9;
  if (!scant && !narrow) return [];
  if (scant || floor < HABITABLE.floor)
    return [
      `pavimento: ${sq(floor)} caselle² dalla porta (largo ${sq(side)} caselle), un edificio in cui si entra ne vuole almeno ${HABITABLE.floor}, larghe ${HABITABLE.side}: il corpo dell'edificio occupa la scatola, con muri sottili e la porta aperta sull'interno`,
    ];
  return [
    `pavimento: ${sq(floor)} caselle² dalla porta ma largo solo ${sq(side)} caselle, un edificio in cui si entra ne vuole almeno ${HABITABLE.floor}, larghe ${HABITABLE.side}: allarga il corpo dell'edificio dentro i muri, non un corridoio stretto`,
  ];
}

/** Whether a measured ground-storey floor passes `HABITABLE` at `vpt` (`habitableErrors` empty, T719, TM3). */
export const isHabitable = (m: HabitableFloor, vpt: number): boolean => habitableErrors(m, vpt).length === 0;

/** The covered floor of a storey as rooms, in tiles² (`storeyFloors` in src/kernel/interior.ts), as the dwelling's check reads it. */
export interface FloorMeasured {
  cellar: boolean;
  /** Tiles² of body centres of each room, the largest first. */
  rooms: number[];
}

const sq = (v: number) => v.toFixed(1).replace('.', ',');

/**
 * A dwelling of the class `building` drawn as a toy house (T572): its visible voxels' box under `SMALL_DWELLING` of the sides of the box it is
 * sculpted in (`X` × `Y`), the longer against the longer. What the Sculptor's checks send back, so a house of a small lot takes its lot.
 */
export function smallDwellingErrors(bbox: Analysis['bbox'], X: number, Y: number): string[] {
  if (!bbox) return [];
  const w = bbox.max[0] - bbox.min[0] + 1, d = bbox.max[1] - bbox.min[1] + 1;
  const [long, short] = [Math.max(w, d), Math.min(w, d)];
  const [boxLong, boxShort] = [Math.max(X, Y), Math.min(X, Y)];
  const want = [Math.ceil(SMALL_DWELLING.long * boxLong), Math.ceil(SMALL_DWELLING.short * boxShort)];
  if (long >= want[0] && short >= want[1]) return [];
  return [`impronta: la casa è ${w} × ${d} voxel nella scatola di ${X} × ${Y}, una casa di un lotto piccolo ne vuole almeno ${want[0]} × ${want[1]}: il corpo della casa occupa la scatola, non un casotto in mezzo al lotto`];
}

/**
 * A house of a small lot as it is shown (T572), from its `classFit` at the density `vpt` it is shown at: `narrow` under `SMALL_DWELLING` of its
 * class's sides (the check `smallDwellingErrors` would send it back), and the density that shows the same voxels with the footprint the check
 * wants (never under 4; the height grows with it): what an entry can say (`vpt`) until the regeneration sculpts it again.
 */
export function smallDwellingFit(fit: Pick<ClassFit, 'tiles' | 'box'>, vpt: number): { narrow: boolean; fit: number } {
  const voxels = [Math.round(fit.tiles[0] * vpt), Math.round(fit.tiles[1] * vpt)];
  const [long, short] = [Math.max(voxels[0], voxels[1]), Math.min(voxels[0], voxels[1])];
  const [L, S] = [Math.max(fit.box[0], fit.box[1]) * SMALL_DWELLING.long, Math.min(fit.box[0], fit.box[1]) * SMALL_DWELLING.short];
  const narrow = long < L * vpt - 1e-9 || short < S * vpt - 1e-9;
  return { narrow, fit: narrow ? Math.max(4, Math.min(vpt, Math.floor(Math.min(long / L, short / S)))) : vpt };
}

/**
 * A dwelling with too little floor (T413, ADR-0213): the ground storey and another storey under `DWELLING.floor` tiles² of covered floor
 * where a body stands, or a ground storey of one room. Each with the measure found and the one wanted, and what to do instead.
 */
export function dwellingErrors(floors: FloorMeasured[]): string[] {
  const storeys = floors.filter((f) => !f.cellar);
  const ground = storeys[0];
  if (!ground) return [];
  const area = (f: FloorMeasured) => f.rooms.reduce((s, r) => s + r, 0);
  const out: string[] = [];
  const wide = storeys.filter((f) => area(f) >= DWELLING.floor);
  if (area(ground) < DWELLING.floor || wide.length < DWELLING.storeys)
    out.push(
      `casa: pavimento coperto ${storeys.map((f) => sq(area(f))).join(' · ')} caselle² per piano, un'abitazione ne vuole almeno ${DWELLING.floor} al piano terra e a un altro piano: dai alla casa più del lotto (un corpo più largo e più profondo), non un giardino più grande`,
    );
  const rooms = ground.rooms.filter((r) => r >= DWELLING.room).length;
  if (rooms < DWELLING.groundRooms)
    out.push(
      `casa: il piano terra ha ${rooms === 1 ? 'una stanza sola' : `${rooms} stanze`} (${ground.rooms.map(sq).join(' · ') || '—'} caselle²), un'abitazione vuole a terra almeno ${DWELLING.groundRooms} stanze di ${sq(DWELLING.room)} caselle² o più, la sala e una stanza, divise da un muro con una porta`,
    );
  return out;
}

/** What a structure contains (T338): its parts, as many as the pieces of one letter that stand on their own. */
export interface Composition {
  voxels: number;
  /** Visible letters with at least `MIN_PART` voxels. */
  letters: number;
  /** Pieces of one letter (26-connected) with at least `MIN_PART` voxels: a window, a field, a post, a wall. */
  parts: number;
  /** The same, letter by letter. */
  byLetter: Record<string, number>;
}

/** The least piece that counts as a part: a post, a small window. */
export const MIN_PART = 8;

export function compositionOf(g: Grid3, palette: Record<string, PaletteEntry>): Composition {
  const vis = visibleCodes(g, palette);
  const XY = g.X * g.Y;
  const seen = new Uint8Array(g.cells.length);
  const byLetter: Record<string, number> = {};
  let voxels = 0;
  const stack: number[] = [];
  for (let i = 0; i < g.cells.length; i++) {
    const code = g.cells[i];
    if (!vis[code] || seen[i]) continue;
    let size = 0;
    seen[i] = 1;
    stack.push(i);
    while (stack.length) {
      const c = stack.pop()!;
      size++;
      const x = c % g.X, y = Math.floor(c / g.X) % g.Y, z = Math.floor(c / XY);
      for (let dz = -1; dz <= 1; dz++)
        for (let dy = -1; dy <= 1; dy++)
          for (let dx = -1; dx <= 1; dx++) {
            const nx = x + dx, ny = y + dy, nz = z + dz;
            if (nx < 0 || ny < 0 || nz < 0 || nx >= g.X || ny >= g.Y || nz >= g.Z) continue;
            const n = nx + ny * g.X + nz * XY;
            if (!seen[n] && g.cells[n] === code) {
              seen[n] = 1;
              stack.push(n);
            }
          }
    }
    voxels += size;
    if (size >= MIN_PART) {
      const ch = g.alphabet[code];
      byLetter[ch] = (byLetter[ch] ?? 0) + 1;
    }
  }
  const counts = Object.values(byLetter);
  return { voxels, letters: counts.length, parts: counts.reduce((a, b) => a + b, 0), byLetter };
}

/**
 * Whether a larger size contains more than a smaller one (T338): the same program at a larger area adds kinds of parts (fields, a
 * fence, a barn, a wall, towers: a letter more) or a quarter more parts, it does not draw the same parts bigger. The same building in a
 * larger box, by chance of its growth, has a seventh more or less (the skeleton: 92-105 parts at 100, 150 and 200 voxels): a quarter is
 * past chance. Undefined when it adds.
 */
export function varietyError(small: Composition, large: Composition, smallName: string, largeName: string): string | undefined {
  const want = Math.max(small.parts + 2, Math.ceil(small.parts * 1.25));
  if (large.letters > small.letters || large.parts >= want) return undefined;
  return `varietà: alla taglia ${largeName} ${large.letters} tipi di parti e ${large.parts} parti, alla ${smallName} ${small.letters} e ${small.parts}: in un'area più grande entra di più (annessi, recinti, campi, mura, torri: un tipo nuovo, o almeno ${want} parti), non lo stesso edificio più grande`;
}

/** How much of its class's box a model takes as it is shown (T428, ADR-0219). */
export interface ClassFit {
  /** Its visible voxels' box, in tiles at the density it is shown at. */
  tiles: Vec3;
  /** The box of its class at its size, in tiles (`tilesOf`). */
  box: [number, number, number];
  /** Its longest side over the class's longest, its height over the class's. */
  side: number;
  height: number;
  /** Under `share` of its class both in side and in height: drawn as small as a thing of a smaller class (a building as a piece of furniture). */
  small: boolean;
  /**
   * The density that shows the same voxels at its class's measure: its longest side or its height (the first to get there) as the class's,
   * never under 4 (`vptOf`); for one that is not small, the density it is shown at. What an entry can say (`vpt`, ADR-0049) to show a program
   * written too small at its class's measure.
   */
  fit: number;
}

/**
 * How much of its class's box a model takes as it is shown (T428, ADR-0219): its visible voxels at `vpt` voxels a tile against `box`, the box
 * of its class at its size in tiles. The Sculptor's checks want a class's least height (`minHeight`); what did not pass them (a program written
 * by hand, a universe installed from elsewhere) may be a building of 25 voxels at 20 a tile, 1.25 tiles on a lot of 4 × 4: here it is measured.
 */
export function classFit(g: Pick<Grid3, 'X' | 'Y' | 'Z' | 'cells' | 'alphabet'>, palette: Record<string, PaletteEntry>, vpt: number, box: readonly [number, number, number], share = 0.6): ClassFit {
  const vis = visibleCodes(g as Grid3, palette);
  const min = [Infinity, Infinity, Infinity], max = [-1, -1, -1];
  const XY = g.X * g.Y;
  for (let i = 0; i < g.cells.length; i++) {
    if (!vis[g.cells[i]]) continue;
    const p = [i % g.X, Math.floor(i / g.X) % g.Y, Math.floor(i / XY)];
    for (let a = 0; a < 3; a++) {
      if (p[a] < min[a]) min[a] = p[a];
      if (p[a] > max[a]) max[a] = p[a];
    }
  }
  const voxels = max[0] < 0 ? [0, 0, 0] : [0, 1, 2].map((a) => max[a] - min[a] + 1);
  const tiles = voxels.map((v) => v / vpt) as Vec3;
  const side = Math.max(tiles[0], tiles[1]) / Math.max(box[0], box[1]);
  const height = tiles[2] / box[2];
  const need = Math.max(Math.max(voxels[0], voxels[1]) / Math.max(box[0], box[1]), voxels[2] / box[2]);
  const small = side < share && height < share;
  const fit = small && need > 0 ? Math.min(vpt, Math.max(4, Math.ceil(need))) : vpt;
  return { tiles, box: [box[0], box[1], box[2]], side, height, small, fit };
}
