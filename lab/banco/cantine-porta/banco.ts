// T820: why a body did not go down to the cellar of the structures sent back for it, and what the kernel makes of each now. For every program kept by
// `estrai.mjs` (nothing is asked of a model): the seed it fell at as the program leaves it (where the walk stops), the way the kernel opens
// (`houseCellar`), and whether the program passes the Sculptor's checks as it is (`checkProgram`), else for what it goes back now.
//   npx vite-node lab/banco/cantine-porta/banco.ts -- lab/out/t820/rimandate.json <mondi-t743/universes> [--json f]
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { bundledFiles } from '../../../src/kernel/bundle';
import { checkProgram, checkSeed, filesOf, withoutRootDensity, withoutSize } from '../../../src/kernel/agents/sculptor';
import { houseCellar } from '../../../src/kernel/cellar';
import { headroomAbove, holesOf, stepOf, walkIn } from '../../../src/kernel/forms';
import { instanceSeed } from '../../../src/kernel/rng';
import { boxOf, classOf } from '../../../src/mj/classes';
import { compileMjx } from '../../../src/mj/model';
import { runMjx } from '../../../src/mj/run';

const args = process.argv.slice(2).filter((a) => a !== '--');
const rows = JSON.parse(readFileSync(args[0], 'utf8')) as Array<{ id: string; universe: string; name: string; size?: string; cellar: number; dwelling: boolean; why: string; xml: string }>;
const parts: Record<string, Record<string, string>> = {};
/** The seed's files and the parts of the world the universe took from its own models. */
const filesFor = (u: string) =>
  (parts[u] ??= { ...bundledFiles, ...Object.fromEntries(readdirSync(`${args[1]}/${u}/models`).filter((f) => /^part-.*\.xml$/.test(f)).map((f) => [`models/${f}`, readFileSync(`${args[1]}/${u}/models/${f}`, 'utf8')])) });
const cls = classOf('structure')!;
const VPT = 16, BASE = 20;
const count = (n: Record<string, number>, k: string) => (n[k] = (n[k] ?? 0) + 1);
const causes: Record<string, number> = {}, ways: Record<string, number> = {}, later: Record<string, number> = {};
const out: Array<Record<string, unknown>> = [];
for (const r of rows) {
  const files = filesOf(r.xml, filesFor(r.universe));
  const seed = Number(/seme (\d)/.exec(r.why)?.[1] ?? 1);
  const [X, Y, Z] = boxOf(cls, undefined);
  const m = compileMjx(withoutSize(withoutRootDensity(r.xml)), { size: [X, Y, Z + BASE], base: BASE, files });
  const g = runMjx(m, instanceSeed(seed), { deadline: 20_000 }).grid;
  const pal = m.program.palette, step = stepOf(VPT);
  const walk = walkIn(g, pal, VPT, BASE, m.actions, seed);
  const hole = holesOf(g, pal, BASE)!;
  const here = new Set(walk.celle.filter((c) => Math.abs(c.z - BASE) <= step && headroomAbove(walk.levels, c.x + c.y * X, c.z) !== undefined).map((c) => c.x + c.y * X));
  // Where one comes up from the cellar: a walk from every place a body stands down there.
  const down: Array<[number, number, number]> = [];
  for (let i = 0; i < X * Y; i++) if (hole[i]) for (let l = walk.levels.start[i]; l < walk.levels.start[i + 1]; l++) if (walk.levels.z[l] < BASE - step && !walk.blocks(i % X, Math.floor(i / X), walk.levels.z[l])) down.push([i % X, Math.floor(i / X), walk.levels.z[l]]);
  const up = down.length ? walkIn(g, pal, VPT, BASE, m.actions, seed, { from: down, jumps: false }).celle.filter((c) => Math.abs(c.z - BASE) <= step) : [];
  const trod = walk.celle.some((c) => c.z < BASE - step);
  const cause = !here.size ? 'dalla porta di casa non si entra' : trod ? 'larga quanto la sua scala: giù non c’è dove stare' : up.length ? 'la scala sbuca dove la porta non arriva' : 'sopra la cantina non c’è pavimento, o la scala non sale';
  const now = houseCellar(g, pal, VPT, BASE, m.actions, seed);
  const opts = { dwelling: r.dwelling, cellar: r.cellar };
  const c = checkProgram(r.xml, cls, r.size, files, opts);
  // How many of the four seeds hold as they are.
  const seeds = [1, 2, 3, 4].filter((s) => !checkSeed(r.xml, cls, r.size, s, files, opts)).length;
  const way = c.error && /cantina:/.test(c.error) ? 'non si apre' : ({ foot: 'il piede della scala', door: 'una porta nel muro', stair: 'la scala spostata' } as const)[now?.way as 'foot'] ?? 'allargata e basta';
  count(causes, cause);
  count(ways, way);
  if (c.error) for (const k of new Set(c.error.replace(/^taglia [^:]*: /, '').split('; ').map((t) => t.split(':')[0]))) count(later, k);
  out.push({ id: r.id, universe: r.universe, name: r.name, before: r.why, cause, way, seeds, passes: !c.error, ...(c.error ? { now: c.error } : {}) });
  console.log(`${r.id} ${r.universe.padEnd(10)} ${r.name.slice(0, 44).padEnd(44)} ${cause} → ${way}; ${c.error ? `torna (${seeds} semi su 4 reggono): ${c.error.slice(0, 110)}` : 'ENTRA'}`);
}
console.log('\nPerché non si scendeva:', causes, '\nChe cosa apre il kernel:', ways, `\nEntrano senza un'altra risposta: ${out.filter((o) => o.passes).length} su ${rows.length}; gli altri tornano per`, later);
if (args.includes('--json')) writeFileSync(args[args.indexOf('--json') + 1], `${JSON.stringify(out, null, 1)}\n`);
