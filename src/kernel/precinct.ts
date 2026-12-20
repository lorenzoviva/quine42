// The precincts (T742, C20 of the chain of docs/design/catena-delle-scale.md § 4.7; ADR-0402): the large and special buildings of a world,
// neither a block nor a net. A precinct is a **voice of the library** (a data module's `precincts`), and the layer of the district it
// stands on is its own:
//
//   - its **footprint** in places (1 × 1 to 4 × 4) and what world it is for (`setting`), the words a region of the atlas says it with
//     (`names`: the region «Centro Commerciale Il Girasole» of neapolis is the shopping centre's);
//   - its **program** on the sheet of the district at its scale (the double mesh of districtsheet.ts: a cell a place, between two places the
//     cell of their border, where four meet the cell of their corner): what each place is (a part of the voice: a complex, a lot dressed by
//     the library, a yard, open land) and which places and borders its **inner seat** runs through (a track, a ring);
//   - its **inner seat**, laid with the primitive of the nets: a section of strips, flat at the precinct's level, through the places it
//     takes and across the borders between them, turning on a curve where it turns (the courses of the field of netseat.ts, `FieldStrand`);
//   - its **lots with their roles**, dressed by the library (a model by id, else a structure of the role, else nothing: the shortfall);
//   - its **premises** (a closed ring at least so long), and its **service** (what runs on the seat at the hours of the world: the horses of
//     a hippodrome, a function of the time of the world, as a line on a timetable).
//
// It is laid like a promise (ADR-0351): on the free land, reserved on the atlas, the first time a world with its setting composes with it;
// then all its places are composed together, from whichever is asked first, and each plan carries what lays it again (`PlanPrecinct`):
// what is written wins over what is computed.
//
// Pure: the voice, its sheet, the geometry of its seat and of its lots, the mark of a plan, the service. The kernel binds, composes and lays.

import type { FileMap } from './types';
import { letterAt, newSheet, put, runSheet, sheetProgramErrors, SHEET_LIMITS, type Sheet } from './sheet';
import { STRIPS, sectionErrors, sectionOf, sectionWidth, symmetric, type Strip, type StripKind } from './worldnet';
import type { FieldPart, FieldStrand, NetFront } from './netseat';
import { readRole, type Role } from './distributions';
import { hash32 } from './rng';
import type { Region } from './atlas';

// ---------------------------------------------------------------- the voice

/** What a place of a precinct is: a complex the kernel weaves, a lot the library dresses, a yard paved whole, land as it is. */
export const PRECINCT_PARTS = ['complex', 'lot', 'yard', 'open'] as const;
export type PrecinctPart = (typeof PRECINCT_PARTS)[number];

/** The letters the kernel prepares on the sheet of a precinct: a place, a border between two of its places, a corner where four meet, its edge, outside. */
export const PRECINCT_SHEET = 'PBCEX';

/**
 * The bounds of what a module says of its precincts (rule 7): voices a module, places a side, letters of a program, words a region says it
 * with, characters of a name and of a concept, horses (or whatever runs) of a service, its speed in tiles a second, its round in seconds.
 */
export const PRECINCT_LIMITS = { precincts: 8, side: 4, letters: 10, names: 6, name: 80, concept: 240, count: 12, speed: 12, every: 3600, strands: 24, points: 48, text: 6000, rides: 3 } as const;

/** The version of the mark a plan carries (`PlanPrecinct.v`). */
export const PRECINCT_MARK = 1;

/** The registry of the precincts bound in a world (`PrecinctBound`): which, where, on which region. Written only by the kernel. */
export const PRECINCTS_FILE = 'world/precincts.json';

/** The names of the nets of a precinct's seat in a place (the strands of `PlaceSeat`): `precinct.<id>.<ring>`. */
export const PRECINCT_NET = 'precinct.';

/** The colours the runners of a service wear where their model has a tint (the saddle cloths of the horses), one a runner in turn. */
export const SERVICE_TINTS = ['#b3261e', '#2f5fa7', '#2e7d4f', '#c9a227', '#6b3fa0', '#d0632a'] as const;

/** The salts of the draws of a precinct. */
export const PRECINCT_SALTS = { program: 7421, service: 7422, bind: 7423, rides: 7424 } as const;

/** A part of a precinct (`PrecinctSpec.places`): what a place left with its letter is. */
export interface PrecinctPlaceSpec {
  part: PrecinctPart;
  /** `complex`: the massing of the module of complexes of the setting it is woven from (its ground says its places: 1 a lot, 2 × 2 a block). */
  massing?: string;
  /** `lot`: the model of the library it wears, by id, where the library has it. */
  model?: string;
  /** `lot`: the role of the structure the library dresses it with where it has no such model. */
  role?: Role;
  /** `lot`: what the world calls what stands on it (the concept of its structure, in the world's language). */
  concept?: string;
  /**
   * `yard`: the terrain it is paved with (a code of the palette, ground one walks outdoors), else the world's path; `lot`: the terrain the
   * rest of the place is paved with (the grass of a hippodrome), else the land as it is.
   */
  tile?: string;
  /**
   * `yard`: how many vehicles of the world that move there are parked on it (the parking of a shopping centre), each by its weight, a
   * different one each, as a place where people live has them (T678); at most `PRECINCT_LIMITS.rides`. Absent, none.
   */
  rides?: number;
}

/** The inner seat of a precinct: the letters of the places and borders it runs through, its section, the radius of its curves. */
export interface PrecinctSeatSpec {
  letters: string;
  section: string | Strip[];
  /** Tiles of the radius of a curve where it turns inside a place; half a place at most (and the default). */
  radius?: number;
}

/** What runs on the seat of a precinct (the horses of a hippodrome): a module of the library, how many, how fast, every how long a race. */
export interface PrecinctService {
  module: string;
  count: number;
  /** Tiles a second. */
  speed: number;
  /** Seconds of the world from the start of a race to the next: it runs `laps` rounds, then they stand at the start. */
  every?: number;
  laps?: number;
}

/** What a precinct promises (the kernel proves it on its program): its seat a closed ring at least `length` tiles long, so many lots. */
export interface PrecinctPremises {
  ring?: boolean;
  length?: number;
  lots?: number;
}

