// The quarters and the props from the tags (T595, M5 of docs/design/strutture-modulari.md § 11; ADR-0302): for every quarter of the seed,
// the complexes of its massings at a few seeds, the typologies their buildings drew against the quarter's weights, the buildings side by side
// with the same typology (none, if the quarter has another); then the props of the bricks dressed with the seed's own models of their class
// (the hand-made tree, bush, furniture, building, monument, object: what an approved model of the library would be), how many were dressed
// and kept, the variants by place, and the photos before and after. No calls to a model; what it writes is in lab/strutture-modulari/quartieri/.
//
//   npx vite-node lab/scripts/strutture-quartieri.ts -- [--foto] [--semi 4] [--json lab/strutture-modulari/quartieri/misure.json]

import fs from 'node:fs';
import path from 'node:path';
import { bundledFiles } from '../../src/kernel/bundle';
import { buildComplex, complexModules, moduleFiles, runMassing, type ComplexResult } from '../../src/kernel/complex';
import { placesOf, type PropPiece, type PropVoice } from '../../src/kernel/complexprops';
import { propsFor, propsOf } from '../../src/kernel/worldprops';
import { Forms, InlineRunner } from '../../src/kernel/forms';
import { furniturePiece } from '../../src/kernel/furnish';
import { DEFAULT_RENDER, render, sheet, shrink, type Picture } from '../../src/mj/photo';
import type { Grid3, PaletteEntry } from '../../src/mj/engine';
import { png } from './png';

const args = process.argv.slice(2);
const photos = args.includes('--foto');
const seedsAt = args.indexOf('--semi');
const seeds = Array.from({ length: seedsAt >= 0 ? Number(args[seedsAt + 1]) : 4 }, (_v, i) => i + 1);
const jsonAt = args.indexOf('--json');
const jsonOut = jsonAt >= 0 ? args[jsonAt + 1] : undefined;
const here = path.resolve('lab/strutture-modulari/quartieri');

const files = bundledFiles;
const mods = complexModules(files);
const forms = new Forms(new InlineRunner());
forms.load(files);
const out: Record<string, unknown> = {};
const bg: [number, number, number] = [236, 233, 226];
const shot = (g: Grid3, palette: Record<string, PaletteEntry>, view = 0) => render(g, palette, view, DEFAULT_RENDER);
const write = (pic: Picture, name: string) => {
  fs.mkdirSync(path.join(here, 'foto'), { recursive: true });
  fs.writeFileSync(path.join(here, 'foto', name), png(pic));
};
const pct = (v: number) => `${Math.round(v * 100)} %`;

/** The seed's hand-made model of a class, as a piece at the set's density (what an approved model of the library would give). */
const pieces = new Map<string, PropPiece | undefined>();
function seedPiece(cls: string): PropPiece | undefined {
  if (!pieces.has(cls)) {
    const q = forms.request(cls, 1, undefined, { bare: true });
    const p = q ? furniturePiece(cls, q, 16) : undefined;
    pieces.set(cls, p ? { ...p, model: cls } : undefined);
  }
  return pieces.get(cls);
}

for (const mod of mods) {
  const mf = moduleFiles(files, mod.dir);
  const setting: Record<string, unknown> = {};
  // The quarters: the typologies drawn on the lot at every seed, against the weights.
  for (const q of mod.quarters) {
    const drawn: Record<string, number> = {};
    let buildings = 0, sides = 0, same = 0;
    for (const m of mod.massings.filter((x) => x.ground === 'lot' && (q.massings[x.name] ?? 0) > 0))
      for (const seed of seeds) {
        const { massing, buildings: bs } = runMassing(mod, m, mf[mod.dir + m.program], seed, 10_000, q);
        for (const b of bs) drawn[b.typology.id] = (drawn[b.typology.id] ?? 0) + 1;
        buildings += bs.length;
        for (let y = 0; y < massing.Y; y++)
          for (let x = 0; x < massing.X; x++)
            for (const [dx, dy] of [[1, 0], [0, 1]]) {
              const a = massing.building(x, y), b = massing.building(x + dx, y + dy);
              if (a < 0 || b < 0 || a === b) continue;
              sides++;
              if (bs[a].typology.id === bs[b].typology.id) same++;
            }
      }
    const total = Object.values(q.typologies).reduce((a, b) => a + b, 0);
    setting[`quartiere ${q.name}`] = { concept: q.concept, buildings, drawn, weights: q.typologies, sides, same };
    console.log(`${mod.setting} «${q.concept}» (${q.name}): ${buildings} edifici su ${seeds.length} semi; ${Object.entries(drawn).sort((a, b) => b[1] - a[1]).map(([t, n]) => `${t} ${pct(n / buildings)} (peso ${pct((q.typologies[t] ?? 0) / total)})`).join(', ')}; lati fra edifici ${sides}, con la stessa tipologia ${same}`);
  }
  // The props: a block (or the lot) dressed with the seed's models of their classes.
  const kinds = propsFor(propsOf(files, mod.setting), placesOf(mod.spec.bricks));
  const given: PropVoice[] = kinds.flatMap((t) => {
    const piece = seedPiece(t.class);
    return piece ? [{ key: t.key, places: t.places, weight: t.weight ?? 1, piece }] : [];
  });
  const massing = mod.massings.find((m) => m.ground === 'block') ?? mod.massings[0];
  const bare = buildComplex(mod, mf, massing.name, 1);
  const r: ComplexResult = buildComplex(mod, mf, massing.name, 1, { props: given });
  const byPlace: Record<string, Record<string, number>> = {};
  for (const b of r.info.record.bays)
    for (const p of b.props ?? []) {
      const place = b.tags.find((t) => ['roof', 'yard', 'garden', 'street', 'lane'].includes(t)) ?? 'altro';
      const k = p.model ? p.kind : `${p.kind} (del set)`;
      (byPlace[place] ??= {})[k] = (byPlace[place][k] ?? 0) + 1;
    }
  setting.props = { kinds: kinds.map((t) => t.key), massing: massing.name, seed: r.info.seed, ...r.info.props, byPlace, proof: r.info.proof, ms: Math.round(r.ms.total) };
  console.log(`${mod.setting} ${massing.name}: props vestiti ${r.info.props?.dressed}, del set ${r.info.props?.kept}; per posto ${JSON.stringify(byPlace)}; collaudo: stanze a terra fuori ${r.info.proof.groundOut.length}, solo il grafo ${r.info.proof.onlyGraph.length}; ${Math.round(r.ms.total)} ms`);
  if (photos) {
    const view = (x: ComplexResult) => shrink(shot(x.grid, x.palette, 0), 620);
    write(sheet([view(bare), view(r)], 1, 10, bg), `${mod.setting}-props-prima-e-dopo.png`);
  }
  out[mod.setting] = setting;
}

if (jsonOut) {
  fs.mkdirSync(path.dirname(path.resolve(jsonOut)), { recursive: true });
  fs.writeFileSync(path.resolve(jsonOut), JSON.stringify(out, null, 1) + '\n');
  console.log(`misure in ${jsonOut}`);
}
