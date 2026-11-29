// Writes the structural sets of the seed into universe/modules/bricks.<setting>/ (T591; seme.ts says how), or with --check says
// whether they are what the builders write.

import fs from 'node:fs';
import path from 'node:path';
import { seedFiles } from './seme';

const files = seedFiles();
const check = process.argv.includes('--check');
let differ = 0;
for (const [rel, text] of Object.entries(files)) {
  const file = path.join('universe', rel);
  const now = fs.existsSync(file) ? fs.readFileSync(file, 'utf8') : undefined;
  if (now === text) continue;
  differ++;
  if (check) console.log(`diverso: ${file}`);
  else {
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, text);
  }
}
console.log(check ? (differ ? `${differ} file diversi dai costruttori` : 'il seme è quello dei costruttori') : `${differ} file scritti in universe/modules/bricks.*`);
if (check && differ) process.exit(1);
