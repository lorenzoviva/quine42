// Mette in una copia di un universo su disco il modulo di prova dei suoni e degli effetti (T784), acceso: in una partita in molti un suono e un effetto
// ogni due secondi, vicino e lontano da ogni viandante. Uso: node lab/banco/effetti/prepara.mjs <cartella dell'universo> (una copia, mai un mondo vero).
import fs from 'node:fs';
import path from 'node:path';

const dir = process.argv[2];
if (!dir || !fs.existsSync(path.join(dir, 'universe.json'))) {
  console.error('uso: node lab/banco/effetti/prepara.mjs <cartella di una copia di un universo>');
  process.exit(1);
}
globalThis.window = {};
(0, eval)(fs.readFileSync(new URL('./browser.js', import.meta.url), 'utf8'));
for (const [file, text] of Object.entries(globalThis.window.EFFETTI.files(true))) {
  fs.mkdirSync(path.dirname(path.join(dir, file)), { recursive: true });
  fs.writeFileSync(path.join(dir, file), text);
  console.log('scritto', file);
}
console.log('committa nella copia (git add -A && git commit) prima di avviare il server');