/** A precinct as its module says it (`manifest.precincts[]`). */
export interface PrecinctSpec {
  id: string;
  /** What the world calls it, with its article: «l’ippodromo». */
  name: string;
  /** The name of its region on the map where it has none: «L’Ippodromo». */
  place: string;
  concept: string;
  /** The setting it is for (the complexes' module, the nets' premises): a world of another never lays it. */
  setting?: string;
  /** The words a region of the atlas says it with: such a region (nobody's, never seen) is where it stands. */
  names?: string[];
  footprint: [number, number];
  /** Its program on the sheet of a precinct (`precincts/<id>.xml` in the module's folder). */
  program: string;
  places: Record<string, PrecinctPlaceSpec>;
  seat?: PrecinctSeatSpec;
  premises?: PrecinctPremises;
  service?: PrecinctService;
  /** The environments its places say they are of, by id, the first the world has (its region's where it stands in one). */
  environments?: string[];
  tags?: string[];
}

/** A precinct as the kernel reads it from the files: its module, its program, its section read. */
export interface PrecinctVoice extends PrecinctSpec {
  module: string;
  xml: string;
  section?: readonly Strip[];
}

const ID_RE = /^[a-z0-9][a-z0-9-]{0,39}$/;
const PROGRAM_RE = /^precincts\/[a-z0-9][a-z0-9-]{0,39}\.xml$/;
const MODULE_RE = /^[a-z0-9][a-z0-9._-]{0,63}$/;
const MODEL_RE = /^[a-z0-9][a-z0-9-]{0,40}$/;
const isObj = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);
const whole = (v: unknown, lo: number, hi: number): v is number => typeof v === 'number' && Number.isInteger(v) && v >= lo && v <= hi;
const text = (v: unknown, max: number): v is string => typeof v === 'string' && !!v.trim() && v.length <= max;

/** The letters a program decides (every letter of its places, of its seat): never one the kernel prepares, nor the empty cell. */
function ownLetters(p: Record<string, unknown>): string[] {
  const out = new Set<string>(isObj(p.places) ? Object.keys(p.places) : []);
  const seat = isObj(p.seat) && typeof p.seat.letters === 'string' ? p.seat.letters : '';
  for (const l of seat) out.add(l);
  return [...out];
}

/**
 * Why a module's `precincts` are written badly (rule 2): the shape of every voice, in the words the Council reads. What its program does on
 * its sheet is the proof's (`provePrecinct`).
 */
export function precinctErrors(raw: unknown): string[] {
  if (!Array.isArray(raw) || !raw.length) return ['precincts deve essere una lista non vuota'];
  const out: string[] = [];
  if (raw.length > PRECINCT_LIMITS.precincts) out.push(`precincts: al più ${PRECINCT_LIMITS.precincts}`);
  const ids = new Set<string>();
  for (const p of raw) {
    if (!isObj(p) || typeof p.id !== 'string' || !ID_RE.test(p.id)) {
      out.push('un impianto senza un id semplice');
      continue;
    }
    const at = `impianto ${p.id}`;
    if (ids.has(p.id)) out.push(`${at}: id ripetuto`);
    ids.add(p.id);
    if (!text(p.name, PRECINCT_LIMITS.name)) out.push(`${at}: name, come il mondo lo chiama, al più ${PRECINCT_LIMITS.name} caratteri`);
    if (!text(p.place, PRECINCT_LIMITS.name)) out.push(`${at}: place, il nome della sua regione sulla carta, al più ${PRECINCT_LIMITS.name} caratteri`);
    if (!text(p.concept, PRECINCT_LIMITS.concept)) out.push(`${at}: concept, al più ${PRECINCT_LIMITS.concept} caratteri`);
    if (p.setting !== undefined && (typeof p.setting !== 'string' || !ID_RE.test(p.setting))) out.push(`${at}: setting, il nome semplice di un’ambientazione`);
    if (p.names !== undefined && (!Array.isArray(p.names) || p.names.length > PRECINCT_LIMITS.names || !p.names.every((n) => text(n, PRECINCT_LIMITS.name)))) out.push(`${at}: names, al più ${PRECINCT_LIMITS.names} parole con cui una regione lo dice`);
    const fp = p.footprint;
    if (!Array.isArray(fp) || fp.length !== 2 || !fp.every((n) => whole(n, 1, PRECINCT_LIMITS.side))) out.push(`${at}: footprint, [larghezza, altezza] in luoghi, da 1 a ${PRECINCT_LIMITS.side}`);
    if (typeof p.program !== 'string' || !PROGRAM_RE.test(p.program)) out.push(`${at}: program, precincts/<nome>.xml nella cartella del modulo`);
    if (!isObj(p.places) || !Object.keys(p.places).length) out.push(`${at}: places, la parte di ogni lettera che il programma lascia su un luogo`);
    else {
      const letters = Object.keys(p.places);
      if (letters.length > PRECINCT_LIMITS.letters) out.push(`${at}: places, al più ${PRECINCT_LIMITS.letters} lettere`);
      for (const l of letters) {
        const q = p.places[l];
        const where = `${at}: places.${l}`;
        if ([...l].length !== 1 || PRECINCT_SHEET.includes(l) || l === '.') out.push(`${where}: una lettera sola, non una che prepara il kernel (${PRECINCT_SHEET})`);
        if (!isObj(q) || !(PRECINCT_PARTS as readonly unknown[]).includes(q.part)) {
          out.push(`${where}: part uno tra ${PRECINCT_PARTS.join(', ')}`);
          continue;
        }
        if (q.part === 'complex' && (typeof q.massing !== 'string' || !ID_RE.test(q.massing))) out.push(`${where}: un complesso dice la massa (massing) del modulo dei complessi`);
        if (q.part === 'lot') {
          if (q.model !== undefined && (typeof q.model !== 'string' || !MODEL_RE.test(q.model))) out.push(`${where}: model, l’id di un modello della libreria`);
          if (q.role !== undefined && !readRole(q.role)) out.push(`${where}: role, un ruolo dell’asse chiuso`);
          if (!text(q.concept, PRECINCT_LIMITS.name)) out.push(`${where}: concept, come il mondo chiama ciò che sta sul lotto`);
          if (q.model === undefined && q.role === undefined) out.push(`${where}: un lotto dice il modello o il ruolo di ciò che ci sta`);
        }
        if ((q.part === 'yard' || q.part === 'lot') && q.tile !== undefined && (typeof q.tile !== 'string' || [...q.tile].length !== 1)) out.push(`${where}: tile, il codice di un terreno della tavolozza`);
        if (q.rides !== undefined && (q.part !== 'yard' || !whole(q.rides, 0, PRECINCT_LIMITS.rides))) out.push(`${where}: rides, i mezzi parcheggiati su un piazzale (yard), da 0 a ${PRECINCT_LIMITS.rides}`);
      }
    }
    if (p.seat !== undefined) {
      const s = p.seat;
      if (!isObj(s) || typeof s.letters !== 'string' || !s.letters || s.letters.length > PRECINCT_LIMITS.letters || [...s.letters].some((l) => PRECINCT_SHEET.includes(l))) out.push(`${at}: seat.letters, le lettere dei luoghi e dei confini per cui passa la sua sede`);
      else {
        for (const e of sectionErrors(s.section, `${at}: seat.section`)) out.push(e);
        const sec = sectionOf(s.section);
        if (sec && !symmetric(sec)) out.push(`${at}: seat.section, la sezione di una sede che gira si legge uguale dai due lati`);
        if (s.radius !== undefined && !whole(s.radius, 0, 9)) out.push(`${at}: seat.radius, le caselle del raggio di una curva, da 0 a 9`);
      }
    }
    if (p.premises !== undefined) {
      const q = p.premises;
      if (!isObj(q) || (q.ring !== undefined && typeof q.ring !== 'boolean') || (q.length !== undefined && !whole(q.length, 1, 1000)) || (q.lots !== undefined && !whole(q.lots, 0, 16))) out.push(`${at}: premises { ring, length, lots }`);
    }
    if (p.service !== undefined) {
      const v = p.service;
      if (!isObj(v) || typeof v.module !== 'string' || !MODULE_RE.test(v.module)) out.push(`${at}: service.module, l’id del modulo di ciò che corre`);
      else {
        if (!whole(v.count, 1, PRECINCT_LIMITS.count)) out.push(`${at}: service.count, da 1 a ${PRECINCT_LIMITS.count}`);
        if (typeof v.speed !== 'number' || !Number.isFinite(v.speed) || v.speed <= 0 || v.speed > PRECINCT_LIMITS.speed) out.push(`${at}: service.speed, caselle al secondo fino a ${PRECINCT_LIMITS.speed}`);
        if (v.every !== undefined && !whole(v.every, 10, PRECINCT_LIMITS.every)) out.push(`${at}: service.every, i secondi del mondo fra una corsa e l’altra (10-${PRECINCT_LIMITS.every})`);
        if (v.laps !== undefined && !whole(v.laps, 1, 9)) out.push(`${at}: service.laps, da 1 a 9`);
      }
      if (p.seat === undefined) out.push(`${at}: un servizio corre sulla sede, e l’impianto non ne ha`);
    }
    if (p.environments !== undefined && (!Array.isArray(p.environments) || p.environments.length > 8 || !p.environments.every((e) => typeof e === 'string' && /^[a-z0-9][a-z0-9_-]{0,39}$/i.test(e)))) out.push(`${at}: environments, al più otto id di ambienti`);
    if (p.tags !== undefined && (!Array.isArray(p.tags) || p.tags.length > 6 || !p.tags.every((t) => typeof t === 'string' && ID_RE.test(t)))) out.push(`${at}: tags, al più sei nomi semplici`);
    if (typeof p.program === 'string' && isObj(p.places)) {
      const own = ownLetters(p);
      if (own.length > SHEET_LIMITS.letters) out.push(`${at}: ${own.length} lettere sue, al più ${SHEET_LIMITS.letters}`);
    }
  }
  return out;
}

