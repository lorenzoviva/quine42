// Elenca le chiamate agli strumenti di una trascrizione, una riga ciascuna: ora, strumento, comando o file (accorciato).
// Uso: node chiamate.mjs <file.jsonl> [max]
import { readJsonl } from './trascrizione.mjs';

const [file, maxArg] = process.argv.slice(2);
const max = Number(maxArg ?? 400);
let n = 0;
let t0;
for (const l of readJsonl(file)) {
  if (l.type !== 'assistant' || !l.message?.content) continue;
  for (const c of l.message.content) {
    if (c.type !== 'tool_use') continue;
    t0 ??= Date.parse(l.timestamp);
    const min = ((Date.parse(l.timestamp) - t0) / 60000).toFixed(1);
    const i = c.input ?? {};
    const what = i.command ?? i.file_path ?? i.pattern ?? i.query ?? i.prompt ?? JSON.stringify(i);
    console.log(`${String(++n).padStart(3)} ${min.padStart(5)}m ${c.name.padEnd(10)} ${String(what).replace(/\s+/g, ' ').slice(0, 230)}`);
    if (n >= max) process.exit(0);
  }
}
