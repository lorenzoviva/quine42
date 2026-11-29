// The buildings of the fifth trial (T568) and what is chosen once for each of them (the author's point 1: «le scelte si fanno una volta per
// edificio»). The massing draws a typology for every building before the wave (masse.ts, the layer of the buildings); here is what a
// typology is — the style, the palette, the kind of window, its size and where it sits in the storey, the rhythm of the bays (how many
// windows a bay), which storeys have balconies, the string courses, the cornice, the plinth, the ground storey (shops, a dwelling, pilotis),
// the roof when it is not a terrace (pitched or hipped, its slope, dormers, chimneys), the timber frame of a medieval house, the texture of
// the wall — and what the kernel makes of it before the wave: the masks of every bay (`cellMasks`), the map from the massing. The tiles take
// only the variants the building allows: never a passage toward another building (the party wall), a shop door on every bay of a shop's
// ground storey on the street, the door at the top of an outdoor stair, a garden's fence on the street and only there.

import type { BrickSet, Face, Pattern } from '../grande/facce';
import { rolesOf } from '../grande/via-a';
import { numberedSymbol } from '../../../src/mj/symbols';
import type { PaletteEntry } from '../../../src/mj/engine';
import { ALPHABET as STRUCTURE_ALPHABET, C, GROUND, OWN, STRUCTURE } from './tasselli';
import { typologyOf, type Draw, type Ground, type Massing, type MassingSpec, type Setting } from './masse';

// ---------------------------------------------------------------- typologies

export type WindowKind = 'persiane' | 'cornice' | 'nastro' | 'vetrata' | 'piccola' | 'bifora' | 'arco' | 'oblo';

export interface Palette {
  wall: string;
  /** The plinth, the rustication, the second wall of a style. */
  wall2: string;
  /** String courses, cornices, the caps of the parapets. */
  trim: string;
  frame: string;
  shutter: string;
  /** The roof tiles, two shades (one row and the next). */
  roof: string;
  roof2: string;
  terrace: string;
  core: string;
  slab: string;
  /** The timber frame of a medieval house, the brise-soleil of a tower, the panels of the case popolari. */
  accent: string;
  sign: string;
}

export interface Typology {
  id: string;
  /** In the world's language: what one sees. */
  name: string;
  style: string;
  palette: Palette;
  window: WindowKind;
  /** Windows a bay: 1 in the middle, 2 at a quarter and three quarters, 0.5 every other bay (the middle of a pair). */
  pitch: 1 | 2 | 0.5;
  /** Sill and height of a window above the storey's floor, its width (voxels, a storey 32). */
  sill: number;
  height: number;
  width: number;
  balconies: 'none' | 'nobile' | 'all' | 'top';
  courses: boolean;
  cornice: 'cornicione' | 'semplice' | 'gronda' | 'none';
  plinth: 'piperno' | 'bugnato' | 'pietra' | 'none';
  ground: 'botteghe' | 'residenza' | 'pilotis';
  roof: 'falde' | 'padiglione';
  /** The roof's rise for a voxel inward: 1 (45°, a medieval roof) or 0.5 (the low roofs of the south). */
  slope: 1 | 0.5;
  dormers: boolean;
  chimneys: number;
  timber: boolean;
  texture: 'liscio' | 'pietra' | 'mattoni' | 'cemento';
  signs: boolean;
}