/**
 * The precincts of a world's files (the kernel's reading): every voice of every data module that holds (`precinctErrors`), with its program
 * read from the module's folder and checked as text (`sheetProgramErrors`); a voice whose program is missing or does not compile is left
 * out. In the order of the modules, then of the voices.
 */
export function readPrecincts(files: FileMap): PrecinctVoice[] {
  const out: PrecinctVoice[] = [];
  for (const path of Object.keys(files).sort()) {
    const m = /^modules\/([^/]+)\/manifest\.json$/.exec(path);
    // Only a manifest that says them is read (the world's other sixty are not parsed again at every change of its files).
    if (!m || !files[path].includes('"precincts"')) continue;
    let man: unknown;
    try {
      man = JSON.parse(files[path]);
    } catch {
      continue;
    }
    if (!isObj(man) || man.kind !== 'data' || man.precincts === undefined) continue;
    const list = Array.isArray(man.precincts) ? man.precincts : [];
    for (const raw of list.slice(0, PRECINCT_LIMITS.precincts)) {
      if (precinctErrors([raw]).length) continue;
      const p = raw as unknown as PrecinctSpec;
      const xml = files[`modules/${m[1]}/${p.program}`];
      if (xml === undefined || sheetProgramErrors(xml, ownLetters(raw as Record<string, unknown>), PRECINCT_SHEET).length) continue;
      const section = p.seat ? sectionOf(p.seat.section) : undefined;
      out.push({ ...p, module: String(man.id ?? m[1]), xml, ...(section ? { section } : {}) });
    }
  }
  return out;
}

// ---------------------------------------------------------------- the sheet

/**
 * The sheet of a precinct of `w × h` places: the double mesh (`(2w + 1) × (2h + 1)` cells; a place at odd coordinates, a border between two
 * places where one coordinate is odd, a corner where both are even), its edge `E` (the borders and the corners on the outside of the
 * footprint, whose other side is not the precinct's), the ring of the sheet around it `X`. A program decides the places, the borders between
 * two of them and the corners where four meet.
 */
export function precinctSheet(w: number, h: number): Sheet {
  const W = 2 * w, H = 2 * h;
  const s = newSheet(PRECINCT_SHEET, { x0: 0, y0: 0, x1: W, y1: H });
  for (let y = -1; y <= H + 1; y++)
    for (let x = -1; x <= W + 1; x++) {
      const out = x < 0 || y < 0 || x > W || y > H;
      const edge = !out && (x === 0 || y === 0 || x === W || y === H);
      const ox = x % 2 === 1 || x % 2 === -1, oy = y % 2 === 1 || y % 2 === -1;
      put(s, x, y, 0, out ? 'X' : edge ? 'E' : ox && oy ? 'P' : !ox && !oy ? 'C' : 'B');
    }
  return s;
}

/** What a program left on the sheet of a precinct: the letter of every cell of its mesh, row by row (`mesh[my][mx]`), and the try that held. */
export interface PrecinctRead {
  w: number;
  h: number;
  mesh: string[][];
  at: number;
}

/** The letter of the place (i, j) of a precinct. */
export const placeLetter = (r: PrecinctRead, i: number, j: number): string => r.mesh[2 * j + 1]?.[2 * i + 1] ?? '.';

