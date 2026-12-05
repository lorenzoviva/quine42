// T669 (ADR-0353): the measures of the library before and after the round, side by side, from two outputs of `libreria-mondo.ts --json`:
//   node lab/scripts/libreria-confronto.mjs <prima.json> <dopo.json> > lab/banco/libreria-mondo/giro.md
// Every leaf that changed in some universe, as «before → after»; the lists as their length. Reads only.
import fs from 'node:fs';

const [beforeFile, afterFile] = process.argv.slice(2);
if (!beforeFile || !afterFile) {
  console.error('uso: node lab/scripts/libreria-confronto.mjs <prima.json> <dopo.json>');
  process.exit(1);
}
const before = JSON.parse(fs.readFileSync(beforeFile, 'utf8'));
const after = JSON.parse(fs.readFileSync(afterFile, 'utf8'));

const leaves = (o, prefix = '', out = new Map()) => {
  for (const [k, v] of Object.entries(o ?? {})) {
    const key = prefix ? `${prefix} · ${k}` : k;
    if (Array.isArray(v)) out.set(key, v.length);
    else if (v && typeof v === 'object') leaves(v, key, out);
    else out.set(key, v);
  }
  return out;
};
const names = after.map((u) => u.universo);
const b = new Map(before.map((u) => [u.universo, leaves(u)]));
const a = new Map(after.map((u) => [u.universo, leaves(u)]));
const keys = [...new Set(after.flatMap((u) => [...a.get(u.universo).keys()]))].filter((k) => !k.startsWith('conto') && k !== 'universo' && k !== 'titolo');
const show = (v) => (v === undefined || v === null ? '' : String(v));
const rows = [];
for (const k of keys) {
  const cells = names.map((n) => {
    const x = show(b.get(n)?.get(k));
    const y = show(a.get(n)?.get(k));
    return x === y ? y : `${x || '0'} → ${y || '0'}`;
  });
  if (cells.some((c) => c.includes('→'))) rows.push(`| ${k} | ${cells.join(' | ')} |`);
}
console.log(`| | ${names.join(' | ')} |`);
console.log(`|---|${names.map(() => '---:').join('|')}|`);
for (const r of rows) console.log(r);