const P = (p: Partial<Palette> & Pick<Palette, 'wall' | 'trim' | 'roof'>): Palette => ({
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

const BASE: Omit<Typology, 'id' | 'name' | 'style' | 'palette' | 'window'> = {
  pitch: 1, sill: 8, height: 14, width: 10, balconies: 'none', courses: true, cornice: 'semplice', plinth: 'none', ground: 'residenza', roof: 'padiglione', slope: 0.5, dormers: false, chimneys: 1, timber: false, texture: 'liscio', signs: false,
};

/** The typologies of neapolis: T543's palazzine in four palettes and windows, the case popolari, and the brutalist villetta and tower. */
export const NEAPOLIS: Typology[] = [
  { ...BASE, id: 'palazzina-ocra', name: 'palazzina d’intonaco ocra, persiane verdi, balconi al piano nobile, botteghe', style: 'palazzina', window: 'persiane', balconies: 'nobile', cornice: 'cornicione', plinth: 'piperno', ground: 'botteghe', signs: true, palette: P({ wall: 'd9a54a', wall2: '6e6a64', trim: 'e6cf96', roof: 'c0683e', roof2: 'a85a36', shutter: '2a6b34', core: 'c9a86a' }) },
  { ...BASE, id: 'palazzina-rosa', name: 'palazzina rosa, finestre incorniciate, un balcone a ogni piano', style: 'palazzina', window: 'cornice', balconies: 'all', cornice: 'cornicione', plinth: 'bugnato', palette: P({ wall: 'e6a8a0', wall2: 'd49488', trim: 'f3ece0', roof: 'c0683e', roof2: 'a85a36', shutter: '3a5a40', frame: '3a2a20', core: 'd49488' }) },
  { ...BASE, id: 'palazzina-gialla', name: 'palazzina gialla, due finestre a campata con le persiane, botteghe', style: 'palazzina', window: 'persiane', pitch: 2, width: 8, balconies: 'top', cornice: 'cornicione', plinth: 'piperno', ground: 'botteghe', signs: true, palette: P({ wall: 'e8c35a', wall2: '6e6a64', trim: 'f0e6cc', roof: 'c0683e', roof2: 'a85a36', shutter: '6b4a2e', core: 'd8b04a' }) },
  { ...BASE, id: 'palazzina-tufo', name: 'palazzina di tufo a vista, finestre incorniciate di piperno, balconi al piano nobile', style: 'palazzina', window: 'cornice', balconies: 'nobile', courses: false, cornice: 'cornicione', plinth: 'piperno', texture: 'pietra', palette: P({ wall: 'c9a86a', wall2: '6e6a64', trim: '7a7670', roof: 'b0603a', roof2: '985034', shutter: '5b6b6b', frame: '4a4640', core: 'b8975c' }) },
  { ...BASE, id: 'popolare', name: 'casa popolare di cemento a vista, nastri di finestre e pannelli azzurri, tutte uguali', style: 'popolare', window: 'nastro', height: 10, sill: 11, cornice: 'none', texture: 'cemento', roof: 'padiglione', palette: P({ wall: 'a39d90', wall2: '8f897d', trim: '7d786e', roof: '8a8278', roof2: '7c756c', terrace: '8a8278', frame: '3a3a3a', accent: '5b8aa0', core: '948e82' }) },
  { ...BASE, id: 'villetta', name: 'villetta brutalista: cemento, legno e vetrate, la terrazza con la pergola', style: 'villetta', window: 'vetrata', width: 22, sill: 3, height: 24, cornice: 'none', texture: 'cemento', palette: P({ wall: 'b8b2a6', wall2: '9c968a', trim: '8c867a', roof: '8a8278', terrace: 'c8c0b0', frame: '5a3a22', accent: '8a5a32', core: 'aaa498' }) },
  { ...BASE, id: 'torre', name: 'torre brutalista su pilotis, nastri di finestre fra lame di cemento', style: 'torre', window: 'nastro', height: 12, sill: 9, cornice: 'none', ground: 'pilotis', texture: 'cemento', palette: P({ wall: '8f8a80', wall2: '7a756b', trim: '6b675f', roof: '6e6a64', terrace: '9a948a', frame: '2e2e2e', accent: 'c9a04a', core: '858076' }) },
];

/** The typologies of aurora (medieval): timber-framed, stone, plastered houses; steep roofs, chimneys, dormers on some. */
export const AURORA: Typology[] = [
  { ...BASE, id: 'graticcio-bianco', name: 'casa a graticcio, intonaco bianco e travi scure, finestrelle con gli scuri, tetto a falde di coppi', style: 'graticcio', window: 'piccola', width: 8, height: 10, sill: 10, courses: false, cornice: 'gronda', plinth: 'pietra', roof: 'falde', slope: 1, timber: true, chimneys: 1, palette: P({ wall: 'ece4d2', wall2: '8c8273', trim: '4a3424', roof: 'b5562f', roof2: '9c4527', frame: '4a3424', shutter: '6b4a2e', accent: '4a3424', core: 'ddd3bf', slab: '6b4a2e' }) },
  { ...BASE, id: 'graticcio-ocra', name: 'casa a graticcio ocra, bifore, tetto a padiglione d’ardesia con gli abbaini', style: 'graticcio', window: 'bifora', width: 12, height: 12, sill: 9, courses: false, cornice: 'gronda', plinth: 'pietra', roof: 'padiglione', slope: 1, dormers: true, timber: true, chimneys: 1, palette: P({ wall: 'd9b778', wall2: '857a68', trim: '5a3a22', roof: '5a5f66', roof2: '4c5157', frame: '5a3a22', shutter: '5a3a22', accent: '5a3a22', core: 'c9a868', slab: '5a3a22' }) },
  { ...BASE, id: 'pietra', name: 'casa di pietra, finestre ad arco, tetto a falde di coppi, due comignoli', style: 'pietra', window: 'arco', width: 8, height: 13, sill: 9, courses: false, cornice: 'gronda', plinth: 'none', roof: 'falde', slope: 1, texture: 'pietra', chimneys: 2, palette: P({ wall: 'a89a84', wall2: '93866f', trim: 'c4b8a4', roof: 'b5562f', roof2: '9c4527', frame: '5a3a22', shutter: '5a3a22', core: '9a8c76', slab: '6b4a2e' }) },
  { ...BASE, id: 'intonaco-rosa', name: 'casa intonacata di rosa, scuri verdi, cornice di pietra, tetto a padiglione', style: 'intonaco', window: 'piccola', width: 8, height: 12, sill: 9, courses: true, cornice: 'semplice', plinth: 'pietra', roof: 'padiglione', slope: 1, chimneys: 1, signs: true, palette: P({ wall: 'd9a89a', wall2: '8c8273', trim: 'efe6d6', roof: 'b5562f', roof2: '9c4527', frame: '4a3424', shutter: '3f6b45', core: 'c99888', slab: '6b4a2e' }) },
];

/** The typologies of steampunk (orichalcum): brick and iron, copper roofs gone green, tall chimneys. */
export const STEAMPUNK: Typology[] = [
  { ...BASE, id: 'mattoni-rossi', name: 'casa di mattoni rossi, alte finestre ad arco cerchiate di ferro, tetto di rame verde', style: 'mattoni', window: 'arco', width: 10, height: 18, sill: 6, cornice: 'semplice', plinth: 'pietra', roof: 'falde', slope: 1, texture: 'mattoni', chimneys: 2, palette: P({ wall: 'a4523a', wall2: '5c5650', trim: '3a3a3a', roof: '5e9e8a', roof2: '4e8a76', frame: '2b2b2b', shutter: '2b2b2b', terrace: '7a6a5a', core: '8e4430', slab: '5c4a3a' }) },
  { ...BASE, id: 'mattoni-bruni', name: 'officina di mattoni bruni, oblò a due a due, tetto di rame', style: 'mattoni', window: 'oblo', pitch: 2, width: 9, height: 9, sill: 12, cornice: 'semplice', plinth: 'pietra', roof: 'padiglione', slope: 1, texture: 'mattoni', chimneys: 3, signs: true, palette: P({ wall: '7a4a32', wall2: '4e4842', trim: '2e2e2e', roof: 'b87333', roof2: 'a06428', frame: '2b2b2b', shutter: '2b2b2b', terrace: '6a5a4a', core: '6a3e28', slab: '4e3e30' }) },
  { ...BASE, id: 'ferro-vetro', name: 'laboratorio di ferro e vetro, vetrate a griglia, mattoni scuri', style: 'mattoni', window: 'vetrata', width: 20, height: 20, sill: 5, cornice: 'semplice', plinth: 'pietra', roof: 'falde', slope: 1, texture: 'mattoni', chimneys: 1, palette: P({ wall: '5e4038', wall2: '3e3a36', trim: '262626', roof: '5e9e8a', roof2: '4e8a76', frame: '1e1e1e', shutter: '1e1e1e', terrace: '5a4a3e', core: '503630', slab: '3e3028' }) },
];

/** The ground of a setting: streets, yards, lanes, gardens, fences (the outside has no building's palette). */
export const OUTSIDE: Record<Setting, Record<'r' | 'c' | 'l' | 'g' | 'f', string> & { own: Palette }> = {
  neapolis: { r: '8e8a84', c: '9a948a', l: 'a59e90', g: '6f9a4a', f: '3a3a3a', own: P({ wall: 'cbbfae', trim: 'e6cf96', roof: 'c0683e' }) },
  aurora: { r: '9a8a70', c: 'a8977a', l: 'a08c6c', g: '6f9a4a', f: '6b4a2e', own: P({ wall: 'ddd3bf', trim: '5a3a22', roof: 'b5562f' }) },
  steampunk: { r: '6e6a66', c: '7e7872', l: '76706a', g: '5f7f45', f: '2e2e2e', own: P({ wall: '7a5a4a', trim: '3a3a3a', roof: '5e9e8a' }) },
};

/** The typologies a setting draws its buildings among, and the massings it has. */
export interface SettingSpec {
  setting: Setting;
  typologies: Typology[];
  massing: MassingSpec;
  /** The grounds measured and photographed. */
  grounds: Ground[];
}

const draw = (as: Typology[], weights: Record<string, number>): Draw => ({ typologies: as.map((a) => ({ id: a.id, weight: weights[a.id] ?? 0 })) });

export const SETTINGS: Record<Setting, SettingSpec> = {
  neapolis: {
    setting: 'neapolis',
    typologies: NEAPOLIS,
    massing: { setting: 'neapolis', draw: draw(NEAPOLIS, { 'palazzina-ocra': 0.3, 'palazzina-rosa': 0.25, 'palazzina-gialla': 0.2, 'palazzina-tufo': 0.15, popolare: 0.1 }), storeys: { lotto: 5, blocco: 5, villetta: 4, torre: 11 } },
    grounds: ['lotto', 'blocco', 'villetta', 'torre'],
  },
  aurora: { setting: 'aurora', typologies: AURORA, massing: { setting: 'aurora', draw: draw(AURORA, { 'graticcio-bianco': 0.35, 'graticcio-ocra': 0.25, pietra: 0.25, 'intonaco-rosa': 0.2 }), storeys: { lotto: 5, blocco: 5 } }, grounds: ['lotto', 'blocco'] },
  steampunk: { setting: 'steampunk', typologies: STEAMPUNK, massing: { setting: 'steampunk', draw: draw(STEAMPUNK, { 'mattoni-rossi': 0.4, 'mattoni-bruni': 0.35, 'ferro-vetro': 0.25 }), storeys: { lotto: 5, blocco: 5 } }, grounds: ['lotto', 'blocco'] },
};

/** The villetta and the tower draw their own typology only. */
export function massingSpecFor(s: SettingSpec, ground: Ground): MassingSpec {
  if (ground === 'villetta') return { ...s.massing, draw: draw(s.typologies, { villetta: 1 }) };
  if (ground === 'torre') return { ...s.massing, draw: draw(s.typologies, { torre: 1 }) };
  return s.massing;
}

// ---------------------------------------------------------------- the buildings of a massing

export interface Building {
  /** The symbol the massing drew (the layer of the buildings). */
  symbol: string;
  index: number;
  typology: Typology;
  /** Its columns (bays of the ground), and the storeys of rooms of each (the layers under its roof). */
  columns: Array<{ x: number; y: number; top: number }>;
  /** The storeys of its tallest column. */
  storeys: number;
  box: { x0: number; y0: number; x1: number; y1: number };
}

/** The bays of a building: everything but streets, yards, gardens, the air and the bridges. */
const BUILT = new Set([...'PHBRFqQkKTVjJ']);
export const builtRole = (r: string) => BUILT.has(r);

export function buildingsOf(m: Massing, typologies: Typology[]): Building[] {
  const bySymbol = new Map<string, Building>();
  for (let y = 0; y < m.grid.Y; y++)
    for (let x = 0; x < m.grid.X; x++) {
      const s = m.building(x, y);
      if (!s) continue;
      let b = bySymbol.get(s);
      if (!b) {
        const k = typologyOf(s)!;
        b = { symbol: s, index: bySymbol.size, typology: typologies[k], columns: [], storeys: 0, box: { x0: x, y0: y, x1: x, y1: y } };
        bySymbol.set(s, b);
      }
      // The column's top: the layer of its roof (or its turret), the rooms under it.
      let top = 0;
      for (let z = 0; z < m.storeys; z++) if (builtRole(m.letter(x, y, z))) top = z;
      b.columns.push({ x, y, top });
      b.storeys = Math.max(b.storeys, top);
      b.box = { x0: Math.min(b.box.x0, x), y0: Math.min(b.box.y0, y), x1: Math.max(b.box.x1, x), y1: Math.max(b.box.y1, y) };
    }
  return [...bySymbol.values()];
}

/** The building of every column, -1 where none (by index into `buildingsOf`). */
export function buildingMap(m: Massing, buildings: Building[]): Int32Array {
  const out = new Int32Array(m.grid.X * m.grid.Y).fill(-1);
  for (const b of buildings) for (const c of b.columns) out[c.x + c.y * m.grid.X] = b.index;
  return out;
}

// ---------------------------------------------------------------- the masks of the wave: the map from the massing

const passage = (f: Face) => f.k === 'P' || f.k === 'D';

/** Whether a pattern's bay has a fence on side d (a garden's): the outer layer of that side holds fence voxels. */
function fenced(p: Pattern, d: number): boolean {
  const f = STRUCTURE_ALPHABET.indexOf('f');
  const v = p.voxels;
  for (let u = 0; u < C; u++) {
    const [x, y] = d === 0 ? [C - 1, u] : d === 2 ? [0, u] : d === 1 ? [u, C - 1] : [u, 0];
    for (let z = 1; z < 7; z++) if (v.get(x, y, z) === f) return true;
  }
  return false;
}

export interface Masks {
  /** The patterns every bay may hold (x + y·X + z·X·Y), one array per distinct mask. */
  at: Uint8Array[];
  /** The index of the distinct mask of every bay: the composed letter the engine's map reads. */
  index: Int32Array;
  distinct: Uint8Array[];
  /** What constrained the masks, counted: party walls (sides), shop doors, stair doors, fences. */
  counts: { partyWalls: number; shopDoors: number; stairDoors: number; fences: number };
}

/**
 * The patterns every bay may hold: the letter of the massing (T543's `masksOf`), and on its sides what the building it belongs to asks —
 * never a passage toward another building, a door on the street for a shop's ground storey, the door at the top of an outdoor stair — and,
 * for a garden, its fence on the street (and only there).
 */
export function cellMasks(set: BrickSet, m: Massing, buildings: Building[]): Masks {
  const { X, Y } = m.grid;
  const Z = m.storeys;
  const bmap = buildingMap(m, buildings);
  const P = set.patterns;
  const byRole = new Map<string, Uint8Array>();
  for (const L of new Set(Array.from({ length: X * Y * Z }, (_v, i) => m.letter(i % X, Math.floor(i / X) % Y, Math.floor(i / (X * Y)))))) {
    const mask = Uint8Array.from(P, (p) => (rolesOf(p).includes(L) ? 1 : 0));
    if (!mask.some((v) => v)) throw new Error(`nessun tassello sta su "${L}"`);
    byRole.set(L, mask);
  }
  const fences = P.map((p) => [0, 1, 2, 3].map((d) => fenced(p, d)));
  const DX = [1, 0, -1, 0], DY = [0, 1, 0, -1];
  const counts = { partyWalls: 0, shopDoors: 0, stairDoors: 0, fences: 0 };
  const at: Uint8Array[] = [];
  const index = new Int32Array(X * Y * Z);
  const distinct: Uint8Array[] = [];
  const keyOf = new Map<string, number>();
  for (let z = 0; z < Z; z++)
    for (let y = 0; y < Y; y++)
      for (let x = 0; x < X; x++) {
        const L = m.letter(x, y, z);
        // Hard (the party wall, a garden's fence) and soft (a shop's door, a stair's door): a bay that cannot have all keeps the hard ones.
        const want: Array<(p: Pattern) => boolean> = [];
        const soft: Array<(p: Pattern) => boolean> = [];
        const b = bmap[x + y * X];
        for (let d = 0; d < 4; d++) {
          const nx = x + DX[d], ny = y + DY[d];
          const inside = nx >= 0 && ny >= 0 && nx < X && ny < Y;
          const nb = inside ? bmap[nx + ny * X] : -1;
          const nL = m.letter(nx, ny, z);
          // The party wall: a bay of a building never passes toward a bay of another one (whatever that bay is: a room, its roof).
          if (b >= 0 && nb >= 0 && nb !== b && builtRole(L)) {
            want.push((p) => !passage(p.faces[d]));
            counts.partyWalls++;
          }
          // A shop: on the street, a door on every bay of the ground storey.
          if (b >= 0 && z === 0 && L === 'H' && nL === 'S' && buildings[b].typology.ground === 'botteghe') {
            soft.push((p) => p.faces[d].k === 'D');
            counts.shopDoors++;
          }
          // The top of an outdoor stair the massing placed: the door it leads to.
          if (b >= 0 && L === 'B' && nL === 'Z' && m.letter(nx, ny, z - 1) === 'u') {
            soft.push((p) => p.faces[d].k === 'D');
            counts.stairDoors++;
          }
        }
        // A brick of more bays never hangs out of the grid (the wave does not see its bays there: T543's outdoor stair on the top roof).
        want.push((p) => {
          const [sx, sy, sz] = p.brick.size;
          if (sx === 1 && sy === 1 && sz === 1) return true;
          const [TX, TY] = p.t % 2 ? [sy, sx] : [sx, sy];
          const [cx, cy, cz] = p.cell;
          return x - cx >= 0 && y - cy >= 0 && z - cz >= 0 && x - cx + TX <= X && y - cy + TY <= Y && z - cz + sz <= Z;
        });
        if (L === 'G') {
          // A garden's fence stands on the street and nowhere else; where the set has no garden fenced exactly so, on the street at most.
          const street = [0, 1, 2, 3].map((d) => m.letter(x + DX[d], y + DY[d], 0) === 'S');
          const exact = (p: Pattern) => [0, 1, 2, 3].every((d) => fences[p.index][d] === street[d]);
          const within = (p: Pattern) => [0, 1, 2, 3].every((d) => !fences[p.index][d] || street[d]);
          const base = byRole.get(L)!;
          want.push(P.some((p) => base[p.index] && exact(p)) ? exact : within);
          if (street.some(Boolean)) counts.fences++;
        }
        const base = byRole.get(L)!;
        let mask = base;
        if (want.length || soft.length) {
          mask = Uint8Array.from(P, (p) => (base[p.index] && want.every((w) => w(p)) && soft.every((w) => w(p)) ? 1 : 0));
          if (!mask.some((v) => v)) mask = Uint8Array.from(P, (p) => (base[p.index] && want.every((w) => w(p)) ? 1 : 0));
          // A bay that nothing fits keeps what its letter allows: the wave says no, and the seed is the next one.
          if (!mask.some((v) => v)) mask = base;
        }
        let key = '';
        for (let i = 0; i < mask.length; i++) if (mask[i]) key += `${i},`;
        let k = keyOf.get(key);
        if (k === undefined) {
          k = distinct.length;
          keyOf.set(key, k);
          distinct.push(mask);
        }
        const i = x + y * X + z * X * Y;
        index[i] = k;
        at[i] = distinct[k];
      }
  return { at, index, distinct, counts };
}

// ---------------------------------------------------------------- the palette of a complex: the buildings' colours in the world's letters

/**
 * The letters of the voxels of a complex: the shared ones (glass, iron, leaves…), the setting's ground, and for every typology in play
 * its own materials (wall, plinth, trim, frame, shutter, roof tiles, terrace, stair walls, slab, accent, sign). One engine character each (a
 * numbered symbol), the colour and the name with it; at most 255 (the engine's cells are bytes).
 */
export class Colours {
  readonly alphabet: string[] = ['.'];
  readonly palette: Record<string, PaletteEntry> = {};
  private byKey = new Map<string, number>();
  code(key: string, name: string, color: string): number {
    let i = this.byKey.get(key);
    if (i !== undefined) return i;
    i = this.alphabet.length;
    if (i > 255) throw new Error('più di 255 lettere in un complesso');
    const ch = numberedSymbol(10 + i);
    this.alphabet.push(ch);
    this.palette[ch] = { name, color };
    this.byKey.set(key, i);
    return i;
  }
}

/** The shared materials (the structure's letters that no building recolours), the colours of T543. */
export const SHARED: Record<string, string> = {
  L: '4f7fa8', Y: '2a2a2a', A: 'e8e8e8', p: 'd8443a', q: 'f4f1e8', h: '3f7a3a', n: '6b4a2e', e: 'f6d878', S: 'b8ad98', m: '3a7ab8', w: '8a5a32', v: 'b0407a', X: 'c0683e', J: '4a4a4a', U: '5b8aa0',
};

/** What a building's own structural letter becomes in its palette. */
export function ownColour(ch: string, p: Palette): string {
  return ch === 'W' ? p.wall : ch === 'T' ? p.core : ch === 'F' ? p.slab : ch === 'C' ? p.trim : ch === 'R' ? p.terrace : ch === 'N' ? p.frame : ch === 'k' ? p.wall2 : ch === 'Q' ? p.wall2 : p.wall;
}

/** A table from the structure's codes to the complex's, for a building of typology `a` (or the outside, without one). */
export function structureTable(cols: Colours, setting: Setting, a: Typology | undefined): Uint8Array {
  const out = new Uint8Array(STRUCTURE_ALPHABET.length);
  const ground = OUTSIDE[setting];
  STRUCTURE_ALPHABET.forEach((ch, i) => {
    if (ch === '.') return;
    if (OWN.has(ch)) {
      const p = a?.palette ?? ground.own;
      out[i] = cols.code(`${a?.id ?? setting}:${ch}`, `${STRUCTURE[ch]}${a ? ` (${a.id})` : ''}`, ownColour(ch, p));
    } else if (GROUND.has(ch)) out[i] = cols.code(`${setting}:${ch}`, STRUCTURE[ch], ground[ch as 'r' | 'c' | 'l' | 'g' | 'f']);
    else out[i] = cols.code(`shared:${ch}`, STRUCTURE[ch], SHARED[ch] ?? '888888');
  });
  return out;
}
