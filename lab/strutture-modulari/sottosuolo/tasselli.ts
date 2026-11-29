// The structural set of the underground (T598, docs/design/sottosuolo-a-blocchi.md): the bricks of the cellars, the sewers and the metro of a
// block of `neapolis`, in the format of the structural set of T591 (ADR-0295). Since T611 (U1) the builders are the seed's
// (tools/bricks/under.ts) and the set is the manifest's `under` of universe/modules/bricks.neapolis/ (`layer: "under"`, its programs in
// under/): the lab reads it as the kernel does.

import { brickSet, brickSetErrors, loadBricks, type BrickSet, type BrickSetSpec } from '../../../src/kernel/bricks';
import { seedFiles } from '../../../tools/bricks/seme';
import { C, H } from '../../../tools/bricks/builders';

export { C, H };
export { UNDER_LETTERS, PLATFORM, BALLAST, WALKWAY, WATER, underBricks } from '../../../tools/bricks/under';

export const UNDER_DIR = 'modules/bricks.neapolis/';

/** The set as the kernel reads a module's: the spec, the files of its programs, the set of the solver; what the validator says of the format. */
export function underSet(): { spec: BrickSetSpec; files: Record<string, string>; set: BrickSet; errors: string[]; formatErrors: string[]; ms: number } {
  const t0 = performance.now();
  const files = seedFiles();
  const spec = (JSON.parse(files[`${UNDER_DIR}manifest.json`]) as { under: BrickSetSpec }).under;
  const formatErrors = brickSetErrors(spec, 'under');
  const { bricks: loaded, errors } = loadBricks(spec, files, UNDER_DIR);
  const set = brickSet(spec, loaded);
  return { spec, files, set, errors: [...errors, ...set.problems], formatErrors, ms: performance.now() - t0 };
}
