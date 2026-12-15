// T712, ADR-0372: the seed's generic houses of each setting of the Genesis (`WORLD_THEMES`), what a lot with no structure asked and no common
// house of its world wears (`Forms.resolve`), instead of the half-timbered house and the cottage of the medieval seed. One program a class
// (`building`, the house of a small lot; `structure`, the house of a lot of 5 or more) and a setting, written here as boxes of a few parts and
// kept in `universe/models/` (rule 11: an aspect is a program; the files are the truth, this writes them again):
// (`tools/generici/costruisci.ts` writes them, `-- --prova` says whether the seed has them so; `tests/generici-ambientazione.test.ts` too)
// Every one is a house one enters (the least habitable floor of `docs/design/taglia-minima-abitabile.md`, ADR of T700): one storey reached
// from a door as tall as a person and wider than a body, a room of at least 3 × 3 tiles under a ceiling a storey high, at 16 voxels a tile.
// The small one is 3,25 tiles a side (52 voxels: walls of one voxel, more than 3 tiles inside), the large one 4,375 (70 voxels).

import { GENERIC_SETTINGS, settingGenericId } from '../../src/kernel/forms';

/** The settings of the Genesis with a generic of their own (the kernel's list); the medieval one is the seed's (`structure`, `building`). */
export { GENERIC_SETTINGS };
export type GenericSetting = (typeof GENERIC_SETTINGS)[number];
export type GenericClass = 'building' | 'structure';

type Part = 'W' | 'w' | 'D' | 'N' | 'R' | 'r' | 'L' | 'U' | 'F' | 'S' | 'A' | 'K';
const PART_NAMES: Record<Part, string> = {
  W: 'muri',
  w: 'muri segnati',
  D: 'zoccolo',
  N: 'cornici',
  R: 'tetto',
  r: 'gronda e colmo',
  L: 'porta',
  U: 'vetro',
  F: 'pavimento',
  S: 'scuri',
  A: 'accento',
  K: 'comignolo',
};

interface Style {
  /** What the house is called in the library (the language of the seed's world). */
  names: Record<GenericClass, string>;
  /** One sentence of what it is, the comment at the top of its program. */
  look: string;
  colors: Record<Part, string>;
  roof: 'gable' | 'hip' | 'flat' | 'barrel';
  /** The ridge of a gable or the axis of a barrel: along x (across the front) or along y (from the front to the back). */
  ridge?: 'x' | 'y';
  /** Storeys of the large house (the upper one closed: no stair, its windows only). */
  storeys: number;
  extras: ReadonlyArray<'chimney' | 'shutters' | 'awning' | 'balcony' | 'falseFront' | 'porch' | 'portholes' | 'lamp' | 'band' | 'antenna'>;
  /** How many voxels of the walls the seed marks (soot, weathering, rivets). */
  marks: number;
}