/** The places of a precinct (top-left first, in rows) with their letters. */
export function precinctPlaces(r: Pick<PrecinctRead, 'w' | 'h' | 'mesh'>): Array<{ i: number; j: number; letter: string }> {
  const out: Array<{ i: number; j: number; letter: string }> = [];
  for (let j = 0; j < r.h; j++) for (let i = 0; i < r.w; i++) out.push({ i, j, letter: r.mesh[2 * j + 1][2 * i + 1] });
  return out;
}

/** The four directions of a place's sides, in the order of a seat's arms: east, south, west, north. */
const DIRS: ReadonlyArray<readonly [number, number]> = [[1, 0], [0, 1], [-1, 0], [0, -1]];

/** Whether the place (i, j) is on the seat. */
const onSeat = (r: PrecinctRead, v: Pick<PrecinctSpec, 'seat'>, i: number, j: number): boolean => !!v.seat && i >= 0 && j >= 0 && i < r.w && j < r.h && v.seat.letters.includes(placeLetter(r, i, j));

/**
 * The arms of the seat in the place (i, j) (east, south, west, north): toward a neighbour of the precinct on the seat, across a border the
 * program left with a letter of the seat. None where the place is not on it.
 */
export function seatArms(r: PrecinctRead, v: Pick<PrecinctSpec, 'seat'>, i: number, j: number): [boolean, boolean, boolean, boolean] {
  if (!onSeat(r, v, i, j)) return [false, false, false, false];
  return DIRS.map(([dx, dy]) => onSeat(r, v, i + dx, j + dy) && v.seat!.letters.includes(r.mesh[2 * j + 1 + dy][2 * i + 1 + dx])) as [boolean, boolean, boolean, boolean];
}

/**
 * What is wrong with a program's sheet once run (the kernel's checks, rule 2): every place with a letter of the voice; a complex on a square
 * of places as large as its massing's ground (`sideOf`: 1 for a lot, 2 for a block; undefined: the module has no such massing); the seat's
 * borders between two of its places; with `ring` every place of the seat on two arms and the seat one closed loop. Empty: it holds.
 */
export function readErrors(r: PrecinctRead, v: Pick<PrecinctSpec, 'places' | 'seat' | 'premises'>, sideOf: (massing: string) => number | undefined): string[] {
  const out: string[] = [];
  const places = precinctPlaces(r);
  for (const p of places) if (!v.places[p.letter]) out.push(`il luogo ${p.i},${p.j} resta "${p.letter}", che la voce non dice`);
  if (out.length) return out;
  // A complex on a square of its ground's side, whole.
  const seen = new Set<string>();
  for (const p of places) {
    const part = v.places[p.letter];
    if (part.part !== 'complex' || seen.has(`${p.i},${p.j}`)) continue;
    const n = sideOf(part.massing ?? '');
    if (!n) {
      out.push(`la massa ${part.massing} non c’è nel modulo dei complessi`);
      continue;
    }
    for (let dj = 0; dj < n; dj++)
      for (let di = 0; di < n; di++) {
        const i = p.i + di, j = p.j + dj;
        if (i >= r.w || j >= r.h || placeLetter(r, i, j) !== p.letter) out.push(`il complesso ${p.letter} da ${p.i},${p.j} non sta su ${n} × ${n} luoghi`);
        seen.add(`${i},${j}`);
      }
  }
  const all = places.filter((p) => v.places[p.letter].part === 'complex');
  if (all.length !== seen.size) out.push('un complesso non è un quadrato intero');
  if (!v.seat) return out;
  // A border of the seat lies between two places of the seat.
  for (let my = 1; my < 2 * r.h; my++)
    for (let mx = 1; mx < 2 * r.w; mx++) {
      if ((mx % 2) + (my % 2) !== 1 || !v.seat.letters.includes(r.mesh[my][mx])) continue;
      const [a, b] = mx % 2 === 0 ? [[mx / 2 - 1, (my - 1) / 2], [mx / 2, (my - 1) / 2]] : [[(mx - 1) / 2, my / 2 - 1], [(mx - 1) / 2, my / 2]];
      if (!onSeat(r, v, a[0], a[1]) || !onSeat(r, v, b[0], b[1])) out.push(`il confine ${mx},${my} della sede non sta fra due suoi luoghi`);
    }
  const seat = places.filter((p) => onSeat(r, v, p.i, p.j));
  if (!seat.length) out.push('la sede non passa per nessun luogo');
  if (v.premises?.ring && seat.length) {
    for (const p of seat) if (seatArms(r, v, p.i, p.j).filter(Boolean).length !== 2) out.push(`il luogo ${p.i},${p.j} della pista non ha due bracci: non è un anello`);
    if (!out.length && loopOf(r, v).length !== seat.length) out.push('la pista non è un anello solo');
  }
  return out;
}

/** The places of the seat in the order of its loop, from its first place (empty where it is not one loop). */
export function loopOf(r: PrecinctRead, v: Pick<PrecinctSpec, 'seat'>): Array<[number, number]> {
  const seat = precinctPlaces(r).filter((p) => onSeat(r, v, p.i, p.j));
  if (!seat.length) return [];
  const path: Array<[number, number]> = [[seat[0].i, seat[0].j]];
  let prev = -1;
  for (let guard = 0; guard < seat.length + 1; guard++) {
    const [i, j] = path[path.length - 1];
    const arms = seatArms(r, v, i, j);
    const d = [0, 1, 2, 3].find((k) => arms[k] && k !== (prev + 2) % 4);
    if (d === undefined) return [];
    const next: [number, number] = [i + DIRS[d][0], j + DIRS[d][1]];
    prev = d;
    if (next[0] === path[0][0] && next[1] === path[0][1]) return path;
    if (path.some(([a, b]) => a === next[0] && b === next[1])) return [];
    path.push(next);
  }
  return [];
}

/**
 * Runs the program of a precinct on its sheet, by steps (the chain's § 2.3, point 10): at the seed of the world, of the precinct's place
 * and of the salt, then at the next seeds, within the tries of a sheet; the first run that ends and holds (`readErrors`) is read. Undefined
 * with the reason of the first try where none holds: then the precinct is not laid (where coherence fails, the detail is not generated).
 */
