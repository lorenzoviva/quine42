// The openings of the seed (T725, ADR-0392; C3 of docs/design/catena-delle-scale.md § 5.1): six for every setting with complexes (the portone of
// two leaves, the door of a home, the door between two rooms, the glazed door of a shop, the shutter of a garage, the French window), the
// floor offline and the Sculptor's examples. Each a program of the class `opening` (src/mj/classes.ts): the leaf shut, filling its box across
// (x the opening's width, y its thickness, z its height), L the leaf (the kernel gives it the building's colour), G glass, F the frame and the
// edges, K brass, R iron; the seed picks the height of one more rail. Their tags go in `models/index.json` (`ModelInfo.opening`).
//
//   npx vite-node --script tools/bricks/aperture.ts            writes universe/models/opening-*.xml and their entries
//   npx vite-node --script tools/bricks/aperture.ts -- --check  says what differs, writes nothing (exit 1)

import fs from 'node:fs';
import path from 'node:path';
import { openingModelId, type OpeningHow, type OpeningStuff, type OpeningTags, type OpeningType } from '../../src/kernel/openings';

const W = 20, D = 4, H = 40;
/** The leaf's two layers across (y); the layers before and behind it are air. */
const Y0 = 1, Y1 = 2;

interface Palette {
  L: string;
  F: string;
  G?: string;
  K?: string;
  R?: string;
}

/** A box of a letter (inclusive voxels), over the leaf's two layers unless said. */
interface Box {
  x0: number;
  x1: number;
  z0: number;
  z1: number;
  c: string;
  y0?: number;
  y1?: number;
}

/** What a seed opening is: its tags, its name in the world's language, its colours, its boxes, the rail the seed places. */
export interface SeedOpening {
  setting: string;
  type: OpeningType;
  name: string;
  how: OpeningHow;
  stuff: OpeningStuff[];
  colours: Palette;
  boxes: Box[];
  /** One more rail across the leaf, of letter `c`, from `x` rightwards over the leaf, at one of the heights `zs` the seed picks. */
  rail: { zs: number[]; c: string; x: number };
}

const box = (x0: number, x1: number, z0: number, z1: number, c: string, more: Partial<Box> = {}): Box => ({ x0, x1, z0, z1, c, ...more });
/** The edges of a leaf (its frame): the two stiles, the top and the bottom rail. */
const edges = (c = 'F', w = 1): Box[] => [box(0, w - 1, 0, H - 1, c), box(W - w, W - 1, 0, H - 1, c), box(0, W - 1, H - w, H - 1, c), box(0, W - 1, 0, w - 1, c)];
/** The two leaves of a fold meet in the middle: their stiles. */
const meeting = (c = 'F'): Box => box(W / 2 - 1, W / 2, 0, H - 1, c);
/** Rails across a leaf at heights. */
const rails = (zs: number[], c = 'F', from = 1, to = W - 2): Box[] => zs.map((z) => box(from, to, z, z, c));
/** Planks: a darker line every `n` voxels across. */
const planks = (n: number, c: string): Box[] => Array.from({ length: W }, (_v, x) => x).filter((x) => x > 0 && x < W - 1 && x % n === 0).map((x) => box(x, x, 1, H - 2, c));
/** The slats of a shutter: a line every `n` voxels up. */
const slats = (n: number, c: string): Box[] => Array.from({ length: H }, (_v, z) => z).filter((z) => z > 2 && z < H - 2 && z % n === 0).map((z) => box(1, W - 2, z, z, c));
/** Studs of iron or brass, in a grid. */
const studs = (xs: number[], zs: number[], c: string): Box[] => xs.flatMap((x) => zs.map((z) => box(x, x, z, z, c)));

