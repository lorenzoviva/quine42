// T689: the storeys of the buildings of the complexes, on many seeds, for every massing and quarter of a setting: how many buildings of one,
// two, three storeys and more (the storeys one lives in, `STOREY_LETTERS`, the tallest column of a building as one sees it), and the
// typologies on each; against the universe's distribution (`storeyShares` of the premises, ADR-0364) where it has one. Offline, no calls,
// writes nothing in the universes; the seed's modules or a universe on disk (a copy: its modules as the kernel reads them).
//
//   npx vite-node lab/scripts/piani-complessi.ts -- [universes/<nome>] [--ambientazione aurora] [--semi 200] [--json f]

import { promises as fs } from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { bundledFiles } from '../../src/kernel/bundle';
import { prepareUniverse } from '../../src/kernel/universes';
import { complexModules, moduleFiles, runMassing, storeySharesFor, type ComplexModule } from '../../src/kernel/complex';
import { apartBuildings, STOREY_LETTERS } from '../../src/kernel/massing';
import type { FileMap } from '../../src/kernel/types';

const args = process.argv.filter((a) => a !== '--').slice(2);
const opt = (name: string) => {
  const i = args.indexOf(name);
  return i >= 0 ? args[i + 1] : undefined;
};
const VALUED = ['--json', '--semi', '--ambientazione'];
const dir = args.find((a, i) => !a.startsWith('--') && !VALUED.includes(args[i - 1] ?? ''));
const seeds = Number(opt('--semi') ?? 200);
const setting = opt('--ambientazione');
const jsonOut = opt('--json');

/** The files of a universe on disk as the browser takes them (its maps apart). */
async function filesOf(d: string): Promise<FileMap> {
  const tracked = execFileSync('git', ['ls-files', '-z'], { cwd: d, encoding: 'utf8', maxBuffer: 1e9 }).split('\0').filter(Boolean);
  const raw: Record<string, string> = {};
  for (const p of tracked) if (!p.startsWith('maps/') && !p.startsWith('.')) raw[p] = await fs.readFile(path.join(d, p), 'utf8');
  return prepareUniverse(raw, bundledFiles).files;
}

const pct = (n: number, d: number) => (d ? `${Math.round((100 * n) / d)} %` : '—');
const line = (h: Record<number, number>) => {
  const total = Object.values(h).reduce((a, b) => a + b, 0);
  return Object.keys(h)
    .map(Number)
    .sort((a, b) => a - b)
    .map((s) => `${s} ${s === 1 ? 'piano' : 'piani'} ${pct(h[s], total)}`)
    .join(', ');
};

/** The storeys of every building of a massing run, as one sees them, with its typology. */
function storeysOf(mod: ComplexModule, files: Record<string, string>, massing: string, seed: number, quarter: ComplexModule['quarters'][number] | undefined) {
  const m = mod.massings.find((x) => x.name === massing)!;
  const { massing: g, buildings } = runMassing(mod, m, files[mod.dir + m.program], seed, 10_000, quarter);
  const of = (x: number, y: number) => {
    let n = 0;
    for (let z = 0; z < g.Z; z++) if (STOREY_LETTERS.has(g.letter(x, y, z))) n++;
    return n;
  };
  return apartBuildings(buildings).map((b) => {
    const at = g.building(b.columns[0].x, b.columns[0].y);
    return { storeys: Math.max(0, ...b.columns.map((c) => of(c.x, c.y))), bays: b.columns.length, typology: at >= 0 ? buildings[at].typology.id : '?' };
  });
}

async function main() {
  const files = dir ? await filesOf(dir) : bundledFiles;
  const report: Record<string, unknown> = {};
  console.log(`${dir ?? 'il seme'}: ${seeds} semi per massa e quartiere`);
  for (const mod of complexModules(files)) {
    if (setting && mod.setting !== setting) continue;
    const mf = moduleFiles(files, mod.dir);
    const all: Record<number, number> = {};
    // The same weighed by the bays of ground a building covers: how much of what one sees is of one, two, three storeys.
    const seen: Record<number, number> = {};
    const byTypology: Record<string, Record<number, number>> = {};
    const out: Record<string, unknown> = {};
    for (const m of mod.massings) {
      if (m.body) continue;
      const shares = storeySharesFor(mod, m);
      // The quarters that build this massing, each by its weight; none, the module's own draw.
      const quarters = mod.quarters.filter((q) => (q.massings[m.name] ?? 0) > 0);
      for (const q of quarters.length ? quarters : [undefined]) {
        const h: Record<number, number> = {};
        for (let s = 1; s <= seeds; s++)
          for (const b of storeysOf(mod, mf, m.name, s, q)) {
            h[b.storeys] = (h[b.storeys] ?? 0) + 1;
            all[b.storeys] = (all[b.storeys] ?? 0) + 1;
            seen[b.storeys] = (seen[b.storeys] ?? 0) + b.bays;
            (byTypology[b.typology] ??= {})[b.storeys] = (byTypology[b.typology][b.storeys] ?? 0) + 1;
          }
        const n = Object.values(h).reduce((a, b) => a + b, 0);
        out[`${m.name}${q ? `.${q.name}` : ''}`] = { buildings: n, storeys: h };
        console.log(`  ${mod.setting} ${m.name}${q ? ` nel quartiere ${q.name}` : ''}: ${n} edifici; ${line(h)}${shares ? ` (la premessa: ${line(Object.fromEntries(Object.entries(shares).map(([k, v]) => [k, Math.round(v * 1000)])))})` : ''}`);
      }
    }
    console.log(`  ${mod.setting}, tutte le masse: ${line(all)}; per vani di terra ${line(seen)}`);
    for (const [t, h] of Object.entries(byTypology)) console.log(`    ${t}: ${line(h)}`);
    report[mod.setting] = { massings: out, all, bays: seen, typologies: byTypology, premises: mod.premises ?? null };
  }
  if (jsonOut) {
    await fs.mkdir(path.dirname(jsonOut), { recursive: true });
    await fs.writeFile(jsonOut, JSON.stringify(report, null, 1) + '\n');
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
