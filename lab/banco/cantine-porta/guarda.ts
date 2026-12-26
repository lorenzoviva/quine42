// T820: a house of the bench seen as text, before and after: the plan of the ground storey (+ walked from the door, _ floor nobody's middle stands on, o the
// stairwell, letters what stands there) beside its cellar (+ walked, ^ the stair walked, - air), as the program leaves them and as the kernel opens them.
//   npx vite-node lab/banco/cantine-porta/guarda.ts -- <rimandate.json> <mondi-t743/universes> <fine dell'id> [--seme 1]
import { readFileSync, readdirSync } from 'node:fs';
import { bundledFiles } from '../../../src/kernel/bundle';
import { filesOf, withoutRootDensity, withoutSize } from '../../../src/kernel/agents/sculptor';
import { houseCellar } from '../../../src/kernel/cellar';
import { holesOf, walkIn } from '../../../src/kernel/forms';
import { instanceSeed } from '../../../src/kernel/rng';
import { boxOf, classOf } from '../../../src/mj/classes';
import { colorTable, type VoxelGrid } from '../../../src/mj/mesh';
import { compileMjx } from '../../../src/mj/model';
import { runMjx } from '../../../src/mj/run';

const args = process.argv.slice(2).filter((a) => a !== '--');
const seed = args.includes('--seme') ? Number(args[args.indexOf('--seme') + 1]) : 1;
const r = (JSON.parse(readFileSync(args[0], 'utf8')) as Array<{ id: string; universe: string; name: string; xml: string }>).find((x) => x.id.endsWith(args[2]))!;
const models = `${args[1]}/${r.universe}/models`;
const files = { ...bundledFiles, ...Object.fromEntries(readdirSync(models).filter((f) => /^part-.*\.xml$/.test(f)).map((f) => [`models/${f}`, readFileSync(`${models}/${f}`, 'utf8')])) };
const VPT = 16, BASE = 20;
const [X, Y, Z] = boxOf(classOf('structure')!, undefined), XY = X * Y;
const xml = withoutSize(withoutRootDensity(r.xml));
const m = compileMjx(xml, { size: [X, Y, Z + BASE], base: BASE, files: filesOf(xml, files) });
const grid = runMjx(m, instanceSeed(seed), { deadline: 20_000 }).grid;
const pal = m.program.palette;

/** One character every two voxels each way. */
function plan(g0: VoxelGrid): string[] {
  const w = walkIn(g0, pal, VPT, BASE, m.actions, seed), g = w.g, hole = holesOf(g0, pal, BASE)!, seen = colorTable(g.alphabet, pal);
  const here = new Set<number>(), down = new Set<number>();
  for (const c of w.celle) (c.z < BASE - 3 ? down : c.z <= BASE + 3 ? here : new Set<number>()).add(c.x + c.y * X);
  const out: string[] = [];
  for (let y = 0; y < Y; y += 2) {
    let ground = '', cellar = '';
    for (let x = 0; x < X; x += 2) {
      const i = x + y * X;
      const at = (z: number) => (seen[g.cells[i + z * XY]] ? g.alphabet[g.cells[i + z * XY]] : '');
      ground += at(BASE + 8) || (here.has(i) ? '+' : at(BASE) || at(BASE - 1) ? '_' : hole[i] ? 'o' : ' ');
      cellar += down.has(i) ? (at(8) ? '^' : '+') : at(8) || (hole[i] ? '-' : ' ');
    }
    out.push(`${ground} |${cellar}`);
  }
  return out;
}

const opened = houseCellar(grid, pal, VPT, BASE, m.actions, seed);
console.log(r.id, r.name, '· seme', seed, '→', opened?.way ?? (opened ? 'allargata' : 'niente'));
const before = plan(grid), after = opened ? plan(opened.grid) : [];
before.forEach((line, i) => console.log(line + (after[i] ? `  #  ${after[i]}` : '')));
