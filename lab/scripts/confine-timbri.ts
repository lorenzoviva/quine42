// T768 (docs/design/confine-kernel-universo.md § 5.4): are the stamps of `src/kernel/stamps.ts` data? Read only.
//
// A place is not saved as tiles: it is drawn again from its plan and its seed at every load, so a stamp moved from TypeScript into a module
// of the seed must draw **the same cells and take the same draws from the generator**, or every place of every universe that has one
// changes under the feet of who plays (the layout that runs after the stamp reads the same generator). Here, for every shape and each of
// its three generations (the plans of before at 20 voxels a tile, those at 16, those from the metre):
//
//   - how many patterns it has over many seeds and how many draws it takes: a **fixed** grid (one pattern, no draw), a **family** (a few
//     grids chosen by a fixed number of draws), a **procedure** (as many patterns as seeds);
//   - the fixed ones and the families written as data (rows of letters, one a role) and read back by a reader of data alone: the same
//     pattern and the same draws, seed by seed.
//
//   npx vite-node lab/scripts/confine-timbri.ts [-- --semi 4000] [--dati]     # --dati prints the module of data the fixed shapes would be

import { STRUCTURE_VPT, TILE } from '../../src/mj/classes';
import { Rng } from '../../src/kernel/rng';
import { shapePattern, STAMP_SHAPES, type StampCodes, type StampShape } from '../../src/kernel/stamps';

const argv = process.argv.slice(2).filter((a) => a !== '--');
const SEEDS = Number(argv.includes('--semi') ? argv[argv.indexOf('--semi') + 1] : 4000);

/** The generator of the kernel, counting what is asked of it. */
class Counting extends Rng {
  draws = 0;
  next(): number {
    this.draws++;
    return super.next();
  }
}

type Pattern = Array<Array<keyof StampCodes | null>>;

/** A letter a role: what a module of data would write. */
const LETTER: Record<keyof StampCodes, string> = { wall: 'W', floor: 'F', door: 'D', water: '~', bridge: 'B', ground: 'G', road: 'R', rock: 'K', fence: 'X', pier: 'P', reef: 'E' };
const ROLE = Object.fromEntries(Object.entries(LETTER).map(([role, l]) => [l, role])) as Record<string, keyof StampCodes>;
const rowsOf = (p: Pattern): string[] => p.map((row) => row.map((c) => (c ? LETTER[c] : '.')).join(''));
const fromRows = (rows: readonly string[]): Pattern => rows.map((row) => [...row].map((l) => (l === '.' ? null : ROLE[l])));
const keyOf = (p: Pattern): string => rowsOf(p).join('/');

const GENERATIONS = [
  { id: 'at20', name: 'piani di prima (20 voxel)', vpt: TILE, metric: false },
  { id: 'at16', name: 'piani a 16', vpt: STRUCTURE_VPT, metric: false },
  { id: 'metric', name: 'piani dal metro', vpt: STRUCTURE_VPT, metric: true },
] as const;

/** What a shape would be as data: a grid, or a house of a size drawn (`w` then `h`, as the kernel draws them). */
type ShapeData = { rows: string[] } | { house: { w: [number, number]; h: [number, number] } };

/** The reader of data alone: nothing of stamps.ts but the roles. The draws in the order the kernel takes them. */
function patternFromData(d: ShapeData, rng: Rng): Pattern {
  if ('rows' in d) return fromRows(d.rows);
  const w = d.house.w[0] + rng.int(d.house.w[1] - d.house.w[0] + 1);
  const h = d.house.h[0] + rng.int(d.house.h[1] - d.house.h[0] + 1);
  const p: Pattern = Array.from({ length: h }, (_, y) => Array.from({ length: w }, (_, x) => (x === 0 || y === 0 || x === w - 1 || y === h - 1 ? 'wall' : 'floor') as keyof StampCodes));
  p[h - 1][Math.floor(w / 2)] = 'door';
  return p;
}

interface Row { shape: StampShape; gen: string; patterns: number; draws: [number, number]; kind: 'fissa' | 'famiglia' | 'procedura' | 'nessuna'; size: string; data?: ShapeData; same?: boolean }