export function runPrecinct(v: PrecinctVoice, seed: number, at: readonly [number, number], sideOf: (massing: string) => number | undefined): PrecinctRead | { why: string } {
  const [w, h] = v.footprint;
  let first = '';
  for (let k = 0; k < SHEET_LIMITS.tries; k++) {
    const s = precinctSheet(w, h);
    const why = runSheet(s, v.xml, hash32(seed, at[0], at[1], PRECINCT_SALTS.program, k));
    if (why) {
      first ||= why;
      continue;
    }
    const mesh: string[][] = [];
    for (let y = 0; y <= 2 * h; y++) {
      const row: string[] = [];
      for (let x = 0; x <= 2 * w; x++) row.push(letterAt(s, x, y, 0));
      mesh.push(row);
    }
    const read: PrecinctRead = { w, h, mesh, at: k };
    const errors = readErrors(read, v, sideOf);
    if (!errors.length) return read;
    first ||= errors[0];
  }
  return { why: first || 'il programma non regge' };
}

// ---------------------------------------------------------------- the inner seat: the courses through its places

/** A point of a course in tiles of a place (the first and the last may lie beyond a side). */
type Pt = { x: number; y: number };

/**
 * The centre line of the seat in the place (i, j), in its tiles: through the middle of the place along each arm; where it turns (two arms at
 * right angles) on an arc of `radius` about the corner between them; a junction of three or four arms meets in the middle; an end stops
 * there. Each piece a polyline; empty where the place is not on the seat.
 */
export function seatLines(r: PrecinctRead, v: Pick<PrecinctSpec, 'seat'>, i: number, j: number, S: number): Pt[][] {
  const arms = seatArms(r, v, i, j);
  const on = [0, 1, 2, 3].filter((k) => arms[k]);
  if (!on.length) return [];
  const c = S / 2, ext = 1;
  const end = (d: number): Pt => ({ x: c + (c + ext) * DIRS[d][0], y: c + (c + ext) * DIRS[d][1] });
  const R = Math.max(0, Math.min(c, v.seat?.radius ?? c));
  if (on.length === 2 && (on[1] - on[0]) % 2 === 0) return [[end(on[0]), end(on[1])]];
  if (on.length === 2 && R > 0) {
    const [a, b] = on;
    const da = DIRS[a], db = DIRS[b];
    const o = { x: c + R * (da[0] + db[0]), y: c + R * (da[1] + db[1]) };
    // From the point R along the first arm to the point R along the second, about the corner between them (the inside of the turn).
    const t0 = Math.atan2(-db[1], -db[0]), t1 = Math.atan2(-da[1], -da[0]);
    let dt = t1 - t0;
    while (dt > Math.PI) dt -= 2 * Math.PI;
    while (dt < -Math.PI) dt += 2 * Math.PI;
    const arc: Pt[] = [];
    const n = 12;
    for (let k = 0; k <= n; k++) {
      const t = t0 + (dt * k) / n;
      arc.push({ x: o.x + R * Math.cos(t), y: o.y + R * Math.sin(t) });
    }
    return [[end(a), ...arc, end(b)]];
  }
  return on.map((d) => [end(d), { x: c, y: c }]);
}

/** The rings of a symmetric section from the outside in: the strip of each and how wide the seat is down to it (the outer first). */
export function sectionRings(s: readonly Strip[]): Array<{ strip: StripKind; tile?: string; width: number }> {
  const out: Array<{ strip: StripKind; tile?: string; width: number }> = [];
  let width = sectionWidth(s);
  for (let k = 0; k < Math.ceil(s.length / 2); k++) {
    out.push({ strip: s[k].strip, ...(s[k].tile !== undefined ? { tile: s[k].tile } : {}), width: k === Math.floor(s.length / 2) && s.length % 2 ? s[k].width : width });
    width -= 2 * s[k].width;
  }
  return out;
}

/**
 * The seat of a precinct on the place (i, j) as the courses of the field of netseat.ts (`FieldPart`): a course a ring of its section and a
 * piece of its centre line, flat at `level`, the outer ring first (the inner ones are laid over it); a front on every side it crosses, as
 * wide as each ring, at the middle of the side (the same tiles for the two places of a border). Net names `precinct.<id>.<ring>`. None where
 * the place is not on the seat.
 */
export function seatField(r: PrecinctRead, v: Pick<PrecinctVoice, 'id' | 'seat' | 'section'>, i: number, j: number, S: number, level: number): FieldPart | undefined {
  if (!v.seat || !v.section) return undefined;
  const lines = seatLines(r, v, i, j, S);
  if (!lines.length) return undefined;
  const arms = seatArms(r, v, i, j);
  const rings = sectionRings(v.section);
  const strands: FieldStrand[] = [];
  const fronts: NetFront[] = [];
  rings.forEach((ring, k) => {
    const net = `${PRECINCT_NET}${v.id}.${k}`;
    for (const line of lines) strands.push({ net, strip: ring.strip, ...(ring.tile !== undefined ? { tile: ring.tile } : {}), points: line.map((p) => ({ x: p.x, y: p.y, level, width: ring.width })) });
    // The sides it crosses (west, east, north, south in a front's order), at their middle.
    const at = Math.round(S / 2 - ring.width / 2);
    const sides: Array<[number, boolean]> = [[0, arms[2]], [1, arms[0]], [2, arms[3]], [3, arms[1]]];
    for (const [side, crossed] of sides) if (crossed) fronts.push({ net, side: side as NetFront['side'], at, width: ring.width, level, along: false });
  });
  return { fronts, strands };
}

/**
 * The centre line of the whole seat in the world's tiles, around its loop (closed: the last point is the first), from the middle of its first
 * place: what runs on it follows it. Empty where the seat is not one loop. `at` the precinct's top-left place.
 */
export function ringPath(r: PrecinctRead, v: Pick<PrecinctSpec, 'seat'>, S: number, at: readonly [number, number]): Pt[] {
  const loop = loopOf(r, v);
  if (!loop.length) return [];
  const out: Pt[] = [];
  const push = (p: Pt) => {
    const last = out[out.length - 1];
    if (!last || Math.hypot(last.x - p.x, last.y - p.y) > 1e-6) out.push(p);
  };
  loop.forEach(([i, j], k) => {
    const [pi, pj] = loop[(k + loop.length - 1) % loop.length];
    const from = DIRS.findIndex(([dx, dy]) => pi === i + dx && pj === j + dy);
    const first = seatArms(r, v, i, j).indexOf(true);
    const line = seatLines(r, v, i, j, S)[0] ?? [];
    // In the order of the loop: a piece runs from its first arm to its second, so it is turned where the loop comes in by the second.
    const inner = line.slice(1, -1);
    const pts = from === first ? inner : [...inner].reverse();
    // Where it goes straight on, the middle of the place.
    const body = pts.length ? pts : [{ x: S / 2, y: S / 2 }];
    for (const p of body) push({ x: (at[0] + i) * S + p.x, y: (at[1] + j) * S + p.y });
  });
  if (out.length) out.push({ ...out[0] });
  return out;
}

