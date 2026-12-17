// T710: the open bays of the complexes that their own bricks close (ADR-0363's proof, `ComplexProof.openOut`), in the universes on disk
// (copies, never the originals), offline, writing nothing in them: every complex the world has, woven as the world weaves it at its seed and
// at more seeds, the open bays of the ground a person of the world (`PERSON_R`) does not reach on foot from outside, the bricks around each,
// and (with --mappa) the voxels at the feet around it: what stops a body, where a person's middle goes.
//   npx vite-node lab/scripts/vani-chiusi.ts -- universes/<nome>… [--semi 3] [--mappa] [--intera] [--solo <parte del modello>]
import { promises as fs } from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { bundledFiles } from '../../src/kernel/bundle';
import { prepareUniverse } from '../../src/kernel/universes';
import { Kernel } from '../../src/kernel/kernel';
import { memoryStore } from '../../src/kernel/repo';
import { MockAiModels } from '../../src/kernel/ai/mock';
import { isComplexModel, nextComplexSeed } from '../../src/kernel/complex';
import { BAY } from '../../src/kernel/bricks';
import { PERSON_R, complexGround, runForm, walkIn } from '../../src/kernel/forms';
import type { ChunkRecord, ChunkStore } from '../../src/kernel/chunks';

const args = process.argv.filter((a) => a !== '--').slice(2);
const opt = (name: string) => {
  const i = args.indexOf(name);
  return i >= 0 ? args[i + 1] : undefined;
};
const seeds = Number(opt('--semi') ?? 1);
const map = args.includes('--mappa');
const only = opt('--solo');
const whole = args.includes('--intera');
const dirs = args.filter((a, i) => !a.startsWith('--') && !['--semi', '--solo'].includes(args[i - 1] ?? ''));
const total = { complexes: 0, open: 0, closed: 0, byBrick: new Map<string, number>() };

for (const dir of dirs) await measure(path.resolve(dir));
console.log(`\nin tutto: ${total.complexes} complessi tessuti, ${total.open} vani aperti a terra, chiusi per una persona del mondo ${total.closed}`);
console.log(`per tassello: ${[...total.byBrick].sort((a, b) => b[1] - a[1]).map(([b, n]) => `${b} ${n}`).join(', ') || 'nessuno'}`);
process.exit(0);

