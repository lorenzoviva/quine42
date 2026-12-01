// Dice se le trascrizioni dei sottoagenti sono finite: l'ultimo messaggio dell'assistente chiude il turno senza chiamate.
// Uso: node fine.mjs <file.jsonl>…  → esce con 0 se tutte sono finite, e stampa lo stato di ognuna.
import fs from 'node:fs';

let all = true;
for (const f of process.argv.slice(2)) {
  let state = 'in corso';
  try {
    const lines = fs.readFileSync(f, 'utf8').trim().split('\n');
    for (let i = lines.length - 1; i >= 0; i--) {
      let l;
      try { l = JSON.parse(lines[i]); } catch { continue; }
      if (l.type !== 'assistant' || !l.message) continue;
      const tools = (l.message.content ?? []).some((c) => c.type === 'tool_use');
      if (l.message.stop_reason === 'end_turn' && !tools) state = 'finito';
      break;
    }
    const st = fs.statSync(f);
    console.log(`${state.padEnd(9)} ${new Date(st.mtimeMs).toISOString().slice(11, 19)} ${f.split('/').pop()}`);
  } catch (e) {
    console.log(`assente   ${f}`);
  }
  if (state !== 'finito') all = false;
}
process.exit(all ? 0 : 1);