export const GENERIC_STYLES: Record<GenericSetting, Style> = {
  steampunk: {
    names: { building: 'Casetta di mattoni', structure: 'Casa di mattoni a due piani' },
    look: 'a house of dark red brick with a slate gable roof, iron-framed windows and a tall soot-stained chimney',
    colors: { W: '8e3b2c', w: '6e2a20', D: '5a5550', N: '3a2a22', R: '4a5562', r: '333b45', L: '4f3420', U: '9fb8b0', F: '6b5a48', S: 'b08d3c', A: 'b08d3c', K: '7a3528' },
    roof: 'gable',
    ridge: 'x',
    storeys: 2,
    extras: ['chimney'],
    marks: 0.05,
  },
  moderno: {
    names: { building: "Villetta d'intonaco", structure: 'Palazzina' },
    look: 'a plastered house with a flat roof and its parapet, green shutters, a dark door under an awning; the large one has two storeys and a balcony',
    colors: { W: 'd9cdb4', w: 'c8bb9e', D: '8a8781', N: '9e9a92', R: '6d6a66', r: 'b8b2a6', L: '3c3530', U: '7fa6b8', F: 'b49a7a', S: '4f7a4a', A: 'a8452f', K: '8a8781' },
    roof: 'flat',
    storeys: 2,
    extras: ['shutters', 'awning', 'balcony'],
    marks: 0.03,
  },
  futuristico: {
    names: { building: 'Modulo abitativo', structure: 'Casa a pannelli' },
    look: 'a house of white panels with a flat roof, a band of cyan glass around it, grey frames and an antenna',
    colors: { W: 'e8ecee', w: 'd5dbe0', D: '6f7a85', N: '5d6873', R: 'c9d0d6', r: '9aa5ae', L: '4a6070', U: '5fd0e0', F: 'a9b4bd', S: '5d6873', A: 'e08a3c', K: '5d6873' },
    roof: 'flat',
    storeys: 2,
    extras: ['band', 'antenna'],
    marks: 0.02,
  },
  western: {
    names: { building: 'Baracca di assi', structure: 'Casa col falso fronte' },
    look: 'a house of weathered boards with a tall false front over the door, a porch on posts and a shingle gable roof behind',
    colors: { W: 'b08a5c', w: '96734a', D: '7d766c', N: '5a3e26', R: '6e5a48', r: '4e3e30', L: '6b4423', U: '8fb0b8', F: '8a6440', S: '5a3e26', A: 'c9a36b', K: '7d766c' },
    roof: 'gable',
    ridge: 'y',
    storeys: 1,
    extras: ['falseFront', 'porch'],
    marks: 0.06,
  },
  pirates: {
    names: { building: 'Casetta imbiancata', structure: 'Casa con la veranda' },
    look: 'a whitewashed house on a coral-stone course, a terracotta hip roof, blue shutters and door; the large one has a veranda on posts',
    colors: { W: 'efe9dc', w: 'ddd4c0', D: 'c9b9a0', N: '7a5634', R: 'b85a3a', r: '8a3e28', L: '3f6f8f', U: '6fa0b0', F: 'a07a54', S: '3f7fa8', A: '3f7fa8', K: 'c9b9a0' },
    roof: 'hip',
    storeys: 1,
    extras: ['shutters', 'porch'],
    marks: 0.03,
  },
  space: {
    names: { building: 'Cabina di lamiera', structure: 'Modulo a botte' },
    look: 'a module of riveted sheet metal under a barrel vault, round portholes, an oval hatch and an amber lamp over the entrance',
    colors: { W: '8f979e', w: '737b82', D: '4d545b', N: '3d4349', R: 'a9b0b6', r: '7d858c', L: '5c6670', U: '6fb6c8', F: '5d6670', S: '3d4349', A: 'e0a040', K: '3d4349' },
    roof: 'barrel',
    ridge: 'y',
    storeys: 1,
    extras: ['portholes', 'lamp', 'antenna'],
    marks: 0.05,
  },
};

/** The measures of the two houses, in voxels at 16 a tile. */
const SHAPES: Record<GenericClass, { grid: number; body: number; wall: number; upper: number }> = {
  building: { grid: 56, body: 52, wall: 40, upper: 0 },
  structure: { grid: 80, body: 70, wall: 42, upper: 34 },
};
export const GENERIC_VPT = 16;
/** The door: as tall as a person and more (1,875 tiles), wider than a body. */
const DOOR = { width: 13, height: 30 };

/** The id of a setting's generic of a class: `structure-moderno`, `building-space`. */
export const genericId = (cls: GenericClass, setting: GenericSetting) => settingGenericId(cls, setting);

