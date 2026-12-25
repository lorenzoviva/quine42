// T743: keeps a copy of every request and answer of a queue on disk (`universes/.queue/`), which `look` removes once read: what the real models
// were asked, what they answered, how long they took. Reads the queue only, never writes in it.
//   node lab/banco/prova-nuovi/archivia.mjs universes/.queue lab/out/t743/coda
import fs from 'node:fs';
import path from 'node:path';

const [dir, out] = process.argv.slice(2);
if (!dir || !out) throw new Error('usage: archivia.mjs <queue> <folder>');
fs.mkdirSync(out, { recursive: true });
const seen = new Set(fs.readdirSync(out));
const keep = (id, kind, text) => {
  const name = `${id}.${kind}.json`;
  if (seen.has(name)) return;
  fs.writeFileSync(path.join(out, name), text);
  seen.add(name);
};
setInterval(() => {
  let names;
  try {
    names = fs.readdirSync(dir);
  } catch {
    return;
  }
  for (const n of names) {
    const m = /^(.+)\.(richiesta|presa|risposta)\.json$/.exec(n);
    if (!m) continue;
    const kind = m[2] === 'risposta' ? 'risposta' : 'richiesta';
    if (seen.has(`${m[1]}.${kind}.json`)) continue;
    try {
      const file = path.join(dir, n);
      const { mtime } = fs.statSync(file);
      const j = JSON.parse(fs.readFileSync(file, 'utf8'));
      // The photos are heavy and are not needed: only how many.
      if (Array.isArray(j.images)) j.images = j.images.length;
      keep(m[1], kind, JSON.stringify({ ...j, at: mtime.toISOString() }));
    } catch {
      /* renamed or removed between the two reads: the next turn finds the next state */
    }
  }
}, 100);
