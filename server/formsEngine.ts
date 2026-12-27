// The version of what makes a form (ADR-0108, T658): the engine of MarkovJunior, its random numbers (`src/mj/` imports them from the kernel),
// `runForm`, the furnishing it does for a building with an interior, the builders of a complex and how a result is written on disk
// (`src/session/formsDisk.ts`). The forms kept on disk are in a folder named by it: the tests' (tests/setup/forms-disk.ts) and the worlds'
// (`buildWorld` writes it into the program of the worlds, which keeps its universe's forms under it). Read from the sources: never in production.

import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

export function engineVersion(root = process.cwd()): string {
  const dir = path.join(root, 'src/mj');
  // A complex (T592) is made by its builder, its two passes, its set and its interior; its underground and its props (T635: they were not said);
  // the plan of its storeys, the sheets its programs run on and the set that dresses it (T724: the complex is woven on its plan); the leaves
  // of its doors from the pool (T725), taken out of its grid as its real doors (T726); its walkable balconies (T728).
  const kernel = ['rng.ts', 'forms.ts', 'furnish.ts', 'interior.ts', 'complex.ts', 'complexpasses.ts', 'complexinterior.ts', 'complexunder.ts', 'complexprops.ts', 'worldprops.ts', 'bricks.ts', 'brickfabric.ts', 'complexplan.ts', 'sheet.ts', 'planfabric.ts', 'openings.ts', 'doors.ts', 'balconies.ts'].map((f) => path.join(root, 'src/kernel', f));
  const sources = [...fs.readdirSync(dir).sort().map((f) => path.join(dir, f)), ...kernel, path.join(root, 'src/session/formsDisk.ts')];
  const hash = crypto.createHash('sha256');
  // A file that is not there (a root made by a test) adds its name only.
  for (const f of sources) hash.update(fs.existsSync(f) ? fs.readFileSync(f) : f);
  return hash.digest('hex').slice(0, 24);
}
