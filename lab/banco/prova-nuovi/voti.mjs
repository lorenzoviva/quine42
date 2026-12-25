// T743: the Artist's votes on the models of a universe, by class: how many, the mean, how many at 6 or more. Reads only.
//   node lab/banco/prova-nuovi/voti.mjs <universe folder>…
import fs from 'node:fs';
import path from 'node:path';
for (const dir of process.argv.slice(2)) {
  const index = JSON.parse(fs.readFileSync(path.join(dir, 'models/index.json'), 'utf8'));
  const by = {};
  for (const m of Object.values(index)) if (m?.card && typeof m.score === 'number') (by[m.class] ??= []).push(m.score);
  const all = Object.values(by).flat();
  const say = (v) => `${v.length} · ${(v.reduce((a, b) => a + b, 0) / v.length).toFixed(1)} · ${v.filter((x) => x >= 6).length}`;
  console.log(`${dir}: ${say(all)}\n  ${Object.entries(by).sort((a, b) => b[1].length - a[1].length).map(([c, v]) => `${c} ${say(v)}`).join('\n  ')}`);
}
