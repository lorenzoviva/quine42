// The places of the props of the seed's sets (T834): brick, kind, place, box of the set's prop, faces. `npx vite-node lab/banco/arredi/posti.ts`
import { bundledFiles } from '../../../src/kernel/bundle';
import { complexModules, complexSet, moduleFiles } from '../../../src/kernel/complex';
import { propPlace, replaceable } from '../../../src/kernel/complexprops';
import { faceText, propBox, sideFace } from '../../../src/kernel/bricks';
for (const m of complexModules(bundledFiles)) {
  const set = complexSet(m, moduleFiles(bundledFiles, m.dir));
  console.log('==', m.setting, 'storey', m.spec.storey);
  for (const b of set.bricks) {
    const open = b.size.every((s) => s === 1) && propPlace(b) !== undefined;
    if (!open) { if (b.props?.length) console.log('  (chiuso)', b.name, b.props.map((p) => p.kind).join()); continue; }
    console.log(' ', b.name, propPlace(b), 'w', b.weight, replaceable(b) ? '' : '(senza cose)', (b.props ?? []).map((p) => `${p.kind}:${p.letters}:${propBox(set.spec, b.voxels, p.letters)}`).join(' '), '|', [0, 1, 2, 3].map((d) => faceText(sideFace(b.voxels, d, b.indoor))).join(' '), b.variantOf ? `~${b.variantOf}` : '');
  }
}