/** The length of a polyline, in tiles. */
export function pathLength(path: readonly Pt[]): number {
  let n = 0;
  for (let k = 1; k < path.length; k++) n += Math.hypot(path[k].x - path[k - 1].x, path[k].y - path[k - 1].y);
  return n;
}

/** The point of a polyline at `s` tiles from its first along it, and the heading there (radians, as a yaw). */
export function pointAt(path: readonly Pt[], s: number): { x: number; y: number; heading: number } {
  const L = pathLength(path);
  if (!path.length) return { x: 0, y: 0, heading: 0 };
  let left = L > 0 ? ((s % L) + L) % L : 0;
  for (let k = 1; k < path.length; k++) {
    const a = path[k - 1], b = path[k];
    const d = Math.hypot(b.x - a.x, b.y - a.y);
    if (left <= d || k === path.length - 1) {
      const u = d ? Math.min(1, left / d) : 0;
      return { x: a.x + u * (b.x - a.x), y: a.y + u * (b.y - a.y), heading: Math.atan2(b.y - a.y, b.x - a.x) };
    }
    left -= d;
  }
  return { ...path[0], heading: 0 };
}

// ---------------------------------------------------------------- the lots

/** A lot of a place of a precinct, in its tiles (inclusive), and the side its front looks toward (east, south, west, north): its seat. */
export interface PrecinctLot {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
  facing: 0 | 1 | 2 | 3;
}

/**
 * The lot of a place of a precinct (the kernel's rule): the largest rectangle of tiles the seat leaves, a tile from it and from the border
 * of the place (who walks reaches its front, rule 10), at most `most` tiles a side; of two alike the one away from the middle of the
 * precinct (`away`, a direction from the place toward the outside, or none). Its front looks toward the seat where the seat is beside it,
 * else toward the middle of the place. Undefined where no rectangle of `least` tiles a side at least is left.
 */
export function lotOf(S: number, held: ReadonlySet<number>, away: readonly [number, number], least = 3, most = 16): PrecinctLot | undefined {
  const free = (c: number, r: number): boolean => {
    if (c < 1 || r < 1 || c > S - 2 || r > S - 2) return false;
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if (held.has((r + dy) * S + c + dx)) return false;
    return true;
  };
  let best: { x0: number; y0: number; x1: number; y1: number; area: number; out: number } | undefined;
  const heights = new Array<number>(S).fill(0);
  for (let r = 0; r < S; r++) {
    for (let c = 0; c < S; c++) heights[c] = free(c, r) ? heights[c] + 1 : 0;
    for (let c0 = 0; c0 < S; c0++) {
      let hmin = Infinity;
      for (let c1 = c0; c1 < S && c1 - c0 < most; c1++) {
        hmin = Math.min(hmin, heights[c1]);
        if (hmin <= 0) break;
        const hh = Math.min(hmin, most);
        const w = c1 - c0 + 1;
        if (w < least || hh < least) continue;
        const area = w * hh;
        const x0 = c0, x1 = c1, y1 = r, y0 = r - hh + 1;
        const out = ((x0 + x1) / 2 - S / 2) * away[0] + ((y0 + y1) / 2 - S / 2) * away[1];
        if (!best || area > best.area || (area === best.area && out > best.out + 1e-9)) best = { x0, y0, x1, y1, area, out };
      }
    }
  }
  if (!best) return undefined;
  // Its front: toward the side of it the seat is nearest to.
  const dist = (c: number, r: number) => {
    let d = Infinity;
    for (const i of held) d = Math.min(d, Math.abs((i % S) - c) + Math.abs(Math.floor(i / S) - r));
    return d;
  };
  const mx = (best.x0 + best.x1) / 2, my = (best.y0 + best.y1) / 2;
  const sides: Array<[0 | 1 | 2 | 3, number]> = [[0, dist(best.x1 + 2, Math.round(my))], [1, dist(Math.round(mx), best.y1 + 2)], [2, dist(best.x0 - 2, Math.round(my))], [3, dist(Math.round(mx), best.y0 - 2)]];
  const facing = held.size ? sides.sort((a, b) => a[1] - b[1] || a[0] - b[0])[0][0] : my < S / 2 ? 1 : 3;
  return { x0: best.x0, y0: best.y0, x1: best.x1, y1: best.y1, facing };
}

/** The yaw that turns a model's front (its `+y` side, as `lotsOf` turns a structure toward a door on the lot's last row) toward a side. */
export const facingYaw = (facing: 0 | 1 | 2 | 3): number => (facing === 1 ? 0 : facing === 3 ? Math.PI : facing === 0 ? Math.PI / 2 : -Math.PI / 2);

// ---------------------------------------------------------------- the mark of a plan

/**
 * The mark of a precinct in the plan of one of its places (`ChunkPlan.precinct`): which precinct, its top-left place, the letter of the
 * place; the courses of its seat on it as texts (`strandText`) with their fronts, the lot and its level and the quarter turns of what stands
 * on it, the code of the yard. Written only by the kernel, once, when the precinct is composed; the place is laid again from it, whatever
 * the library or the voice says since.
 */
export interface PlanPrecinct {
  v: number;
  id: string;
  at: [number, number];
  part: string;
  strands?: string[];
  fronts?: string[];
  lot?: [number, number, number, number];
  /** Quarter turns of what stands on the lot: 0 its front toward `+y`. */
  turn?: number;
  /** The level its seat and its lot lie flat at. */
  level?: number;
  yard?: string;
  /** The sides of the place inside the precinct (a mask: 1 west, 2 east, 4 north, 8 south): a yard is paved on them too, the two places of such a border both its. */
  inner?: number;
}

const num = (v: number): string => (Number.isInteger(v) ? String(v) : v.toFixed(2));
const NET_RE = /^precinct\.[a-z0-9][a-z0-9-]{0,39}\.\d$/;

/** A course as a text: `net;strip;tile;x,y,level,width;…` (the tile a code point, empty where none). */
export const strandText = (s: FieldStrand): string => [s.net, s.strip, s.tile ? String(s.tile.codePointAt(0)) : '', ...s.points.map((p) => [num(p.x), num(p.y), p.level, num(p.width)].join(','))].join(';');