const rows: Row[] = [];
const module: Record<string, Record<string, ShapeData>> = {};
for (const shape of STAMP_SHAPES) {
  for (const g of GENERATIONS) {
    const seen = new Map<string, Pattern>();
    let min = Infinity, max = 0;
    for (let s = 1; s <= SEEDS; s++) {
      const rng = new Counting(s * 2654435761);
      const p = shapePattern(shape, rng, g.vpt, g.metric) as Pattern;
      seen.set(keyOf(p), p);
      min = Math.min(min, rng.draws);
      max = Math.max(max, rng.draws);
    }
    const first = [...seen.values()][0];
    const sizes = [...seen.values()].map((p) => `${p[0].length}×${p.length}`);
    const size = [...new Set(sizes)].slice(0, 4).join(', ') + (new Set(sizes).size > 4 ? '…' : '');
    if (shape === 'harbour') {
      rows.push({ shape, gen: g.id, patterns: seen.size, draws: [min, max], kind: 'nessuna', size: '—' });
      continue;
    }
    let kind: Row['kind'] = seen.size === 1 && max === 0 ? 'fissa' : seen.size <= 8 && min === max ? 'famiglia' : 'procedura';
    let data: ShapeData | undefined;
    if (kind === 'fissa') data = { rows: rowsOf(first) };
    else if (kind === 'famiglia') {
      const ws = [...seen.values()].map((p) => p[0].length), hs = [...seen.values()].map((p) => p.length);
      data = { house: { w: [Math.min(...ws), Math.max(...ws)], h: [Math.min(...hs), Math.max(...hs)] } };
    }
    // The data read back, seed by seed: the same pattern, the same draws.
    let same: boolean | undefined;
    if (data) {
      same = true;
      for (let s = 1; s <= SEEDS && same; s++) {
        const a = new Counting(s * 2654435761), b = new Counting(s * 2654435761);
        const p = shapePattern(shape, a, g.vpt, g.metric) as Pattern;
        const q = patternFromData(data, b);
        if (keyOf(p) !== keyOf(q) || a.draws !== b.draws || a.next() !== b.next()) same = false;
      }
      if (!same) kind = 'procedura';
      else (module[g.id] ??= {})[shape] = data;
    }
    rows.push({ shape, gen: g.id, patterns: seen.size, draws: [min, max], kind, size, ...(data && same ? { data } : {}), ...(same !== undefined ? { same } : {}) });
  }
}

console.log(`Ogni forma su ${SEEDS} semi, nelle tre generazioni dei piani.\n`);
console.log('| Forma | Generazione | Misure | Disegni diversi | Estrazioni dal caso | Che cos’è | Riletta dai dati, uguale |');
console.log('|---|---|---|---:|---:|---|:-:|');
for (const r of rows) console.log(`| \`${r.shape}\` | ${r.gen} | ${r.size} | ${r.patterns} | ${r.draws[0] === r.draws[1] ? r.draws[0] : `${r.draws[0]}-${r.draws[1]}`} | ${r.kind} | ${r.same === undefined ? '—' : r.same ? '●' : '○'} |`);

const by = (k: Row['kind']) => new Set(rows.filter((r) => r.kind === k).map((r) => r.shape));
const always = (k: Row['kind']) => [...by(k)].filter((s) => rows.filter((r) => r.shape === s).every((r) => r.kind === k));
console.log(`\nIn ogni generazione: fisse ${always('fissa').map((s) => `\`${s}\``).join(', ') || '—'}; una famiglia ${always('famiglia').map((s) => `\`${s}\``).join(', ') || '—'}; procedure ${always('procedura').map((s) => `\`${s}\``).join(', ') || '—'}.`);
const mixed = STAMP_SHAPES.filter((s) => s !== 'harbour' && new Set(rows.filter((r) => r.shape === s).map((r) => r.kind)).size > 1);
if (mixed.length) console.log(`Cambiano da una generazione all'altra: ${mixed.map((s) => `\`${s}\` (${rows.filter((r) => r.shape === s).map((r) => `${r.gen}: ${r.kind}`).join(', ')})`).join('; ')}.`);
const text = JSON.stringify(module);
console.log(`\nIl modulo dati delle forme che sono dati (${Object.values(module).reduce((n, g) => n + Object.keys(g).length, 0)} voci su ${3 * (STAMP_SHAPES.length - 1)}): ${text.length} byte di JSON.`);
if (argv.includes('--dati')) console.log(JSON.stringify(module, null, 1));
