// T674: the data of the defects left by the round of the library (T669), corrected in universes on the disk, never with a world running
// (ADR-0143); the causes are in the kernel (ADR-0355). Without --scrivi it says what it would do and writes nothing:
//   npx vite-node lab/scripts/difetti-giro-correggi.ts -- <cartella degli universi> [nome …] [--scrivi]
// For each universe, opened as the browser opens it (`prepareUniverse` with this kernel's seed, a kernel on the local models):
//   1. the name of the seed's world (Valmora) out of a world that is not it: « di Valmora» taken from every text its Genesis wrote with the
//      seed's bible in sight (the names of its environments, regions, places, terrains, people); the cards of places that have no plan any
//      more (the local models' of before the round) are left as they are;
//   2. the regions and the places promised whose centre is not land one walks (the open sea, the void) and that nobody saw on land: moved, the
//      way they were from the start, onto the nearest land within reach (`placeRegionOn` with the kernel's `onLand`), the promise with them;
//   3. the seed's environments of no age a born world never chose (taken at a load before T674), where no plan, region nor promise uses them
//      and the commons keep environments of their own: out of the environments and of the weights.
// With --scrivi each universe gets one commit of these changes (the tag `prima-di-T674` is put by hand before).
import { promises as fs } from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { bundledFiles } from '../../src/kernel/bundle';
import { prepareUniverse } from '../../src/kernel/universes';
import { Kernel } from '../../src/kernel/kernel';
import { memoryStore } from '../../src/kernel/repo';
import { MockAiModels } from '../../src/kernel/ai/mock';
import { COMPASS, direction, placeRegionOn, readAtlas, writeAtlas } from '../../src/kernel/atlas';
import { readPromises, writePromises } from '../../src/kernel/promises';
import { seedAged, TIMELESS_LAYOUTS } from '../../src/kernel/themes';

const args = process.argv.slice(2).filter((a) => a !== '--');
const write = args.includes('--scrivi');
const rest = args.filter((a) => a !== '--scrivi');
const root = path.resolve(rest[0]);
const names = rest.length > 1 ? rest.slice(1) : ['neapolis', 'orichalcum', 'sidera', 'aurora', 'astra', 'thalassa'];
const SEED_WORLD = 'Il Regno di Valmora';
const LAYOUTS = 'modules/world.layouts/manifest.json';
const DISTRIBUTIONS = 'modules/world.distributions/manifest.json';

