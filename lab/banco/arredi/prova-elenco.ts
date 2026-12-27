// The whole list to start from of each setting in its complexes, with boxes as large as the list says in place of the models (T834): how many places
// have a thing, which of them never find their place. `npx vite-node lab/banco/arredi/prova-elenco.ts [-- massa] [semi]`
import { bundledFiles } from '../../../src/kernel/bundle';
import { buildComplex, complexModules, moduleFiles } from '../../../src/kernel/complex';
import { placesOf, type PropVoice } from '../../../src/kernel/complexprops';
import { propsFor, propsOf } from '../../../src/kernel/worldprops';
const args = process.argv.slice(2).filter((a) => a !== '--');
const massing = args[0] ?? 'block';
/** A box as the Sculptor would fill it: nine tenths of its measure. */
const box = (id: string, tiles: readonly number[], n: number) => {
  const [X, Y, Z] = tiles.map((t) => Math.max(2, Math.round(t * 16 * 0.9)));
  return { id, model: id, X, Y, Z, cells: new Uint8Array(X * Y * Z).fill(1), alphabet: ['.', 'a'], palette: { a: { name: 'a', color: `#${(0x406080 + n * 0x0a0503).toString(16)}` } } };
};
for (const m of complexModules(bundledFiles)) {
  if (!m.massings.some((x) => x.name === massing)) continue;
  const list = propsFor(propsOf(bundledFiles, m.setting), placesOf(m.spec.bricks));
  const voices: PropVoice[] = list.map((p, n) => ({ key: p.key, places: p.places, weight: p.weight ?? 1, ...(p.tall ? { tall: true } : {}), ...(p.class === 'furniture' ? { back: true } : {}), piece: box(p.key, p.tiles, n) }));
  const count = new Map(list.map((p) => [p.key, 0]));
  const by: Record<string, [number, number]> = {};
  let ms = 0;
  for (let seed = 1; seed <= Number(args[1] ?? 2); seed++) {
    const t0 = performance.now();
    const r = buildComplex(m, moduleFiles(bundledFiles, m.dir), massing, seed, { props: voices });
    ms += performance.now() - t0;
    for (const b of r.info.record.bays) for (const p of b.props ?? []) {
      const at = b.tags.find((t) => ['roof', 'yard', 'garden', 'lane', 'street'].includes(t))!;
      const n = (by[at] ??= [0, 0]);
      n[p.model ? 0 : 1]++;
      if (p.model) count.set(p.kind, (count.get(p.kind) ?? 0) + 1);
    }
    console.log(m.setting, seed, JSON.stringify(r.info.props), 'chiusi', r.info.proof.openOut?.length, 'lettere', r.grid.alphabet.length);
  }
  console.log('  ', Math.round(ms), 'ms', JSON.stringify(by), [...count].map(([k, n]) => `${k} ${n}`).join(', '));
}
