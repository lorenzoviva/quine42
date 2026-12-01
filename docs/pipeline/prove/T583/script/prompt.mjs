// Compone il prompt di un rifacimento: node prompt.mjs <Txx> <con|senza>  →  prompt/<Txx>-<v>.md
import fs from 'node:fs';
import path from 'node:path';

const ROOT = 'H:/projects/rune-graphify-t583';
const [task, v] = process.argv.slice(2);
const dir = `${ROOT}/copie/${task}-${v}`;
const common = fs.readFileSync(path.join(ROOT, 'prompt', 'comune.md'), 'utf8');
const graph = fs.readFileSync(path.join(ROOT, 'prompt', 'grafo.md'), 'utf8');
const block = fs.readFileSync(path.join(ROOT, 'prompt', `task-${task.toLowerCase()}.md`), 'utf8').trim();
const out = common
  .replaceAll('{DIR}', dir)
  .replace('{GRAFO}', v === 'con' ? graph : '')
  .replace('{TASK}', block)
  .replace('{GRAFO_FINE}', v === 'con' ? " Di' anche quante volte hai usato il grafo (graphify) e dove ti ha aiutato o no." : '');
fs.writeFileSync(path.join(ROOT, 'prompt', `${task}-${v}.md`), out);
console.log(`${task}-${v}: ${out.length} caratteri`);
