import fs from 'node:fs';
let p, s;
const open = (f) => { p = f; s = fs.readFileSync(p, 'utf8'); };
const save = () => fs.writeFileSync(p, s);
const rep = (a, b, n = 1) => { const c = s.split(a).length - 1; if (c !== n) throw new Error(`${p} ${c}x: ${a.slice(0, 100)}`); s = s.split(a).join(b); };
open('src/kernel/forms.ts');
rep("  const out = { model: stubOf(), finished: !r.info.late, grid:", `  // The things of the universe in its places (T834) are things as the pieces of its interior are: found under the cursor, with the menu of every
  // thing, taken away with their voxels. Away while the rooms are furnished: what stands in a yard never changes the furniture of a home.
  const things = r.things?.length ? complexThings(r.grid, r.palette, r.things, r.info.storey, r.info.under?.base ?? 0) : [];
  const painted = things.map((t) => t.cells.map((i) => r.grid.cells[i]));
  for (const t of things) for (const i of t.cells) r.grid.cells[i] = 0;
  const out = { model: stubOf(), finished: !r.info.late, grid:`);
rep("{ id: p.id, box: p.box, ...(p.cells ? { cells: p.cells } : {}) })) } : out;\n  // The real doors (T726)", "{ id: p.id, box: p.box, ...(p.cells ? { cells: p.cells } : {}) })) } : out;\n  things.forEach((t, n) => t.cells.forEach((i, k) => (made.grid.cells[i] = painted[n][k])));\n  // The real doors (T726)");
rep(`  // The things of the universe in its places (T834) are things as the pieces of its interior are: found under the cursor, with the menu of every
  // thing, taken away with their voxels.
  const things = r.things?.length ? complexThings(made.grid, made.palette, r.things, r.info.storey, r.info.under?.base ?? 0) : [];
  return {`, `  return {`);
save();
open('tests/aperture.test.ts');
rep("expect(COMPLEX_VERSION).toBe(18);", "expect(COMPLEX_VERSION).toBe(19);");
save();
open('tests/via-sola.test.ts');
rep("'library.people', 'library.region',", "'library.people', 'library.props', 'library.region',");
save();
open('tests/arredi-universo.test.ts');
rep("  it('di notte fanno luce, anche con la fiamma", `  it('i mobili delle case sono gli stessi, qualunque cosa stia nei cortili', async () => {
    const f = files();
    const rules = { rules: [{ use: 'kitchen', furniture: ['tavolo', 'furniture'], count: 3 }, { use: 'bedroom', furniture: ['letto'], count: 2 }] };
    f['models/index.json'] = JSON.stringify({ ...JSON.parse(f['models/index.json']), [MODEL]: { class: 'structure', size: 'huge', interior: rules } });
    const { 'models/prop-aurora-bench.xml': _b, 'models/prop-aurora-lamp.xml': _l, ...bare } = f;
    const inside = async (own: FileMap) => {
      const k = await Kernel.boot({ files: own, store: memoryStore(), ai: new MockAiModels() });
      return (await k.forms.settled(MODEL, 1))!.result!.furniture ?? [];
    };
    const [without, withThings] = [await inside(bare), await inside(f)];
    expect(without.some((p) => p.prop)).toBe(false);
    expect(withThings.some((p) => p.prop)).toBe(true);
    expect(without.length).toBeGreaterThan(3);
    expect(withThings.filter((p) => !p.prop).map((p) => [p.id, p.box])).toEqual(without.map((p) => [p.id, p.box]));
  }, 240_000);

  it('di notte fanno luce, anche con la fiamma`);
save();
