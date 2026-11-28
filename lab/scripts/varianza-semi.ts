// The variance at the game's seeds against seeds far apart (T539, A1-14, lab/banco/conformita/varianza-dopo.md): two reports of
// `conformita-mj.ts -- --varianza --prima --json f`, one at the seeds 1-K (as `Forms.seedFor` gives a model's instances) and one with
// `--sparsi`; for each arm (before: the text on the disk under our flow; after: ported, under the original's semantics; mxgmn) the
// medians at the two kinds of seeds and the programs whose seeds 1-K fill nearly the same voxels while far seeds do not.
//
//   npx vite-node lab/scripts/varianza-semi.ts -- <vicini.json> <sparsi.json> [--md f]
//
// No runs, no calls: reads the two reports, writes only the file said.

import fs from 'node:fs';

interface Row {
  where: string;
  id: string;
  shape: number;
  constructs: string[];
}

const args = process.argv.slice(2).filter((a) => a !== '--');
const opt = (k: string) => (args.includes(`--${k}`) ? args[args.indexOf(`--${k}`) + 1] : undefined);
const [nearFile, farFile] = args.filter((a, i) => !a.startsWith('--') && args[i - 1] !== '--md');
if (!nearFile || !farFile) throw new Error('servono due rapporti: <vicini.json> <sparsi.json>');
const read = (f: string): Row[] => JSON.parse(fs.readFileSync(f, 'utf8')).varianza;
const key = (r: Row) => `${r.where}|${r.id.replace(/-mj$/, '')}`;
const far = new Map(read(farFile).map((r) => [key(r), r]));
const median = (v: number[]) => {
  const s = [...v].sort((a, b) => a - b);
  return s.length ? (s.length % 2 ? s[(s.length - 1) / 2] : (s[s.length / 2 - 1] + s[s.length / 2]) / 2) : NaN;
};
const armOf = (where: string) => (where.endsWith('(prima)') ? 'prima' : where.startsWith('mxgmn') ? 'mxgmn' : 'dopo');
const rows = read(nearFile).flatMap((r) => {
  const f = far.get(key(r));
  return f && Number.isFinite(r.shape) && Number.isFinite(f.shape) ? [{ where: r.where, id: r.id, arm: armOf(r.where), near: r.shape, far: f.shape, constructs: r.constructs }] : [];
});
const n = (x: number) => x.toFixed(3).replace('.', ',');
const out = [
  '| braccio | programmi | forma: mediana ai semi 1-K | sparsi | ai semi 1-K varia meno (−0,05) | di più (+0,05) | statici solo ai semi 1-K |',
  '|---|---|---|---|---|---|---|',
];
const hidden: string[] = [];
for (const arm of ['prima', 'dopo', 'mxgmn']) {
  const rs = rows.filter((r) => r.arm === arm);
  const less = rs.filter((r) => r.far - r.near > 0.05);
  out.push(`| ${arm} | ${rs.length} | ${n(median(rs.map((r) => r.near)))} | ${n(median(rs.map((r) => r.far)))} | ${less.length} | ${rs.filter((r) => r.near - r.far > 0.05).length} | ${rs.filter((r) => r.near < 0.01 && r.far >= 0.01).length} |`);
  if (less.length) {
    hidden.push('', `**${arm}**, i programmi che ai semi 1-K variano meno (i primi 12):`, '', '| dove | programma | semi 1-K | sparsi | costrutti |', '|---|---|---|---|---|');
    for (const r of less.sort((a, b) => b.far - b.near - (a.far - a.near)).slice(0, 12)) hidden.push(`| ${r.where} | ${r.id} | ${n(r.near)} | ${n(r.far)} | ${r.constructs.join(', ')} |`);
  }
}
const text = [...out, ...hidden].join('\n');
if (opt('md')) fs.writeFileSync(opt('md')!, `${text}\n`);
console.log(text);
