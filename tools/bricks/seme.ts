// Writes the structural sets of the seed (T591, ADR-0295): one module a setting, universe/modules/bricks.<setting>/, its manifest with the
// set (`bricks`, the format of src/kernel/bricks.ts) and a MarkovJunior program of boxes for every brick in bricks/<name>.xml (rule 11).
// The programs come from the builders (builders.ts): the voxels of a brick cut into the fewest boxes of one letter this greedy pass finds,
// so a program redraws its brick exactly. The kernel reads only what is written here.
//
//   npx vite-node --script tools/bricks/scrivi.ts             writes the modules
//   npx vite-node --script tools/bricks/scrivi.ts -- --check  says whether the seed is what the builders write (tests/bricks.test.ts does too)

import { Block, C, H, KITS, LETTERS, structuralSet, type Setting, type ToolBrick } from './builders';
import { massingsOf, OUTSIDE, PREMISES, QUARTERS, STOREYS, TYPOLOGIES, UNDER_PREMISES, WORK_PREMISES } from './massings';
import { PLANS, TYPOLOGY_PLANS, UNITS, planFilesOf } from './plans';
import { UNDER_LETTERS_OF, UNDER_NETS_OF, underBricks } from './under';
import { UNDER_PROGRAMS } from './undermassing';

/** What a setting is called in the module, in the world's language. */
const TITLES: Record<Setting, string> = {
  neapolis: 'Il set strutturale di Neapolis',
  aurora: 'Il set strutturale di Aurora',
  steampunk: 'Il set strutturale dello steampunk',
};
const DESCRIPTIONS: Record<Setting, string> = {
  neapolis: 'Le stanze, i corridoi, la tromba delle scale, i soppalchi, i portici, i cortili, i giardini e i terrazzi dei palazzi di Neapolis: la struttura soltanto, l’aspetto lo dà la tipologia di ogni edificio.',
  aurora: 'Le stanze, la tromba delle scale, i soppalchi di legno, il profferlo, i vialetti e i giardini col recinto delle case di Aurora: la struttura soltanto.',
  steampunk: 'Le stanze delle case strette a schiera, la tromba delle scale, i soppalchi di ferro, la scala d’emergenza di ferro scuro, i terrazzini con la ringhiera di ferro, i ponti ad arco di ferro battuto, i cortili: la struttura soltanto.',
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

/** The colour of a letter in a setting (T592): the ground and the parts a building repaints, as they stand outside any building, are the setting's. */
const colourOf = (setting: Setting, ch: string): string => OUTSIDE[setting][ch] ?? LETTERS[ch].color;

/** The program of a brick: its letters with their colours, its boxes (`at` the centre of the base, as the dialect says). */
export function programOf(setting: Setting, brick: ToolBrick): string {
  const b = brick.build();
  const boxes = boxesOf(b);
  const used = Object.keys(LETTERS).filter((ch) => boxes.some((x) => x.ch === ch));
  const lines = [
    `<!-- Brick "${brick.name}" of the structural set of ${setting} (T591): ${brick.size.join(' × ')} bays of ${C} × ${C} × ${H} voxels, written by`,
    `     tools/bricks/seme.ts from its builder; B is the air. The kernel runs it and reads its faces from the voxels (src/kernel/bricks.ts). -->`,
    `<sequence values="B${used.join('')}" size="${b.X} ${b.Y} ${b.Z}" name="${brick.name}">`,
    ...used.map((ch) => `  <color symbol="${ch}" value="${colourOf(setting, ch)}" name="${LETTERS[ch].name}"/>`),
    ...boxes.map((x) => `  <box at="${num(x.x + (x.w - 1) / 2)} ${num(x.y + (x.d - 1) / 2)} ${x.z}" size="${x.w} ${x.d} ${x.h}" color="${x.ch}"/>`),
    // A program has a node at least: the air is a box of air.
    ...(boxes.length ? [] : ['  <box at="0 0 0" size="1 1 1" color="B"/>']),
    '</sequence>',
    '',
  ];
  return lines.join('\n');
}

/** The program of a brick of the underground (T611): its letters with their colours (the underground's of its setting, T614), its boxes. */
export function underProgramOf(brick: ToolBrick, setting: Setting = 'neapolis'): string {
  const b = brick.build();
  const boxes = boxesOf(b);
  const UNDER_LETTERS = UNDER_LETTERS_OF[setting];
  const used = Object.keys(UNDER_LETTERS).filter((ch) => boxes.some((x) => x.ch === ch));
  return [
    `<!-- Brick "${brick.name}" of the structural set of the underground of ${setting} (T611): ${brick.size.join(' × ')} bays of ${C} × ${C} × ${H} voxels,`,
    `     written by tools/bricks/seme.ts from its builder (tools/bricks/under.ts); B is the air. The kernel runs it and reads its faces. -->`,
    `<sequence values="B${used.join('')}" size="${b.X} ${b.Y} ${b.Z}" name="${brick.name}">`,
    ...used.map((ch) => `  <color symbol="${ch}" value="${UNDER_LETTERS[ch].color}" name="${UNDER_LETTERS[ch].name}"/>`),
    ...boxes.map((x) => `  <box at="${num(x.x + (x.w - 1) / 2)} ${num(x.y + (x.d - 1) / 2)} ${x.z}" size="${x.w} ${x.d} ${x.h}" color="${x.ch}"/>`),
    ...(boxes.length ? [] : ['  <box at="0 0 0" size="1 1 1" color="B"/>']),
    '</sequence>',
    '',
  ].join('\n');
}

/** The bricks of a set as the manifest says them (without their builders), their programs in `dir` of the module. */
const specOf = (bricks: ToolBrick[], dir: string) =>
  bricks.map((b) => ({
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
    program: `${dir}/${b.name}.xml`,
  }));

/**
 * The settings whose module has the set of the underground: neapolis's cellars, sewers and metro of T598 (T611, U1), aurora's cellars and
 * crypts and the steampunk's sewers and steam galleries (T614, U4).
 */
const UNDER: Partial<Record<Setting, () => ToolBrick[]>> = { neapolis: () => underBricks('neapolis'), aurora: () => underBricks('aurora'), steampunk: () => underBricks('steampunk') };

/** The program of a massing as the module keeps it: a comment that says where it comes from, then the program. */
function massingProgram(setting: Setting, file: string, xml: string): string {
  return [
    `<!-- Massing "${file}" of the complexes of ${setting} (T592, from the fifth trial T568): a MarkovJunior program on the grid of bays the kernel`,
    `     prepares (src/kernel/complex.ts, preparedGround), with the layer of the buildings on top and the choice of every building's typology;`,
    `     written by tools/bricks/massings.ts. -->`,
    xml,
    '',
  ].join('\n');
}

/** A program of the plans as the module keeps it (T723): a comment that says where it comes from, then the program. */
function planProgram(setting: Setting, path: string, xml: string): string {
  return [
    `<!-- "${path}" of the plans of the complexes of ${setting} (T723, ADR-0386): a MarkovJunior program on a sheet the kernel prepares`,
    `     (src/kernel/complexplan.ts: the sheet of a storey, the sheet of a unit; a cell a bay); written by tools/bricks/plans.ts. -->`,
    xml,
    '',
  ].join('\n');
}

/** The program of the underground of a massing as the module keeps it (T612): a comment that says where it comes from, then the program. */
function underMassingProgram(setting: Setting, file: string, xml: string): string {
  return [
    `<!-- The underground "${file}" of the complexes of ${setting} (T612): a MarkovJunior program on the grid the kernel prepares under a complex`,
    `     (src/kernel/complexunder.ts, preparedUnder: z 0 the metro, z 1 right under the street, z 2 the projection of the complex); the mouths`,
    `     first, then the networks grown from their stairs, the cellars last. Written by tools/bricks/undermassing.ts. -->`,
    xml,
    '',
  ].join('\n');
}

/** The files of the seed's structural sets, path → content (universe-relative). */
export function seedFiles(): Record<string, string> {
  const out: Record<string, string> = {};
  for (const setting of Object.keys(KITS) as Setting[]) {
    const bricks = structuralSet(KITS[setting]);
    const massings = massingsOf(setting);
    const under = UNDER[setting]?.();
    const dir = `modules/bricks.${setting}/`;
    const manifest = {
      id: `bricks.${setting}`,
      name: TITLES[setting],
      kind: 'data',
      version: '0.1.0',
      description: DESCRIPTIONS[setting],
      bricks: {
        setting,
        // The height of a storey of its complexes (T592, D3 A: per universe).
        storey: STOREYS[setting],
        letters: Object.fromEntries(Object.entries(LETTERS).map(([ch, l]) => [ch, { name: l.name, color: colourOf(setting, ch), ...(l.own ? { own: l.own } : {}) }])),
        bricks: specOf(bricks, 'bricks'),
      },
      // The set of the underground (T611, U1), beside the surface's: its letters, its bricks, its programs in under/.
      ...(under ? { under: { setting, layer: 'under', letters: UNDER_LETTERS_OF[setting], bricks: specOf(under, 'under') } } : {}),
      // The massings and the typologies of its complexes (T592, M2, beside the set: the author's D9 to T568), their programs in massings/.
      massings: massings.map((m) => ({ name: m.name, concept: m.concept, ground: m.ground, program: `massings/${m.file}.xml`, layers: m.layers, weight: m.weight, ...(m.flow ? { flow: m.flow } : {}), ...(m.premises ? { premises: m.premises } : {}), ...(m.body ? { body: m.body } : {}), ...(m.landmark ? { landmark: true } : {}), ...(m.under && under ? { under: `massings/${m.under}.xml` } : {}), ...(m.typology ? { typology: m.typology } : {}), ...(m.typologies ? { typologies: m.typologies } : {}), ...(m.wings ? { wings: m.wings } : {}), ...(m.props ? { props: m.props } : {}) })),
      // Every typology with the programs of its storeys (T723, C1: `plan`), by the names of `plans` below.
      typologies: TYPOLOGIES[setting].map((t) => (TYPOLOGY_PLANS[setting][t.id] ? { ...t, plan: TYPOLOGY_PLANS[setting][t.id] } : t)),
      // The author's premises for the setting (T594, M4): what every massing of the module keeps, the seed's and the Architect's.
      premises: PREMISES[setting],
      // The quarters (T595, M5): the concentrations of the massings and of the typologies the regions of the world choose among.
      quarters: QUARTERS[setting],
      // The author's premises for its great works (T846): the roles a land of it may ask a whole work of.
      workPremises: WORK_PREMISES[setting],
      // The author's premises for its undergrounds (T614, U4): the networks they dig, the share of the cores with a cellar.
      ...(under ? { underPremises: UNDER_PREMISES[setting] } : {}),
      // The plans of its complexes (T723, C1; ADR-0386): the kinds of unit and the programs of the storeys, their programs in plans/.
      units: UNITS[setting],
      plans: PLANS[setting],
    };
    out[`${dir}manifest.json`] = JSON.stringify(manifest, null, 2) + '\n';
    for (const b of bricks) out[`${dir}bricks/${b.name}.xml`] = programOf(setting, b);
    for (const b of under ?? []) out[`${dir}under/${b.name}.xml`] = underProgramOf(b, setting);
    for (const m of massings) out[`${dir}massings/${m.file}.xml`] = massingProgram(setting, m.file, m.xml);
    for (const [path, xml] of Object.entries(planFilesOf(setting))) out[dir + path] = planProgram(setting, path, xml);
    // The programs of the underground (T612), one a file however many massings share it.
    for (const file of new Set(under ? massings.flatMap((m) => (m.under ? [m.under] : [])) : [])) out[`${dir}massings/${file}.xml`] = underMassingProgram(setting, file, UNDER_PROGRAMS[file]({ cellars: UNDER_NETS_OF[setting].cellar, sewer: UNDER_NETS_OF[setting].sewer, metro: UNDER_NETS_OF[setting].metro }));
  }
  return out;
}
