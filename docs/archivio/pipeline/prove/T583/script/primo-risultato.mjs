// Stampa il testo del primo risultato di uno strumento in una trascrizione (di solito `cat .pipeline-task.md`), e il primo messaggio dell'utente.
import { readJsonl } from './trascrizione.mjs';

const [file, which = 'tool'] = process.argv.slice(2);
for (const l of readJsonl(file)) {
  if (l.type !== 'user' || !l.message) continue;
  const c = l.message.content;
  if (which === 'prompt') {
    console.log(typeof c === 'string' ? c : c.map((x) => x.text ?? '').join('\n'));
    break;
  }
  if (!Array.isArray(c)) continue;
  const r = c.find((x) => x.type === 'tool_result');
  if (!r) continue;
  const text = typeof r.content === 'string' ? r.content : r.content.map((x) => x.text ?? '').join('\n');
  console.log(text);
  break;
}