/** A course read from its text without trusting it (rule 7): undefined where it does not read. */
export function readStrandText(t: unknown, S: number): FieldStrand | undefined {
  if (typeof t !== 'string' || t.length > PRECINCT_LIMITS.text) return undefined;
  const f = t.split(';');
  if (f.length < 5 || f.length - 3 > PRECINCT_LIMITS.points) return undefined;
  const [net, strip, tile] = f;
  if (!NET_RE.test(net) || !(STRIPS as readonly string[]).includes(strip)) return undefined;
  const cp = tile ? Number(tile) : undefined;
  if (tile && !(Number.isInteger(cp) && cp! >= 1 && cp! <= 0x10ffff)) return undefined;
  const points: FieldStrand['points'] = [];
  for (const part of f.slice(3)) {
    const n = part.split(',').map(Number);
    if (n.length !== 4 || n.some((x) => !Number.isFinite(x)) || Math.abs(n[0]) > 2 * S || Math.abs(n[1]) > 2 * S || !Number.isInteger(n[2]) || n[2] < -256 || n[2] > 512 || n[3] <= 0 || n[3] > 2 * S) return undefined;
    points.push({ x: n[0], y: n[1], level: n[2], width: n[3] });
  }
  return { net, strip: strip as StripKind, ...(cp !== undefined ? { tile: String.fromCodePoint(cp) } : {}), points };
}

/** A front as a text: `net;side;at;width;level`. */
export const frontText = (f: NetFront): string => [f.net, f.side, f.at, f.width, f.level].join(';');

/** A front read from its text without trusting it. */
export function readFrontText(t: unknown, S: number): NetFront | undefined {
  if (typeof t !== 'string' || t.length > 200) return undefined;
  const f = t.split(';');
  if (f.length !== 5 || !NET_RE.test(f[0])) return undefined;
  const [side, at, width, level] = f.slice(1).map(Number);
  if (![0, 1, 2, 3].includes(side) || !whole(at, 0, S - 1) || !whole(width, 1, S) || !whole(level, -256, 512)) return undefined;
  return { net: f[0], side: side as NetFront['side'], at, width, level, along: false };
}

/** The mark of a precinct read from a plan without trusting it (rule 7): its fields within their bounds, else none. */
export function readPlanPrecinct(raw: unknown, S: number): PlanPrecinct | undefined {
  if (!isObj(raw)) return undefined;
  const { v, id, at, part, strands, fronts, lot, turn, level, yard } = raw;
  if (!whole(v, 1, 99) || typeof id !== 'string' || !ID_RE.test(id) || !Array.isArray(at) || at.length !== 2 || !at.every((n) => whole(n, -1_000_000, 1_000_000))) return undefined;
  if (typeof part !== 'string' || [...part].length !== 1) return undefined;
  const out: PlanPrecinct = { v, id, at: [at[0] as number, at[1] as number], part };
  if (Array.isArray(strands)) {
    const good = strands.slice(0, PRECINCT_LIMITS.strands).filter((t) => readStrandText(t, S) !== undefined) as string[];
    if (good.length) out.strands = good;
  }
  if (Array.isArray(fronts)) {
    const good = fronts.slice(0, PRECINCT_LIMITS.strands).filter((t) => readFrontText(t, S) !== undefined) as string[];
    if (good.length) out.fronts = good;
  }
  if (Array.isArray(lot) && lot.length === 4 && lot.every((n) => whole(n, 0, S - 1)) && lot[0] <= lot[2] && lot[1] <= lot[3]) out.lot = [lot[0], lot[1], lot[2], lot[3]] as PlanPrecinct['lot'];
  if (whole(turn, 0, 3)) out.turn = turn;
  if (whole(level, -256, 512)) out.level = level;
  if (typeof yard === 'string' && [...yard].length === 1) out.yard = yard;
  if (whole(raw.inner, 1, 15)) out.inner = raw.inner;
  return out;
}

/** The courses of a mark as netseat.ts lays them (`placeSeat`'s `fields`): none where it has none. */
export function markField(mark: PlanPrecinct, S: number): FieldPart | undefined {
  const strands = (mark.strands ?? []).map((t) => readStrandText(t, S)).filter((s): s is FieldStrand => !!s);
  if (!strands.length) return undefined;
  return { strands, fronts: (mark.fronts ?? []).map((t) => readFrontText(t, S)).filter((f): f is NetFront => !!f) };
}

// ---------------------------------------------------------------- the binding

/** A precinct bound in a world (`world/precincts.json`): which voice, its top-left place, the region it stands on. */
export interface PrecinctBound {
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
  region: string;
}

/** The registry read without trusting it (rule 7): the entries that hold, one a voice. */
export function readBound(files: FileMap): PrecinctBound[] {
  let raw: unknown;
  try {
    raw = JSON.parse(files[PRECINCTS_FILE] ?? '[]');
  } catch {
    return [];
  }
  const list = isObj(raw) && Array.isArray(raw.precincts) ? raw.precincts : Array.isArray(raw) ? raw : [];
  const out: PrecinctBound[] = [];
  for (const e of list.slice(0, 64)) {
    if (!isObj(e) || typeof e.id !== 'string' || !ID_RE.test(e.id) || out.some((o) => o.id === e.id)) continue;
    if (!whole(e.x, -100_000, 100_000) || !whole(e.y, -100_000, 100_000) || !whole(e.w, 1, PRECINCT_LIMITS.side) || !whole(e.h, 1, PRECINCT_LIMITS.side) || typeof e.region !== 'string' || !e.region) continue;
    out.push({ id: e.id, x: e.x, y: e.y, w: e.w, h: e.h, region: e.region.slice(0, 80) });
  }
  return out;
}

/** The registry as the kernel writes it. */
export const writeBound = (list: readonly PrecinctBound[]): string => JSON.stringify({ precincts: list }, null, 1) + '\n';

/** Whether a place is one of a bound precinct's. */
export const inBound = (b: Pick<PrecinctBound, 'x' | 'y' | 'w' | 'h'>, cx: number, cy: number): boolean => cx >= b.x && cy >= b.y && cx < b.x + b.w && cy < b.y + b.h;

