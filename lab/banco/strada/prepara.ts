// T835: writes in the copy of a universe the list of its outdoor things and, where its reserve has none, names for its streets and lines (those a call to the Council gives: here by hand).
//   npx vite-node lab/banco/strada/prepara.ts -- universes/<copy> <theme> [file with the things of its own]
//   npx vite-node lab/banco/strada/prepara.ts -- universes/<copy> <theme> --nomi      only the names, where the list is already the world's own
import fs from 'node:fs';
import path from 'node:path';
import { listWith } from './elenco';

const [dir, theme, file] = process.argv.slice(2).filter((a) => a !== '--');
if (/mondi-t743/.test(path.resolve(dir))) throw new Error('mai gli originali');
if (file !== '--nomi') fs.writeFileSync(path.join(dir, 'world/props.json'), listWith(theme, file));
const NAMES: Record<string, [string[], string[]]> = {
  moderno: [['Via Garibaldi', 'Corso Lerno', 'Via dei Tigli', 'Viale della Stazione', 'Via San Vito', 'Via del Gasometro', 'Vicolo Stretto', 'Corso Marinella', 'Via dei Gelsi', 'Via Ponte Rosso', 'Viale dei Platani Vecchi', 'Via della Dogana', 'Via Tranvieri', 'Piazza Bonora', 'Via delle Officine', 'Via del Macello'], ['Linea 1', 'Linea 4', 'Linea del Mare', 'Linea Verde']],
  steampunk: [['Via dei Fuochisti', 'Corso della Caldaia', 'Via del Mantice', 'Viale dei Dirigibili', 'Via della Filanda', 'Vicolo del Carbone', 'Via degli Orologiai', 'Via Ferraia', 'Via della Gora', 'Via del Rame', 'Salita del Fumo', 'Via dei Bulloni', 'Via Vaporiera', 'Piazza del Pistone', 'Via del Maglio', 'Via della Biella'], ['Linea del Ferraio', 'Linea delle Miniere', 'Linea Ottone', 'Linea dei Pozzi']],
  medievale: [['Strada dei Carri Vecchi', 'Via del Forno', 'Via delle Oche', 'Strada del Mulino', 'Via della Pieve', 'Vicolo del Lupo', 'Strada Regia', 'Via dei Cordai', 'Via del Pozzo', 'Strada del Sale', 'Via della Fonte', 'Strada dei Pellegrini', 'Via Torta', 'Via del Prato', 'Strada del Bosco', 'Via dei Maniscalchi'], []],
};
const at = path.join(dir, 'world/names.json'), names = JSON.parse(fs.readFileSync(at, 'utf8')) as { names: Array<{ kind: string }> };
if (!names.names.some((n) => n.kind === 'road')) {
  const [roads, lines] = NAMES[theme];
  names.names.push(...roads.map((name) => ({ name, kind: 'road' })), ...lines.map((name) => ({ name, kind: 'line' })));
  fs.writeFileSync(at, JSON.stringify(names, null, 1) + '\n');
}
console.log(dir, 'pronta');