export const SEED: SeedOpening[] = [
  // ---- neapolis: the modern city, painted wood and steel, the rolling shutter
  { setting: 'neapolis', type: 'main', name: 'portone di legno a due ante', how: 'fold', stuff: ['wood'], colours: { L: '5a3a22', F: '3e2614', G: '9fc4d8', K: 'c8a040' }, boxes: [...edges(), meeting(), ...rails([12]), box(1, W - 2, 33, 37, 'G'), meeting(), ...rails([32]), box(7, 8, 17, 18, 'K'), box(11, 12, 17, 18, 'K')], rail: { zs: [24, 27], c: 'F', x: 1 } },
  { setting: 'neapolis', type: 'front', name: 'porta di casa blindata', how: 'swing', stuff: ['wood', 'steel'], colours: { L: '6b4a30', F: '4a3220', K: 'c8a040' }, boxes: [...edges(), box(4, 15, 6, 6, 'F'), box(4, 15, 33, 33, 'F'), box(4, 4, 6, 33, 'F'), box(15, 15, 6, 33, 'F'), box(16, 17, 18, 19, 'K'), box(9, 10, 30, 30, 'K')], rail: { zs: [14, 20, 26], c: 'F', x: 5 } },
  { setting: 'neapolis', type: 'inner', name: 'porta di legno chiaro', how: 'swing', stuff: ['wood'], colours: { L: 'c9a878', F: 'b08e60', G: 'c8dce8', K: 'b0b0b0' }, boxes: [...edges(), box(4, 15, 24, 35, 'G'), box(3, 16, 23, 23, 'F'), box(3, 16, 36, 36, 'F'), box(16, 17, 18, 18, 'K')], rail: { zs: [8, 12], c: 'F', x: 1 } },
  { setting: 'neapolis', type: 'shop', name: 'porta a vetri della bottega', how: 'swing', stuff: ['glass', 'steel'], colours: { L: '8a8a8a', F: '5a5a5a', G: '9fc4d8', K: 'd8d8d8' }, boxes: [box(2, W - 3, 10, H - 3, 'G'), ...edges('F', 2), ...rails([10]), box(15, 15, 13, 24, 'K')], rail: { zs: [4, 6], c: 'F', x: 2 } },
  { setting: 'neapolis', type: 'garage', name: 'serranda di lamiera', how: 'roll', stuff: ['steel'], colours: { L: '9a9a94', F: '5a5a56', R: '6e6e68', K: '3a3a3a' }, boxes: [...slats(3, 'R'), box(0, W - 1, 0, 1, 'F'), box(0, 0, 0, H - 1, 'F'), box(W - 1, W - 1, 0, H - 1, 'F'), box(9, 10, 2, 2, 'K')], rail: { zs: [4, 7, 10], c: 'K', x: 1 } },
  { setting: 'neapolis', type: 'terrace', name: 'portafinestra a due ante', how: 'fold', stuff: ['glass', 'wood'], colours: { L: 'e8e4d8', F: 'f2efe6', G: '9fc4d8', K: 'c8a040' }, boxes: [box(2, W / 2 - 2, 8, H - 3, 'G'), box(W / 2 + 1, W - 3, 8, H - 3, 'G'), ...edges('F', 2), meeting(), ...rails([8]), box(8, 8, 18, 19, 'K')], rail: { zs: [3, 5], c: 'F', x: 2 } },
  // ---- aurora: the medieval town, planks and iron
  { setting: 'aurora', type: 'main', name: 'portone di quercia chiodato', how: 'fold', stuff: ['wood', 'iron'], colours: { L: '5e3c22', F: '3e2614', R: '2e2e2e', K: '8a6a30' }, boxes: [...edges(), ...planks(3, 'F'), meeting(), ...rails([8, 30], 'R'), ...studs([2, 5, 14, 17], [4, 14, 24, 35], 'R'), box(7, 7, 19, 20, 'K'), box(12, 12, 19, 20, 'K')], rail: { zs: [16, 22], c: 'R', x: 1 } },
  { setting: 'aurora', type: 'front', name: 'porta di assi con le bandelle', how: 'swing', stuff: ['wood', 'iron'], colours: { L: '6e4a2a', F: '4a3018', R: '2e2e2e', K: '2e2e2e' }, boxes: [...edges(), ...planks(4, 'F'), ...rails([7, 31], 'R', 1, 14), box(15, 16, 19, 20, 'K')], rail: { zs: [15, 23], c: 'R', x: 1 } },
  { setting: 'aurora', type: 'inner', name: 'porta di assi chiare', how: 'swing', stuff: ['wood'], colours: { L: 'a07a4a', F: '7a5832', K: '2e2e2e' }, boxes: [...edges(), ...planks(5, 'F'), box(15, 15, 19, 19, 'K')], rail: { zs: [9, 13, 29], c: 'F', x: 1 } },
  { setting: 'aurora', type: 'shop', name: 'porta della bottega coi vetri piombati', how: 'swing', stuff: ['wood', 'glass'], colours: { L: '6e4a2a', F: '3e2614', G: 'b8c8a8', K: '2e2e2e' }, boxes: [box(2, W - 3, 18, H - 3, 'G'), ...edges('F', 2), ...rails([17, 27]), box(9, 10, 18, H - 3, 'F'), box(15, 16, 12, 13, 'K')], rail: { zs: [6, 9], c: 'F', x: 2 } },
  { setting: 'aurora', type: 'garage', name: 'porte della rimessa', how: 'fold', stuff: ['wood', 'iron'], colours: { L: '6a4a2c', F: '4a3018', R: '2e2e2e' }, boxes: [...edges(), ...planks(3, 'F'), meeting(), ...rails([6, 32], 'R')], rail: { zs: [17, 20], c: 'R', x: 1 } },
  { setting: 'aurora', type: 'terrace', name: 'portafinestra a piccoli vetri', how: 'fold', stuff: ['wood', 'glass'], colours: { L: '7a5836', F: '5a3c22', G: 'b8c8a8' }, boxes: [box(2, W - 3, 10, H - 3, 'G'), ...edges('F', 2), meeting(), ...rails([10, 20, 30]), box(5, 5, 10, H - 3, 'F'), box(14, 14, 10, H - 3, 'F')], rail: { zs: [4, 6], c: 'F', x: 2 } },
  // ---- steampunk: the Victorian works, dark wood, brass and iron
  { setting: 'steampunk', type: 'main', name: 'portone con le borchie di ottone', how: 'fold', stuff: ['wood', 'iron'], colours: { L: '3e2a1c', F: '2a1c12', G: 'e8c070', K: 'c8a040', R: '2a2a2a' }, boxes: [...edges(), box(1, W - 2, 32, 37, 'G'), ...rails([31]), box(5, 5, 32, 37, 'F'), box(14, 14, 32, 37, 'F'), meeting(), ...rails([10], 'R'), box(6, 7, 17, 18, 'K'), box(12, 13, 17, 18, 'K'), ...studs([2, 17], [5, 15, 25], 'K')], rail: { zs: [21, 24], c: 'R', x: 1 } },
  { setting: 'steampunk', type: 'front', name: 'porta col batacchio di ottone', how: 'swing', stuff: ['wood'], colours: { L: '4a2e1e', F: '2e1c10', G: 'e8c070', K: 'c8a040' }, boxes: [...edges(), box(3, 16, 32, 36, 'G'), box(3, 16, 31, 31, 'F'), ...rails([13]), box(15, 16, 17, 18, 'K'), box(9, 10, 24, 25, 'K')], rail: { zs: [5, 27], c: 'F', x: 1 } },
  { setting: 'steampunk', type: 'inner', name: 'porta di noce', how: 'swing', stuff: ['wood'], colours: { L: '6a4428', F: '4a2e1a', K: 'c8a040' }, boxes: [...edges(), box(4, 15, 5, 5, 'F'), box(4, 15, 34, 34, 'F'), box(4, 4, 5, 34, 'F'), box(15, 15, 5, 34, 'F'), box(16, 17, 18, 18, 'K')], rail: { zs: [12, 20, 26], c: 'F', x: 5 } },
  { setting: 'steampunk', type: 'shop', name: 'porta a vetri con le sbarre di ottone', how: 'swing', stuff: ['glass', 'iron'], colours: { L: '2a2a2a', F: '1c1c1c', G: 'e8c070', K: 'c8a040' }, boxes: [box(2, W - 3, 9, H - 3, 'G'), ...edges('F', 2), ...rails([8]), box(14, 15, 16, 24, 'K')], rail: { zs: [3, 5], c: 'K', x: 2 } },
  { setting: 'steampunk', type: 'garage', name: 'saracinesca di ferro', how: 'roll', stuff: ['iron'], colours: { L: '4a4a46', F: '2a2a28', R: '323230', K: 'c8a040' }, boxes: [...slats(2, 'R'), box(0, W - 1, 0, 1, 'F'), box(0, 0, 0, H - 1, 'F'), box(W - 1, W - 1, 0, H - 1, 'F')], rail: { zs: [3, 5, 7], c: 'K', x: 1 } },
  { setting: 'steampunk', type: 'terrace', name: 'portafinestra coi telai di ghisa', how: 'fold', stuff: ['glass', 'iron'], colours: { L: '2e2e2e', F: '1e1e1e', G: 'e8c070', K: 'c8a040' }, boxes: [box(2, W - 3, 6, H - 3, 'G'), ...edges('F', 2), meeting(), ...rails([6, 21]), box(5, 5, 6, H - 3, 'F'), box(14, 14, 6, H - 3, 'F'), box(8, 8, 17, 18, 'K')], rail: { zs: [3, 4], c: 'F', x: 2 } },
];