/** The program of a setting's generic house of a class. */
export function genericProgram(setting: GenericSetting, cls: GenericClass): string {
  const st = GENERIC_STYLES[setting];
  const { grid: G, body: B, wall: H, upper } = SHAPES[cls];
  const storeys = cls === 'structure' ? st.storeys : 1;
  const out: string[] = [];
  const box = (x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, c: string) => {
    if (x1 < x0 || y1 < y0 || z1 < z0) return;
    const at = [(x0 + x1) / 2, (y0 + y1) / 2, z0].join(' ');
    out.push(`  <box at="${at}" size="${x1 - x0 + 1} ${y1 - y0 + 1} ${z1 - z0 + 1}" color="${c}"/>`);
  };
  const m = (G - B) / 2;
  const x0 = m, x1 = m + B - 1, y0 = m, y1 = m + B - 1;
  const cx = (x0 + x1) / 2;
  const top = storeys > 1 ? H + upper : H; // the first voxel over the walls
  const porch = st.extras.includes('porch') && cls === 'structure';

  // The body: walls of one voxel on a course of stone, hollow inside from the floor to the ceiling of the ground storey.
  out.push('  <!-- The body: walls of one voxel on a course of stone, the floor and the room of the ground storey inside. -->');
  box(x0, y0, 0, x1, y1, top - 1, 'W');
  box(x0, y0, 0, x1, y1, 2, 'D');
  box(x0 + 1, y0 + 1, 1, x1 - 1, y1 - 1, H - 2, 'B');
  box(x0 + 1, y0 + 1, 0, x1 - 1, y1 - 1, 0, 'F');
  if (storeys > 1) {
    out.push('  <!-- The upper storey: a band of the floor between the two, its windows over those below. -->');
    box(x0, y0, H - 1, x1, y1, H, 'N');
  }

  // Windows: on the front beside the door, on the back, on the sides; on every storey.
  out.push('  <!-- The windows of every storey: beside the door, at the back, on the sides. -->');
  const win = cls === 'building' ? { w: 8, h: 12 } : { w: 10, h: 13 };
  const sill = 12;
  const front = [cls === 'building' ? cx - 16 : cx - 20];
  const frontX = [...front, ...front.map((x) => 2 * cx - x)];
  const along = cls === 'building' ? [(y0 + y1) / 2] : [y0 + 17, y1 - 17];
  const backX = cls === 'building' ? [cx - 12, cx + 12] : [cx - 20, cx, cx + 20];
  const round = st.extras.includes('portholes');
  const band = st.extras.includes('band');
  for (let s = 0; s < storeys; s++) {
    const z = sill + s * H;
    const h = round ? 8 : win.h;
    const w = round ? 8 : win.w;
    const zb = round ? z + 3 : z;
    const face = (wx: number, wy: number, axis: 'x' | 'y') => {
      const [a0, a1] = [Math.round(wx - w / 2), Math.round(wx - w / 2) + w - 1];
      if (axis === 'y') {
        box(a0 - 1, wy, zb - 1, a1 + 1, wy, zb + h, 'N');
        if (round) for (const [dx, dz] of [[0, 0], [w + 1, 0], [0, h + 1], [w + 1, h + 1]]) box(a0 - 1 + dx, wy, zb - 1 + dz, a0 - 1 + dx, wy, zb - 1 + dz, 'W');
        box(a0, wy, zb, a1, wy, zb + h - 1, 'U');
        if (st.extras.includes('shutters') && !round) {
          box(a0 - 4, wy, zb, a0 - 2, wy, zb + h - 1, 'S');
          box(a1 + 2, wy, zb, a1 + 4, wy, zb + h - 1, 'S');
        }
      } else {
        box(wx, a0 - 1, zb - 1, wx, a1 + 1, zb + h, 'N');
        if (round) for (const [dy, dz] of [[0, 0], [w + 1, 0], [0, h + 1], [w + 1, h + 1]]) box(wx, a0 - 1 + dy, zb - 1 + dz, wx, a0 - 1 + dy, zb - 1 + dz, 'W');
        box(wx, a0, zb, wx, a1, zb + h - 1, 'U');
        if (st.extras.includes('shutters') && !round) {
          box(wx, a0 - 4, zb, wx, a0 - 2, zb + h - 1, 'S');
          box(wx, a1 + 2, zb, wx, a1 + 4, zb + h - 1, 'S');
        }
      }
    };
    if (band) {
      // A band of glass all round, its frames above and below, broken by the door on the front.
      box(x0, y0, z - 1, x1, y1, z + 7, 'N');
      box(x0 + 1, y0 + 1, z - 1, x1 - 1, y1 - 1, z + 7, s === 0 ? 'B' : 'W');
      box(x0, y0, z, x1, y1, z + 6, 'U');
      box(x0 + 1, y0 + 1, z, x1 - 1, y1 - 1, z + 6, s === 0 ? 'B' : 'W');
      for (const x of [x0 + 12, x1 - 12]) for (const y of [y0, y1]) box(x, y, z, x, y, z + 6, 'N');
      continue;
    }
    for (const x of s === 0 ? frontX : [...frontX, cx]) face(x, y1, 'y');
    for (const x of backX) face(x, y0, 'y');
    for (const y of along) {
      face(x0, y, 'x');
      face(x1, y, 'x');
    }
  }

  // The door at the front (large y), through the wall, its frame around it; the action `open` takes its leaf away.
  out.push('  <!-- The door at the front, through the wall, in its frame. -->');
  const d0 = Math.round(cx - DOOR.width / 2), d1 = d0 + DOOR.width - 1;
  box(d0 - 2, y1, 1, d1 + 2, y1, DOOR.height + 2, 'N');
  box(d0, y1, 1, d1, y1, DOOR.height, 'L');
  if (st.extras.includes('lamp')) box(cx - 1, y1 + 1, DOOR.height + 4, cx + 1, y1 + 1, DOOR.height + 6, 'A');
  if (st.extras.includes('awning')) {
    out.push('  <!-- The awning over the door. -->');
    box(d0 - 4, y1 + 1, DOOR.height + 4, d1 + 4, y1 + 2, DOOR.height + 5, 'A');
  }

  // The roof.
  out.push(`  <!-- The roof: ${st.roof === 'flat' ? 'flat, with its parapet' : st.roof === 'barrel' ? 'a barrel vault' : st.roof === 'hip' ? 'four slopes' : 'two slopes'}. -->`);
  const e = 2; // the eaves
  if (st.roof === 'flat') {
    box(x0 - 1, y0 - 1, top, x1 + 1, y1 + 1, top + 1, 'r');
    box(x0, y0, top + 1, x1, y1, top + 1, 'R');
    box(x0 - 1, y0 - 1, top + 2, x1 + 1, y1 + 1, top + 3, 'r');
    box(x0 + 1, y0 + 1, top + 2, x1 - 1, y1 - 1, top + 3, 'B');
  } else if (st.roof === 'barrel') {
    const alongY = st.ridge !== 'x';
    const half = (alongY ? B : B) / 2 + 1;
    const rise = Math.round(half * 0.6);
    for (let z = 0; z < rise; z++) {
      const k = Math.sqrt(Math.max(0, 1 - ((z + 0.5) / rise) ** 2));
      const hw = Math.max(1, Math.round(half * k));
      const c = z === 0 ? 'r' : 'R';
      if (alongY) box(Math.round(cx - hw + 0.5), y0 - 1, top + z, Math.round(cx + hw - 0.5), y1 + 1, top + z, c);
      else box(x0 - 1, Math.round((y0 + y1) / 2 - hw + 0.5), top + z, x1 + 1, Math.round((y0 + y1) / 2 + hw - 0.5), top + z, c);
    }
    // The ribs of the vault, every third of its length.
    for (const y of [y0 + Math.round(B / 3), y1 - Math.round(B / 3)]) box(x0 - 1, y, top, x1 + 1, y, top, 'N');
  } else {
    const hip = st.roof === 'hip';
    const alongX = st.ridge !== 'y';
    const step = 3;
    const span = (alongX ? B : B) / 2 + e;
    const layers = Math.ceil(span / step);
    for (let i = 0; i < layers; i++) {
      const s = i * step;
      const c = i === 0 ? 'r' : i === layers - 1 ? 'r' : 'R';
      const [ax0, ax1, ay0, ay1] = alongX ? [x0 - e + (hip ? s : 0), x1 + e - (hip ? s : 0), y0 - e + s, y1 + e - s] : [x0 - e + s, x1 + e - s, y0 - e + (hip ? s : 0), y1 + e - (hip ? s : 0)];
      box(ax0, ay0, top + 2 * i, ax1, ay1, top + 2 * i + 1, c);
      // The gables of two slopes: the wall goes up under the roof at both ends.
      if (!hip && i > 0) {
        if (alongX) box(x0, ay0 + 1, top + 2 * (i - 1), x1, ay1 - 1, top + 2 * i - 1, 'W');
        else box(ax0 + 1, y0, top + 2 * (i - 1), ax1 - 1, y1, top + 2 * i - 1, 'W');
      }
    }
  }

  if (st.extras.includes('falseFront')) {
    out.push('  <!-- The false front: the facade goes up over the roof, square, with a board and a cornice. -->');
    const ff = top + Math.round(B * 0.42);
    box(x0, y1, top, x1, y1, ff, 'W');
    box(x0, y1 - 1, top, x1, y1 - 1, ff, 'W');
    box(x0 - 1, y1, ff + 1, x1 + 1, y1 + 1, ff + 2, 'N');
    box(x0 + 6, y1 + 1, top + 4, x1 - 6, y1 + 1, ff - 4, 'A');
  }
  if (porch) {
    out.push('  <!-- The porch on posts before the front, its roof a little over the door. -->');
    const py = y1 + m - 1;
    box(x0, y1 + 1, 0, x1, py, 0, 'F');
    box(x0 - 1, y1 + 1, DOOR.height + 4, x1 + 1, py, DOOR.height + 5, 'r');
    for (const x of [x0, x0 + Math.round(B / 3), x1 - Math.round(B / 3), x1]) box(x - 1, py - 1, 1, x, py, DOOR.height + 3, 'N');
  } else if (st.extras.includes('porch')) {
    out.push('  <!-- The porch roof over the door. -->');
    box(d0 - 6, y1 + 1, DOOR.height + 4, d1 + 6, y1 + 2, DOOR.height + 5, 'r');
  }
  if (st.extras.includes('balcony') && storeys > 1) {
    out.push('  <!-- The balcony of the upper storey, over the door, with its rail. -->');
    const by = y1 + Math.min(4, m - 1);
    box(cx - 14, y1 + 1, H, cx + 14, by, H, 'N');
    box(cx - 14, by, H + 1, cx + 14, by, H + 6, 'N');
    box(cx - 14, y1 + 1, H + 1, cx - 14, by, H + 6, 'N');
    box(cx + 14, y1 + 1, H + 1, cx + 14, by, H + 6, 'N');
    box(cx - 13, by, H + 2, cx + 13, by, H + 5, 'B');
  }
  if (st.extras.includes('chimney')) {
    out.push('  <!-- The chimney at the back, over the ridge. -->');
    const roofTop = top + Math.ceil((B / 2 + e) / 3) * 2;
    box(x1 - 10, y0 + 6, top, x1 - 5, y0 + 11, roofTop + 6, 'K');
    box(x1 - 11, y0 + 5, roofTop + 7, x1 - 4, y0 + 12, roofTop + 7, 'N');
  }
  if (st.extras.includes('antenna')) {
    out.push('  <!-- The antenna on the roof. -->');
    const base = st.roof === 'barrel' ? top + Math.round((B / 2 + 1) * 0.6) - 1 : top + 2;
    const ax = st.roof === 'barrel' ? Math.round(cx) : x0 + 8;
    box(ax, y0 + 8, base, ax, y0 + 8, base + 12, 'N');
    box(ax - 2, y0 + 8, base + 12, ax + 2, y0 + 8, base + 12, 'A');
  }

  // The seed marks the walls: soot, weathering, rivets.
  if (st.marks > 0) out.push(`  <prl in="W" out="w" p="${st.marks}" steps="1"/>`);
  const height = Math.max(...out.map((l) => /at="[^"]+ ([\d.]+)" size="\d+ \d+ (\d+)"/.exec(l)).filter((x): x is RegExpExecArray => !!x).map((x) => Number(x[1]) + Number(x[2])));
  const Z = height + 2;
  const parts = Object.keys(st.colors) as Part[];
  const head = [
    `<!-- ${st.names[cls]}: the generic house of a ${cls === 'building' ? 'small lot' : 'lot of 5 or more'} of the setting «${setting}» (T712, ADR-0372): ${st.look}.`,
    `     Written by tools/generici/costruisci.ts: one enters it through the door at the front (large y), its ground storey a room of more than 3 × 3 tiles. -->`,
    `<sequence values="B${parts.join('')}O" size="${G} ${G} ${Z}">`,
    ...parts.map((p) => `  <color symbol="${p}" value="${st.colors[p]}" name="${PART_NAMES[p]}"/>`),
    '  <color symbol="O" hidden="True" name="porta aperta"/>',
  ];
  const tail = ['  <action name="open" label="Apri la porta"><all in="L" out="O"/></action>', '  <action name="close" label="Chiudi la porta"><all in="O" out="L"/></action>', '</sequence>', ''];
  return [...head, ...out, ...tail].join('\n');
}

/** The entry of a setting's generic in the library's index. */
export function genericEntry(setting: GenericSetting, cls: GenericClass): { class: GenericClass; name: string; author: string; vpt: number } {
  return { class: cls, name: GENERIC_STYLES[setting].names[cls], author: 'procedurale, a mano (Claude Code, T712)', vpt: GENERIC_VPT };
}

/** Every file of the seed this writes: the programs, and the index with their entries after the seed's. */
export function genericFiles(index: Record<string, unknown>): Record<string, string> {
  const out: Record<string, string> = {};
  const next = { ...index };
  for (const s of GENERIC_SETTINGS)
    for (const c of ['building', 'structure'] as const) {
      out[`models/${genericId(c, s)}.xml`] = genericProgram(s, c);
      next[genericId(c, s)] = genericEntry(s, c);
    }
  out['models/index.json'] = JSON.stringify(next, null, 1) + '\n';
  return out;
}