async function measure(dir: string): Promise<void> {
  const tracked = execFileSync('git', ['ls-files', '-z'], { cwd: dir, encoding: 'utf8', maxBuffer: 1e9 }).split('\0').filter(Boolean);
  const raw: Record<string, string> = {};
  for (const p of tracked) if (!p.startsWith('maps/') && !p.startsWith('.')) raw[p] = await fs.readFile(path.join(dir, p), 'utf8');
  const up = prepareUniverse(raw, bundledFiles);
  const store: ChunkStore = {
    async load(key) {
      const t = await fs.readFile(path.join(dir, 'maps', `${key.replace(/[:,]/g, '_')}.json`), 'utf8').catch(() => undefined);
      return t ? (JSON.parse(t) as ChunkRecord) : undefined;
    },
    async save() {},
    async clear() {},
  };
  const k = await Kernel.boot({ files: up.files, store: memoryStore(), ai: new MockAiModels(), chunks: store });
  const maps = (await fs.readdir(path.join(dir, 'maps'))).filter((f) => f.endsWith('.json'));
  for (const f of maps) {
    const m = /_(-?\d+)_(-?\d+)\.json$/.exec(f);
    if (m) await k.reloadPlanned(Number(m[1]), Number(m[2]));
  }
  // The bricks the universe took from the seed as it is opened (`upgradeFromSeed`: the files it never changed follow the seed).
  const taken = up.updated.filter((p) => /^modules\/bricks\.[^/]+\/bricks\//.test(p));
  console.log(`\n# ${path.basename(dir)}: tasselli presi dal seme all'apertura ${taken.length}${taken.length ? ` (${[...new Set(taken.map((p) => p.split('/')[1]))].join(', ')})` : ''}`);
  const seen = new Set<string>();
  for (const id of k.ecs.query('form', 'pos')) {
    const form = k.ecs.get(id, 'form') as { model?: string; seed?: number } | undefined;
    const pos = k.ecs.get(id, 'pos') as { x: number; y: number };
    if (!form?.model || !isComplexModel(form.model) || k.forms.isUnderpass(form.model)) continue;
    if (only && !form.model.includes(only)) continue;
    for (let j = 0; j < seeds; j++) {
      const seed = j === 0 ? (form.seed ?? 1) : nextComplexSeed(form.seed ?? 1, 100 + j);
      const key = `${form.model}@${seed}`;
      if (seen.has(key)) continue;
      seen.add(key);
      weave(k, form.model, seed, [Math.floor(pos.x), Math.floor(pos.y)]);
    }
  }
}

function weave(k: Kernel, model: string, seed: number, at: [number, number]): void {
  const q = k.forms.request(model, seed, undefined, { bare: true });
  if (!q) return;
  const t0 = performance.now();
  let r: ReturnType<typeof runForm>;
  try {
    r = runForm(q);
  } catch (e) {
    console.log(`  ${model} seme ${seed}: la forma non si tesse (${(e as Error).message.slice(0, 120)})`);
    return;
  }
  const info = r.complex;
  if (!info) return;
  total.complexes++;
  const open = info.record.bays.filter((b) => b.at[2] === 0 && ['street', 'lane', 'yard', 'garden', 'portico'].some((t) => b.tags.includes(t))).length;
  total.open += open;
  const out = info.proof.openOut ?? [];
  total.closed += out.length;
  console.log(`  ${model} a (${at.join(', ')}), seme chiesto ${seed}, preso ${info.seed}, ${Math.round(performance.now() - t0)} ms: vani aperti a terra ${open}, chiusi ${out.length}${info.problems?.length ? `, problemi ${info.problems.length}` : ''}`);
  if (!out.length) return;
  const brickAt = new Map<string, string>();
  for (const b of info.record.bays) if (b.at[2] === 0) brickAt.set(`${b.at[0]},${b.at[1]}`, b.brick);
  const ground = complexGround(q, r)!;
  const person = map || whole ? walkIn(r.grid, r.palette, q.vpt, ground.base, [], 1, { jumps: false, radius: PERSON_R, ground }) : undefined;
  const reached = new Set<number>();
  for (const c of person?.celle ?? []) if (c.z >= ground.base - 3 && c.z < ground.base + info.storey - 26) reached.add(c.x + c.y * r.grid.X);
  if (whole) {
    // The whole complex at the feet, four voxels a letter: '#' a body cannot stand, '·' it stands and a person does not get there, 'o' a
    // person's middle; beside it the bricks of the ground storey (their initials).
    const { X, Y } = r.grid;
    const cols = X / BAY;
    for (let y = 0; y < Y; y += 4) {
      let line = '';
      for (let x = 0; x < X; x += 4) {
        const i = x + y * X;
        let hit = false;
        for (let d = 0; d < 16 && !hit; d++) hit = reached.has(i + (d % 4) + Math.floor(d / 4) * X);
        line += hit ? 'o' : ground.block[i] ? '#' : '·';
        if ((x + 4) % BAY === 0) line += '|';
      }
      if (y % BAY === 12) line += '  ' + Array.from({ length: cols }, (_, bx) => (brickAt.get(`${bx},${y / BAY | 0}`) ?? '').slice(0, 9).padEnd(10)).join('');
      console.log(`      ${line}`);
      if ((y + 4) % BAY === 0) console.log(`      ${'-'.repeat(cols * 9)}`);
    }
  }
  for (const o of out) {
    const [bx, by] = o.split(' ')[0].split(',').map(Number);
    const brick = o.split(' ')[1];
    total.byBrick.set(brick, (total.byBrick.get(brick) ?? 0) + 1);
    console.log(`    ${o}`);
    console.log(`      in colonna: ${info.record.bays.filter((b) => b.at[0] === bx && b.at[1] === by).sort((a, b) => a.at[2] - b.at[2]).map((b) => `${b.at[2]} ${b.brick}`).join(', ')}`);
    {
      // What stands over the middle of the bay and over its quarters: the runs of letters up the column (z from the grid's bottom).
      const { X, Y } = r.grid;
      for (const [dx, dy] of [[16, 16], [8, 8], [24, 24]]) {
        const x = bx * BAY + dx, y = by * BAY + dy;
        const runs: string[] = [];
        let cur = '', from = 0;
        for (let z = 0; z <= r.grid.Z; z++) {
          const v = z < r.grid.Z ? r.grid.cells[x + y * X + z * X * Y] : 0;
          const ch = v === 0 ? '.' : `${r.grid.alphabet[v]}:${r.palette[r.grid.alphabet[v]!]?.name ?? '?'}`;
          if (ch !== cur) {
            if (cur && cur !== '.') runs.push(`${cur} ${from}-${z - 1}`);
            cur = ch;
            from = z;
          }
        }
        console.log(`      colonna (${dx},${dy}): ${runs.join(', ')} (base ${ground.base}, piano ${info.storey})`);
      }
    }
    for (let y = by - 1; y <= by + 1; y++) console.log(`      ${[-1, 0, 1].map((d) => (brickAt.get(`${bx + d},${y}`) ?? '—').padEnd(24)).join('')}`);
    if (!map) continue;
    // The voxels at the feet, two by two, three bays around: '#' a body cannot stand, digits the floor's height, 'o' a person's middle.
    const { X } = r.grid;
    for (let y = (by - 1) * BAY; y < (by + 2) * BAY; y += 2) {
      let line = '';
      for (let x = (bx - 1) * BAY; x < (bx + 2) * BAY; x += 2) {
        if (x < 0 || y < 0 || x >= X || y >= r.grid.Y) {
          line += ' ';
          continue;
        }
        const i = x + y * X;
        if (reached.has(i) || reached.has(i + 1) || reached.has(i + X) || reached.has(i + X + 1)) line += 'o';
        else if (ground.block[i]) line += '#';
        else line += String(Math.min(9, ground.floor[i]));
        if ((x + 2) % BAY === 0) line += '|';
      }
      console.log(`      ${line}`);
      if ((y + 2) % BAY === 0) console.log('');
    }
  }
}
