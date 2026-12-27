// T712, T833, T835: writes the seed's generic houses of each setting (`generici.ts`), its land vehicles (`mezzi.ts`) and its street things (`strada.ts`) in `universe/models/`, or checks them:
//   npx vite-node tools/generici/costruisci.ts            writes the programs and their entries in the seed's index
//   npx vite-node tools/generici/costruisci.ts -- --prova  says whether the seed has them as the generator writes them
import { promises as fs } from 'node:fs';
import path from 'node:path';
import { genericFiles } from './generici';
import { landcraftFiles } from './mezzi';
import { streetFiles } from './strada';

const root = path.resolve('universe');
const index = JSON.parse(await fs.readFile(path.join(root, 'models/index.json'), 'utf8')) as Record<string, unknown>;
const houses = genericFiles(index);
const rides = landcraftFiles(JSON.parse(houses['models/index.json']) as Record<string, unknown>);
const files = { ...houses, ...rides, ...streetFiles(JSON.parse(rides['models/index.json']) as Record<string, unknown>) };
const check = process.argv.includes('--prova');
let differ = 0;
for (const [p, text] of Object.entries(files)) {
  const now = await fs.readFile(path.join(root, p), 'utf8').catch(() => undefined);
  if (now === text) continue;
  differ++;
  if (check) console.log(`diverso: universe/${p}`);
  else await fs.writeFile(path.join(root, p), text);
}
console.log(check ? (differ ? `${differ} file diversi dal generatore` : 'il seme ha i generici come li scrive il generatore') : `scritti ${differ} file`);
if (check && differ) process.exit(1);
