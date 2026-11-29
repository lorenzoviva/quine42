// Writes the structural sets of the seed (T591, ADR-0295): one module a setting, universe/modules/bricks.<setting>/, its manifest with the
// set (`bricks`, the format of src/kernel/bricks.ts) and a MarkovJunior program of boxes for every brick in bricks/<name>.xml (rule 11).
// The programs come from the builders (builders.ts): the voxels of a brick cut into the fewest boxes of one letter this greedy pass finds,
// so a program redraws its brick exactly. The kernel reads only what is written here.
//
//   npx vite-node --script tools/bricks/scrivi.ts             writes the modules
//   npx vite-node --script tools/bricks/scrivi.ts -- --check  says whether the seed is what the builders write (tests/bricks.test.ts does too)

import { Block, C, H, KITS, LETTERS, structuralSet, type Setting, type ToolBrick } from './builders';

/** What a setting is called in the module, in the world's language. */
const TITLES: Record<Setting, string> = {
  neapolis: 'Il set strutturale di Neapolis',
  aurora: 'Il set strutturale di Aurora',
  steampunk: 'Il set strutturale dello steampunk',
};
const DESCRIPTIONS: Record<Setting, string> = {
  neapolis: 'Le stanze, i corridoi, la tromba delle scale, i soppalchi, i portici, i cortili, i giardini e i terrazzi dei palazzi di Neapolis: la struttura soltanto, l’aspetto lo dà la tipologia di ogni edificio.',
  aurora: 'Le stanze, la tromba delle scale, i soppalchi di legno, il profferlo, i vialetti e i giardini col recinto delle case di Aurora: la struttura soltanto.',
  steampunk: 'Le stanze, la tromba delle scale, i soppalchi di ferro, la scala d’emergenza di ferro scuro, i cortili e i terrazzi delle officine: la struttura soltanto.',
};

/** The voxels of a block as boxes of one letter: x runs, then rows of equal runs, then layers of equal rectangles. */
export function boxesOf(b: Block): Array<{ x: number; y: number; z: number; w: number; d: number; h: number; ch: string }> {
  const done = new Uint8Array(b.X * b.Y * b.Z);
  const idx = (x: number, y: number, z: number) => x + y * b.X + z * b.X * b.Y;
  const free = (x: number, y: number, z: number, ch: string) => !done[idx(x, y, z)] && b.get(x, y, z) === ch;
  const out: Array<{ x: number; y: number; z: number; w: number; d: number; h: number; ch: string }> = [];
  for (let z = 0; z < b.Z; z++)
    for (let y = 0; y < b.Y; y++)
      for (let x = 0; x < b.X; x++) {
        const ch = b.get(x, y, z);
        if (ch === '.' || done[idx(x, y, z)]) continue;
        let w = 1;
        while (x + w < b.X && free(x + w, y, z, ch)) w++;
        let d = 1;
        const row = (yy: number, zz: number) => {
          for (let i = 0; i < w; i++) if (!free(x + i, yy, zz, ch)) return false;
          return true;
        };
        while (y + d < b.Y && row(y + d, z)) d++;
        let h = 1;
        const layer = (zz: number) => {
          for (let j = 0; j < d; j++) if (!row(y + j, zz)) return false;
          return true;
        };
        while (z + h < b.Z && layer(z + h)) h++;
        for (let k = 0; k < h; k++) for (let j = 0; j < d; j++) for (let i = 0; i < w; i++) done[idx(x + i, y + j, z + k)] = 1;
        out.push({ x, y, z, w, d, h, ch });
      }
  return out;
}

const num = (v: number) => (Number.isInteger(v) ? String(v) : v.toFixed(1));

/** The program of a brick: its letters with their colours, its boxes (`at` the centre of the base, as the dialect says). */
export function programOf(setting: Setting, brick: ToolBrick): string {
  const b = brick.build();
  const boxes = boxesOf(b);
  const used = Object.keys(LETTERS).filter((ch) => boxes.some((x) => x.ch === ch));
  const lines = [
    `<!-- Brick "${brick.name}" of the structural set of ${setting} (T591): ${brick.size.join(' × ')} bays of ${C} × ${C} × ${H} voxels, written by`,
    `     tools/bricks/seme.ts from its builder; B is the air. The kernel runs it and reads its faces from the voxels (src/kernel/bricks.ts). -->`,
    `<sequence values="B${used.join('')}" size="${b.X} ${b.Y} ${b.Z}" name="${brick.name}">`,
    ...used.map((ch) => `  <color symbol="${ch}" value="${LETTERS[ch].color}" name="${LETTERS[ch].name}"/>`),
    ...boxes.map((x) => `  <box at="${num(x.x + (x.w - 1) / 2)} ${num(x.y + (x.d - 1) / 2)} ${x.z}" size="${x.w} ${x.d} ${x.h}" color="${x.ch}"/>`),
    // A program has a node at least: the air is a box of air.
    ...(boxes.length ? [] : ['  <box at="0 0 0" size="1 1 1" color="B"/>']),
    '</sequence>',
    '',
  ];
  return lines.join('\n');
}

/** The files of the seed's structural sets, path → content (universe-relative). */
export function seedFiles(): Record<string, string> {
  const out: Record<string, string> = {};
  for (const setting of Object.keys(KITS) as Setting[]) {
    const bricks = structuralSet(KITS[setting]);
    const dir = `modules/bricks.${setting}/`;
    const manifest = {
      id: `bricks.${setting}`,
      name: TITLES[setting],
      kind: 'data',
      version: '0.1.0',
      origin: 'seme',
      description: DESCRIPTIONS[setting],
      bricks: {
        setting,
        letters: Object.fromEntries(Object.entries(LETTERS).map(([ch, l]) => [ch, { name: l.name, color: l.color, ...(l.own ? { own: l.own } : {}) }])),
        bricks: bricks.map((b) => ({
          name: b.name,
          family: b.family,
          size: b.size,
          weight: b.weight,
          indoor: b.indoor,
          covered: b.covered,
          ...(b.spans ? { spans: true } : {}),
          ...(b.shaft ? { shaft: b.shaft } : {}),
          roles: b.roles,
          ...(b.walk ? { walk: b.walk } : {}),
          ...(b.void ? { void: b.void } : {}),
          tags: b.tags,
          ...(b.props?.length ? { props: b.props } : {}),
          note: b.note,
          program: `bricks/${b.name}.xml`,
        })),
      },
    };
    out[`${dir}manifest.json`] = JSON.stringify(manifest, null, 2) + '\n';
    for (const b of bricks) out[`${dir}bricks/${b.name}.xml`] = programOf(setting, b);
  }
  return out;
}