/** A name as the comparisons read it: lower case, no accents, the apostrophes as spaces. */
const plain = (s: string): string => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/[’'`]/g, ' ').replace(/\s+/g, ' ').trim();

/** Whether a region of the atlas says a precinct: its name holds one of the voice's words. */
export function regionSays(region: Pick<Region, 'name'>, v: Pick<PrecinctSpec, 'names'>): boolean {
  const name = ` ${plain(region.name)} `;
  return (v.names ?? []).some((n) => !!plain(n) && name.includes(` ${plain(n)} `));
}

/** The top-left place of a precinct in a region: its footprint about the region's centre, inside the region; undefined where it does not fit. */
export function footprintIn(region: Pick<Region, 'center' | 'radius'>, v: Pick<PrecinctSpec, 'footprint'>): [number, number] | undefined {
  const [w, h] = v.footprint;
  const side = 2 * region.radius + 1;
  if (w > side || h > side) return undefined;
  return [region.center[0] - Math.floor((w - 1) / 2), region.center[1] - Math.floor((h - 1) / 2)];
}

/** Every top-left place of a precinct whose footprint is inside a region, the one about its centre first, then the nearer to it (ties by row, then column). */
export function footprintsIn(region: Pick<Region, 'center' | 'radius'>, v: Pick<PrecinctSpec, 'footprint'>): Array<[number, number]> {
  const first = footprintIn(region, v);
  if (!first) return [];
  const [w, h] = v.footprint;
  const out: Array<[number, number]> = [];
  for (let y = region.center[1] - region.radius; y + h - 1 <= region.center[1] + region.radius; y++)
    for (let x = region.center[0] - region.radius; x + w - 1 <= region.center[0] + region.radius; x++) out.push([x, y]);
  const d = (o: [number, number]) => Math.max(Math.abs(o[0] - first[0]), Math.abs(o[1] - first[1]));
  return out.sort((a, b) => d(a) - d(b) || a[1] - b[1] || a[0] - b[0]);
}

// ---------------------------------------------------------------- the service

/**
 * Where the `count` runners of a service are at the time `t` of the world (seconds) on a closed path: a race every `every` seconds of `laps`
 * rounds at `speed`, each in a lane of its own across the strip they run on (`width` tiles: the lanes spread within it, half a tile from
 * its edges) and a little apart along it, faster or slower by a share of the seed; between two races they stand at the start. A function of
 * the time only: the same on every machine.
 */
export function servicePoints(path: readonly Pt[], o: { count: number; speed: number; every?: number; laps?: number; width?: number; seed: number }, t: number): Array<{ x: number; y: number; yaw: number; running: boolean }> {
  const L = pathLength(path);
  if (L <= 0 || !Number.isFinite(t)) return [];
  const laps = o.laps ?? 2;
  const every = Math.max(o.every ?? Math.ceil((laps * L) / o.speed) + 30, Math.ceil((laps * L) / (o.speed * 0.8)) + 5);
  const race = ((t % every) + every) % every;
  const out: Array<{ x: number; y: number; yaw: number; running: boolean }> = [];
  for (let k = 0; k < o.count; k++) {
    const pace = 0.85 + (hash32(o.seed, k, PRECINCT_SALTS.service) % 1000) / 1000 * 0.15;
    const run = race * o.speed * pace;
    const running = run < laps * L;
    const s = running ? run : 0;
    const p = pointAt(path, s - k * 0.6);
    const half = Math.max(0, (o.width ?? 3) / 2 - 0.5);
    const lane = o.count > 1 ? -half + (2 * half * k) / (o.count - 1) : 0;
    const nx = -Math.sin(p.heading), ny = Math.cos(p.heading);
    // A model's front is its `+y` side at yaw 0 and looks east at a quarter turn (as `lotsOf` turns a structure): front(yaw) = (sin, cos).
    out.push({ x: p.x + nx * lane, y: p.y + ny * lane, yaw: Math.PI / 2 - p.heading, running });
  }
  return out;
}

// ---------------------------------------------------------------- the proof

/**
 * The proof of a voice (rule 2): its program run on the sheet at `seeds` seeds holds at each (`runPrecinct`), its seat a ring as long as the
 * premises say, its lots as many. Every reason, in the words the Council reads; empty, it holds. `sideOf` the side in places of a massing of
 * its setting's module.
 */
export function provePrecinct(v: PrecinctVoice, sideOf: (massing: string) => number | undefined, S = 18, seeds = 6): string[] {
  const out: string[] = [];
  for (let k = 0; k < seeds; k++) {
    const r = runPrecinct(v, 1009 + 7 * k, [0, 0], sideOf);
    if ('why' in r) {
      out.push(`al seme ${k}: ${r.why}`);
      continue;
    }
    if (v.premises?.length && v.seat) {
      const L = pathLength(ringPath(r, v, S, [0, 0]));
      if (L < v.premises.length) out.push(`al seme ${k}: la pista è lunga ${Math.round(L)} caselle, ne promette ${v.premises.length}`);
    }
    if (v.premises?.lots !== undefined) {
      const lots = precinctPlaces(r).filter((p) => v.places[p.letter].part === 'lot').length;
      if (lots < v.premises.lots) out.push(`al seme ${k}: ${lots} lotti, ne promette ${v.premises.lots}`);
    }
  }
  return out;
}

// ---------------------------------------------------------------- what the kernel lays with

/** A signature of the nets with nothing on it: what `placeSeat` reads a place through where only a precinct's seat is on it. */
export const NO_SIGN: { sides: [string, string, string, string]; corners: [string, string, string, string] } = { sides: ['', '', '', ''], corners: ['', '', '', ''] };

/** The quarter turns of what stands on a lot by the side its front looks toward (east, south, west, north): 0 its `+y`. */
export const FACING_TURN = [1, 0, 3, 2] as const;

/**
 * The signature of the nets of a place of a precinct with the sides and the corners inside it cleared (west, east, north, south; north-west,
 * north-east, south-west, south-east): the borders between two of its places are the precinct's, and no seat of the world is laid on them.
 */
export function innerCleared<T extends { sides: [string, string, string, string]; corners: [string, string, string, string] }>(n: T, i: number, j: number, w: number, h: number): T {
  const west = i > 0, east = i < w - 1, north = j > 0, south = j < h - 1;
  const sides = n.sides.map((t, k) => ([west, east, north, south][k] ? '' : t)) as T['sides'];
  const corners = n.corners.map((t, k) => ([west && north, east && north, west && south, east && south][k] ? '' : t)) as T['corners'];
  return { ...n, sides, corners };
}

/** The tiles of a lot of a place (row × size + column) and the ring of tiles around it inside the place, its edge one walks (rule 10). */
export function lotCells(lot: readonly [number, number, number, number], S: number): { reserved: Set<number>; apron: Set<number> } {
  const reserved = new Set<number>(), apron = new Set<number>();
  const [x0, y0, x1, y1] = lot;
  for (let r = Math.max(0, y0 - 1); r <= Math.min(S - 1, y1 + 1); r++)
    for (let c = Math.max(0, x0 - 1); c <= Math.min(S - 1, x1 + 1); c++) (c >= x0 && c <= x1 && r >= y0 && r <= y1 ? reserved : apron).add(r * S + c);
  return { reserved, apron };
}
