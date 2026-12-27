import fs from 'node:fs';
let p, s;
const open = (f) => { p = f; s = fs.readFileSync(p, 'utf8'); };
const save = () => fs.writeFileSync(p, s);
const rep = (a, b, n = 1) => { const c = s.split(a).length - 1; if (c !== n) throw new Error(`${p} ${c}x: ${a.slice(0, 100)}`); s = s.split(a).join(b); };
const cut = (a, b, to) => { const i = s.indexOf(a), j = b ? s.indexOf(b, i) : s.length; if (i < 0 || j < 0) throw new Error(`${p}: ${a}`); s = s.slice(0, i) + to + s.slice(j); };

open('tests/quarters.test.ts');
rep("import { faceKeeps, PROP_CLASS, propFit, propFloor, propModelId, variantsOf, wantedProps, type PropPiece } from '../src/kernel/complexprops';", "import { placesOf } from '../src/kernel/complexprops';\nimport { propModelId, propsFor, propsOf } from '../src/kernel/worldprops';");
rep("import { BAY, BODY_H, brickSetErrors, sideFace, type BrickProp } from '../src/kernel/bricks';", "import { brickSetErrors } from '../src/kernel/bricks';");
cut("// ---------------------------------------------------------------- the props from the tags", "  it('le forme portano al complesso i modelli dei props che la libreria ha", "// ---------------------------------------------------------------- the outdoor things of the universe (their fit: props-complessi.test.ts)\n\ndescribe('gli arredi dell’universo nelle forme (T595, T834)', () => {\n");
rep("    // Without a model of its own a tree and a bush wear the library's of their class (T645); the other props none.\n    expect(Object.keys(before.complex!.props ?? {}).sort()).toEqual(['bush', 'tree']);\n    expect(before.complex!.props!.tree!.model).toBe('tree');", "    // Without a model of their own the trees and the bushes of the list wear the library's of their class (T645); the other things none.\n    const worn = (q: typeof before) => Object.fromEntries((q.complex!.props ?? []).map((v) => [v.key, v.request.model]));\n    expect(worn(before)).toEqual({ tree: 'tree', bush: 'bush', flowers: 'bush', vegetables: 'bush' });");
rep("    expect(Object.keys(after.complex!.props ?? {}).sort()).toEqual(['bush', 'tree']);\n    expect(after.complex!.props!.tree!.model).toBe('prop-aurora-tree');", "    expect(worn(after)).toEqual({ ...worn(before), tree: 'prop-aurora-tree' });");
cut("  it('il complesso coi props della libreria: le varianti per vano,", "// ---------------------------------------------------------------- in the world: the region's quarter", "});\n\n");
rep("    expect(props.map((r) => r.id).sort()).toEqual(wantedProps(mod.spec.bricks).map((kind) => propModelId('aurora', kind)).sort());\n    for (const r of props) expect(r).toMatchObject({ approved: true, classe: PROP_CLASS[r.id.slice('prop-aurora-'.length) as BrickProp] });", "    const list = propsFor(propsOf(k.files, 'aurora'), placesOf(mod.spec.bricks));\n    expect(props.map((r) => r.id).sort()).toEqual(list.map((t) => propModelId('aurora', t.key)).sort());\n    // Each by its name, its look and its measure (T834); a well where the age has one.\n    for (const r of props) {\n      const t = list.find((x) => propModelId('aurora', x.key) === r.id)!;\n      expect(r).toMatchObject({ approved: true, nome: t.name, aspetto: t.look, classe: t.class, tiles: t.tiles });\n    }\n    expect(props.map((r) => r.id)).toContain('prop-aurora-well');");
save();

open('tests/generazione-ripresa.test.ts');
rep("import { propModelId, wantedProps } from '../src/kernel/complexprops';", "import { placesOf } from '../src/kernel/complexprops';\nimport { propModelId, propsFor, propsOf } from '../src/kernel/worldprops';");
rep("wantedProps(complexes.spec.bricks).map((kind) => propModelId(complexes.setting, kind));", "propsFor(propsOf(k.files, complexes.setting), placesOf(complexes.spec.bricks)).map((t) => propModelId(complexes.setting, t.key));");
save();

open('tests/vicoli-complessi.test.ts');
rep("import { PASSAGE_PLACES, PROP_BAND, PROP_WAY, propFit, propPlace, replaceable, type PropPiece } from '../src/kernel/complexprops';", "import { dressProps, PROP_BAND, propPlace, replaceable, type PropPiece } from '../src/kernel/complexprops';");
rep("import { BAY, BODY_H, BrickVoxels, STOREY, reachedBays, sideFace, type Fabric } from '../src/kernel/bricks';", "import { BAY, BODY_H, STOREY, fabricVoxels, reachedBays, type Fabric } from '../src/kernel/bricks';");
cut("/** A cart, a bench, a fountain as wide as the bay: what the lanes of the seed's settings may take. */", "  it('una persona del mondo passa dove passa il viandante", `/** A cart, a bench, a fountain as wide as the bay, a post: what the lanes of the seed's settings may take. */
const PIECES = [box('cart', 14, 24, 14), box('bench', 22, 8, 10), box('fountain', 26, 26, 20), box('post', 6, 6, 26)];

describe('una cosa in un vano di strada o di vicolo lascia la via (T697, T834)', () => {
  it('in ogni tassello di strada e di vicolo dei set del seme, nel mezzo di una via larga un vano: la cosa sta contro un lato e una persona passa, o il posto resta vuoto', () => {
    let stood = 0, tried = 0;
    for (const m of modules) {
      const set = complexSet(m, moduleFiles(files, m.dir));
      const plain = set.patterns.findIndex((p) => p.brick.name === 'strada' && p.t === 0);
      for (const b of set.bricks) {
        if (!replaceable(b) || !['street', 'lane'].includes(propPlace(b)!)) continue;
        const at = Int32Array.of(plain, set.patterns.findIndex((p) => p.brick.name === b.name && p.t === 0), plain);
        const fabric: Fabric = { set, X: 3, Y: 1, Z: 1, at };
        const v = fabricVoxels(fabric);
        for (const piece of PIECES)
          for (const seed of [1, 2, 3]) {
            tried++;
            const cells = new Uint8Array(v.X * v.Y * 2 * STOREY);
            cells.set(v.cells);
            const r = dressProps(set, fabric, { X: v.X, Y: v.Y, Z: 2 * STOREY, cells, code: () => 200 }, [{ key: piece.model, places: ['street', 'lane'], weight: 1, back: true, piece }], seed);
            if (!r.dressed.length) continue;
            stood++;
            // As large as it is, off the band of the sides where its bays do not meet; beside it a person of the world goes by.
            const [x0, y0, , x1, y1] = r.dressed[0].box;
            expect([x1 - x0 + 1, y1 - y0 + 1].sort((p, q) => p - q)).toEqual([piece.X, piece.Y].sort((p, q) => p - q));
            expect(Math.min(y0, BAY - 1 - y1), \`\${m.setting} \${b.name} \${piece.model}\`).toBeGreaterThanOrEqual(PROP_BAND);
            expect(Math.max(y0, BAY - 1 - y1)).toBeGreaterThanOrEqual(Math.ceil(2 * PERSON_R * 16));
          }
      }
    }
    expect(tried).toBeGreaterThan(24);
    // The bench and the post find their place in the seed's lanes; the fountain as wide as the bay never does.
    expect(stood).toBeGreaterThan(tried / 4);
    expect(stood).toBeLessThan(tried);
  });

`);
save();