for (const name of names) {
  const dir = path.join(root, name);
  const git = (...a: string[]) => execFileSync('git', a, { cwd: dir, encoding: 'utf8', maxBuffer: 1e9 });
  if (git('status', '--porcelain').trim()) {
    console.log(`== ${name}: modifiche non committate, salto`);
    continue;
  }
  const tracked = git('ls-files', '-z').split('\0').filter(Boolean);
  const disk: Record<string, string> = {};
  for (const p of tracked) if (/\.(json|md|xml|lua)$/.test(p)) disk[p] = await fs.readFile(path.join(dir, p), 'utf8');
  const out: Record<string, string> = {};
  const now = (p: string) => out[p] ?? disk[p];
  const said: string[] = [];
  const planned = new Set(tracked.filter((p) => p.startsWith('maps/')).map((p) => p.replace(/^.*_(-?\d+)_(-?\d+)\.json$/, '$1,$2')));

  // 1. Valmora out of a world that is not it.
  const title = JSON.parse(disk['world/bible.json'] ?? '{}').title;
  if (title && title !== SEED_WORLD) {
    let n = 0;
    for (const [p, text] of Object.entries(disk)) {
      if (!text.includes('Valmora') || p.endsWith('.lua')) continue;
      if (p === 'world/cards.json') {
        const cards = JSON.parse(text);
        let touched = false;
        for (const [key, card] of Object.entries<Record<string, unknown>>(cards.chunks ?? {})) {
          if (!planned.has(key.replace('_', ',')) || !JSON.stringify(card).includes('Valmora')) continue;
          cards.chunks[key] = JSON.parse(JSON.stringify(card).replace(/ di Valmora/g, ''));
          touched = true;
          n++;
        }
        if (touched) out[p] = JSON.stringify(cards, null, 1) + (text.endsWith('\n') ? '\n' : '');
        continue;
      }
      const next = text.replace(/ di Valmora/g, '');
      if (next !== text) {
        out[p] = next;
        n += (text.match(/ di Valmora/g) ?? []).length;
      }
    }
    if (n) said.push(`«di Valmora» tolto ${n} volte (${Object.keys(out).length} file)`);
  }

  // 2. The regions and the promises onto land (the region one saw with some land stays: the edge of a station).
  const files = { ...disk, ...out };
  const up = prepareUniverse(Object.fromEntries(Object.entries(files).filter(([p]) => !p.startsWith('maps/'))), bundledFiles);
  const k = await Kernel.boot({ files: up.files, store: memoryStore(), ai: new MockAiModels(), chunks: { async load() { return undefined; }, async save() {}, async clear() {} } as never });
  const kk = k as unknown as { onLand(x: number, y: number): boolean; landShare(d: string): number; genDraft(x: number, y: number): string };
  const atlas = readAtlas(files);
  const promises = readPromises(files);
  let moved = 0;
  for (const r of atlas.regions) {
    if (r.master || r.island !== undefined || kk.onLand(r.center[0], r.center[1])) continue;
    const places: Array<[number, number]> = [];
    for (let y = r.center[1] - r.radius; y <= r.center[1] + r.radius; y++) for (let x = r.center[0] - r.radius; x <= r.center[0] + r.radius; x++) places.push([x, y]);
    // Someone saw a place of it with some land (the edge of a station): it stays where it was seen.
    if (places.some(([x, y]) => planned.has(`${x},${y}`) && kk.landShare(kk.genDraft(x, y)) > 0)) continue;
    const others = { regions: atlas.regions.filter((o) => o !== r) };
    const dist = Math.max(Math.abs(r.center[0]), Math.abs(r.center[1]));
    const way = direction(r.center[0], r.center[1]);
    const i = Math.max(0, COMPASS.indexOf(way));
    let at: [number, number] | undefined;
    for (const turn of [0, 1, -1, 2, -2, 3, -3, 4]) {
      at = placeRegionOn(others, [0, 0], COMPASS[(i + turn + COMPASS.length) % COMPASS.length], dist, r.radius, planned as Set<string>, (x, y) => kk.onLand(x, y));
      if (at) break;
    }
    if (!at) {
      said.push(`regione ${r.id} «${r.name}» a ${r.center}: nessuna terra a portata, resta`);
      continue;
    }
    said.push(`regione ${r.id} «${r.name}»: ${r.center} → ${at}`);
    const p = r.promise ? promises.find((x) => x.id === r.promise) : undefined;
    if (p) p.at = at;
    r.center = at;
    moved++;
  }
  // A promise bound to a place of the sea without a region of its own (a structure in a region, on a place nobody saw): out of the sea too.
  for (const p of promises) {
    if (!p.at || p.unseen || p.kind === 'person' || kk.onLand(p.at[0], p.at[1]) || atlas.regions.some((r) => r.promise === p.id)) continue;
    said.push(`promessa ${p.id} «${p.name}» a ${p.at} in mare, senza regione sua: da rilegare a mano`);
  }
  if (moved) {
    out['world/atlas.json'] = writeAtlas(atlas);
    if (promises.length) out['world/promises.json'] = writePromises(promises);
  }

  // 3. The seed's environments of no age a born world never chose.
  const theme = disk['prompts/theme.md'];
  const layouts = JSON.parse(now(LAYOUTS));
  const dist = disk[DISTRIBUTIONS] ? JSON.parse(now(DISTRIBUTIONS)) : undefined;
  if (!seedAged(theme)) {
    const used = new Set<string>();
    for (const p of tracked.filter((x) => x.startsWith('maps/'))) {
      const plan = JSON.parse(await fs.readFile(path.join(dir, p), 'utf8'));
      used.add((plan.plan ?? plan).layout);
    }
    for (const r of atlas.regions) used.add(r.environment);
    for (const p of promises) if (p.environment) used.add(p.environment);
    const drop = Object.keys(layouts.layouts).filter((id) => TIMELESS_LAYOUTS.has(id) && !used.has(id));
    // The commons keep environments of the world's own (not the seed's), or nothing is taken: they would be left with none.
    const own = Object.keys(dist?.commons?.environments ?? {}).filter((id) => !TIMELESS_LAYOUTS.has(id) && layouts.layouts[id]);
    if (drop.length && (!dist?.commons || own.length)) {
      for (const id of drop) delete layouts.layouts[id];
      out[LAYOUTS] = JSON.stringify(layouts, null, 2) + '\n';
      if (dist) {
        for (const d of [dist.commons, ...(dist.distributions ?? [])]) if (d?.environments) for (const id of drop) delete d.environments[id];
        out[DISTRIBUTIONS] = JSON.stringify(dist, null, 2) + '\n';
      }
      said.push(`ambienti del seme tolti: ${drop.join(', ')}`);
    } else if (drop.length) said.push(`ambienti del seme non usati ma restano (le terre comuni non hanno altro): ${drop.join(', ')}`);
  }

  console.log(`== ${name}`);
  for (const s of said) console.log(`  ${s}`);
  const changed = Object.keys(out).filter((p) => out[p] !== disk[p]);
  console.log(`  file: ${changed.join(', ') || 'nessuno'}`);
  if (!write || !changed.length) continue;
  for (const p of changed) await fs.writeFile(path.join(dir, p), out[p]);
  git('add', ...changed);
  git('-c', 'user.name=lorenzoviva', '-c', 'user.email=lorenzo.vaccaro@hotmail.com', 'commit', '-q', '-m', `T674: i difetti del giro della libreria (${said.length} correzioni: Valmora, regioni e promesse su terra, ambienti del seme)`);
  console.log(`  commit ${git('rev-parse', '--short', 'HEAD').trim()}`);
}
process.exit(0);
