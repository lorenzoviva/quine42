// Quanto testo tornano le chiamate, per tipo (grafo, ricerca, lettura, altro): numero, caratteri medi e totali.
// Uso: node risultati.mjs <file.jsonl>…
import { readJsonl } from './trascrizione.mjs';

const GRAPH = /graphify\.exe|Scripts\/graphify/;
const SEARCH = /(^|[|;&(\s])(grep|rg|find|git grep|ls)\s/;
const kindOf = (c) => {
  if (c.name === 'Read') return 'lettura';
  if (c.name === 'Grep' || c.name === 'Glob') return 'ricerca';
  if (c.name !== 'Bash' && c.name !== 'PowerShell') return 'altro';
  const cmd = String(c.input?.command ?? '');
  if (GRAPH.test(cmd)) return 'grafo';
  if (SEARCH.test(cmd)) return 'ricerca';
  if (/(^|[|;&(\s])(cat|head|tail|sed -n|awk)\s/.test(cmd)) return 'lettura';
  return 'altro';
};
for (const file of process.argv.slice(2)) {
  const lines = readJsonl(file);
  const kinds = new Map();
  for (const l of lines) {
    if (l.type !== 'assistant') continue;
    for (const c of l.message?.content ?? []) if (c.type === 'tool_use') kinds.set(c.id, kindOf(c));
  }
  const sum = {};
  for (const l of lines) {
    if (l.type !== 'user' || !Array.isArray(l.message?.content)) continue;
    for (const r of l.message.content) {
      if (r.type !== 'tool_result') continue;
      const k = kinds.get(r.tool_use_id) ?? 'altro';
      const text = typeof r.content === 'string' ? r.content : (r.content ?? []).map((x) => x.text ?? '').join('');
      sum[k] ??= { n: 0, chars: 0 };
      sum[k].n++;
      sum[k].chars += text.length;
    }
  }
  const row = Object.entries(sum)
    .map(([k, v]) => `${k} ${v.n}× media ${Math.round(v.chars / v.n)} car. (tot ${Math.round(v.chars / 1000)}k)`)
    .join('; ');
  console.log(`${file.split('/').pop()}: ${row}`);
}
