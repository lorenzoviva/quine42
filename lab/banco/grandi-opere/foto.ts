// The great works photographed from Node (T846), at the light of the cartoon, and walked: an answer kept by prova.ts (<world>-<role>.json) assembled, proved
// and woven in the seed's set, or the local models' work (--campione).
//
//   npx vite-node lab/banco/grandi-opere/foto.ts -- aurora-worship [--set aurora] [--suolo lot] [--ruolo worship] [--semi 1,2] [--lati 0,2] [--cammina 100]

import fs from 'node:fs';
import path from 'node:path';
import { bundledFiles } from '../../../src/kernel/bundle';
import { buildComplex, complexModules, moduleFiles, type ComplexGround } from '../../../src/kernel/complex';
import { drain } from '../../../src/kernel/steps';
import { assembleWork, proveWorkSteps, sampleWork, withWork } from '../../../src/kernel/workgenesis';
import { cartoonRender, render, sheet, shrink, type Picture } from '../../../src/mj/photo';
import { castleWalk } from '../../../tests/castello-criteri';
import { png } from '../../scripts/png';

const args = process.argv.slice(2).filter((a) => a !== '--');
const opt = (name: string, otherwise: string) => (args.includes(`--${name}`) ? args[args.indexOf(`--${name}`) + 1] : otherwise);
const name = args[0] ?? 'campione';
const setting = opt('set', name.split('-')[0] === 'orichalcum' ? 'steampunk' : name === 'campione' ? 'aurora' : name.split('-')[0]);
const ground = opt('suolo', 'lot') as ComplexGround, role = opt('ruolo', name.split('-')[1] ?? 'worship');
const mod = complexModules(bundledFiles).find((m) => m.setting === setting)!;
const premise = mod.workPremises!.find((p) => p.role === role)!;
const wish = { premise, ground };
const answer = name === 'campione' ? sampleWork(wish) : JSON.parse(fs.readFileSync(`lab/banco/grandi-opere/${name}.json`, 'utf8')).work;
const w = assembleWork(answer, wish, mod);
if ('error' in w) throw new Error(w.error);
const man = JSON.parse(bundledFiles[`${mod.dir}manifest.json`]);
const proof = drain(proveWorkSteps(mod, moduleFiles(bundledFiles, mod.dir), man, w));
console.log(w.quarter.concept, proof.errors.length ? proof.errors : 'regge', proof.shapes, 'piante', JSON.stringify(proof.storeys), JSON.stringify(proof.premises));
w.massing.premises = proof.premises;
const files = { ...bundledFiles, [`${mod.dir}manifest.json`]: JSON.stringify(withWork(man, w)), ...Object.fromEntries(Object.entries(w.files).map(([p, xml]) => [mod.dir + p, xml])) };
const grown = complexModules(files).find((m) => m.setting === setting)!;
const out = 'lab/out/opere';
fs.mkdirSync(out, { recursive: true });
const walk = Number(opt('cammina', '0'));
if (walk) {
  let whole = 0, again = 0;
  const lost: string[] = [];
  const t0 = performance.now();
  for (let seed = 1; seed <= walk; seed++) {
    // The sewer of a town has its manhole on the edge of the lot: the ground without it.
    const r = buildComplex(grown, moduleFiles(files, grown.dir), w.massing.name, seed, { quarter: w.quarter.name, bare: true, under: false });
    if (r.info.seed !== seed) again++;
    const l = castleWalk(r);
    if (l.length) lost.push(`${seed}: ${l.slice(0, 3).join('; ')}`);
    else whole++;
  }
  console.log(`a piedi per intero sui voxel ${whole} semi su ${walk}, ${again} con un altro seme, ${Math.round((performance.now() - t0) / walk)} ms l'uno`, lost.slice(0, 5));
} else
  for (const seed of opt('semi', '1').split(',').map(Number)) {
    const r = buildComplex(grown, moduleFiles(files, grown.dir), w.massing.name, seed, { quarter: w.quarter.name });
    const look = { ...cartoonRender(1), crop: true };
    const pics: Picture[] = opt('lati', '0,2').split(',').map((v) => shrink(render(r.grid, r.palette, Number(v), look), 900));
    const file = path.join(out, `${name}-${ground}-${seed}.png`);
    fs.writeFileSync(file, png(sheet(pics, 1, 10, [111, 154, 74])));
    console.log(file, `${r.grid.X}×${r.grid.Y}×${r.grid.Z}`, r.info.underProblem ?? '', r.info.problems ?? '');
  }