const NAMES: Record<string, string> = { L: 'anta', F: 'telaio', G: 'vetro della porta', K: 'ottone', R: 'ferro' };

/** A box as the engine draws it: centred at (x, y), from z up (`at`, `size`). */
function boxXml(b: Box): string {
  const y0 = b.y0 ?? Y0, y1 = b.y1 ?? Y1;
  return `<box at="${(b.x0 + b.x1) / 2} ${(y0 + y1) / 2} ${b.z0}" size="${b.x1 - b.x0 + 1} ${y1 - y0 + 1} ${b.z1 - b.z0 + 1}" color="${b.c}"/>`;
}

/**
 * The program of a seed opening: the leaf in its two layers, its frame and its details, and the rail the seed places: a mark at every height it
 * may stand (on the leaf, at `x`), one of them kept (`<one>`), the others the leaf again, the kept one grown rightwards over the leaf and into
 * its second layer, then the rail's letter.
 */
export function openingProgram(o: SeedOpening): string {
  const letters = (['L', 'F', 'G', 'K', 'R'] as const).filter((k) => o.colours[k]);
  const lines: string[] = [];
  lines.push(`<!-- ${o.name} (${o.setting}, ${o.type}): an opening of the seed, written by tools/bricks/aperture.ts (T725, ADR-0392). The leaf shut,`);
  lines.push(`     filling its box across (x the width, y its two layers, z the height); L the leaf (the kernel gives it the building's colour),`);
  lines.push(`     G glass, F the frame, K brass, R iron. The seed picks the height of one more rail. -->`);
  lines.push(`<sequence values="B${letters.join('')}ab" size="${W} ${D} ${H}" symmetry="()" name="${o.name}">`);
  for (const k of letters) lines.push(`  <color symbol="${k}" value="${o.colours[k]}" name="${NAMES[k]}"/>`);
  lines.push(`  <color symbol="a" hidden="True" name="dove può stare il traverso"/><color symbol="b" hidden="True" name="il traverso scelto"/>`);
  lines.push(`  <!-- The leaf: its whole box across, in its two layers; its frame and its details -->`);
  lines.push(`  ${boxXml(box(0, W - 1, 0, H - 1, 'L'))}`);
  for (const b of o.boxes) lines.push(`  ${boxXml(b)}`);
  lines.push(`  <!-- The rail the seed places: a mark at every height it may stand, one kept, the others the leaf again -->`);
  for (const z of o.rail.zs) lines.push(`  <box at="${o.rail.x} ${Y0} ${z}" size="1 1 1" color="a" on="L"/>`);
  lines.push(`  <one in="a" out="b" steps="1"/>`);
  lines.push(`  <all in="a" out="L"/>`);
  lines.push(`  <!-- The kept one grows across the leaf and into its second layer, then it is the rail -->`);
  lines.push(`  <all in="bL" out="bb"/>`);
  lines.push(`  <all in="b/L" out="b/b"/>`);
  lines.push(`  <all in="b" out="${o.rail.c}"/>`);
  lines.push(`</sequence>`);
  return lines.join('\n') + '\n';
}

/** The entry of a seed opening in `models/index.json`. */
export function openingEntry(o: SeedOpening): { class: string; name: string; author: string; opening: OpeningTags } {
  return { class: 'opening', name: o.name, author: 'procedurale, a mano (Claude Code, T725)', opening: { type: o.type, light: 14, how: o.how, stuff: [...o.stuff], setting: o.setting } };
}

const ROOT = path.resolve(path.dirname(decodeURIComponent(new URL(import.meta.url).pathname).replace(/^\/([A-Za-z]:)/, '$1')), '../..');

function main(): void {
  const check = process.argv.includes('--check');
  const models = path.join(ROOT, 'universe/models');
  const indexPath = path.join(models, 'index.json');
  const index = JSON.parse(fs.readFileSync(indexPath, 'utf8')) as Record<string, unknown>;
  const differ: string[] = [];
  for (const o of SEED) {
    const id = openingModelId(o.setting, o.type);
    const file = path.join(models, `${id}.xml`);
    const xml = openingProgram(o);
    if (!fs.existsSync(file) || fs.readFileSync(file, 'utf8') !== xml) differ.push(`${id}.xml`);
    if (!check) fs.writeFileSync(file, xml);
    const entry = openingEntry(o);
    if (JSON.stringify(index[id]) !== JSON.stringify(entry)) differ.push(`index.json → ${id}`);
    index[id] = entry;
  }
  if (check) {
    if (differ.length) {
      console.log(`diverso dal costruttore: ${differ.join(', ')}`);
      process.exit(1);
    }
    console.log('le aperture del seme sono quelle del costruttore');
    return;
  }
  fs.writeFileSync(indexPath, JSON.stringify(index, null, 1) + '\n');
  console.log(`scritte ${SEED.length} aperture (${differ.length} cambiate)`);
}

if (process.argv[1] && /aperture\.ts$/.test(process.argv[1])) main();
