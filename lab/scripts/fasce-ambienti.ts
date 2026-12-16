// T713 (ADR-0384): the environments of the bands in the universes with planets on the disk, measured and, where it is only data, corrected,
// never with a world running (ADR-0143). Without --scrivi it says what it would do and writes nothing:
//   npx vite-node lab/scripts/fasce-ambienti.ts -- <cartella degli universi> [nome …] [--scrivi]
// For each universe with planets:
//   1. the band of each environment (`band`), from what its description says (the table below, read by hand: «Sul primo pianeta…»);
//   2. the commons (the orbit's land, T672): the weights of environments of another band out, the commons whole out where none is left (the
//      enrichment weighs them again on the orbit's environments); the names of the commons that fit an environment of another band out (the
//      kernel never gives them);
//   3. the places a band does not have: the plans the kernel composed (no card of the Council, no individual) whose environment is of another
//      band, out, so that the kernel composes them again; a plan of the Council (with its card) is kept and said.
// With --scrivi each universe gets one commit (the tag `prima-di-T713` is put by hand before).
import { promises as fs } from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { bandOfPlace } from '../../src/kernel/planets';

const args = process.argv.slice(2).filter((a) => a !== '--');
const write = args.includes('--scrivi');
const rest = args.filter((a) => a !== '--scrivi');
const root = path.resolve(rest[0]);
const names = rest.length > 1 ? rest.slice(1) : ['astra'];
const LAYOUTS = 'modules/world.layouts/manifest.json';
const DISTRIBUTIONS = 'modules/world.distributions/manifest.json';
const NAMES = 'world/names.json';

/** The bands of the environments, from their descriptions. */
const BANDS: Record<string, Record<string, number>> = {
  astra: {
    'cabin-module': 0,
    'hangar-bay': 0,
    'glass-greenhouse': 0,
    'deck-market': 0,
    'asteroid-mine': 0,
    'crater-rock': 0,
    'ochre-village': 1, // «Sul primo pianeta…»
    'frontier-terraces': 1, // «… sul primo pianeta»
    'frozen-plain': 2, // «Sul secondo pianeta…»
    'frost-outpost': 2, // «… sul pianeta gelato» (Brina, frozen)
    'fern-jungle': 3, // «Sul terzo pianeta…»
    'block-quarter': 3, // «Sul terzo pianeta…»
    'lagoon-port': 3, // «Una laguna del terzo pianeta…»
  },
};

for (const name of names) {
  const dir = path.join(root, name);
  const git = (...a: string[]) => execFileSync('git', a, { cwd: dir, encoding: 'utf8', maxBuffer: 1e9 });
  const read = async (p: string) => JSON.parse(await fs.readFile(path.join(dir, p), 'utf8'));
  const cfg = await read('universe.json');
  const count = (cfg.nature?.planets ?? []).length as number;
  const S = Number(cfg.chunkSize) || 18;
  if (!count) {
    console.log(`== ${name}: nessun pianeta`);
    continue;
  }
  if (git('status', '--porcelain').trim()) {
    console.log(`== ${name}: modifiche non committate, salto`);
    continue;
  }
  const said = BANDS[name];
  const layouts = await read(LAYOUTS);
  const bandOf = (id: string): number | undefined => (said?.[id] ?? (typeof layouts.layouts[id]?.band === 'number' ? layouts.layouts[id].band : undefined));
  console.log(`\n== ${name} (${count} pianeti)`);
  for (const id of Object.keys(layouts.layouts)) console.log(`  ambiente ${id}: fascia ${bandOf(id) ?? '— (ogni fascia)'}${layouts.layouts[id].band !== undefined ? ' (già scritta)' : ''}`);

  // The plans by band.
  const plans: Array<{ file: string; key: string; band: number; layout: string; card: boolean; individuals: number; name: string }> = [];
  for (const f of await fs.readdir(path.join(dir, 'maps'))) {
    const m = /_(-?\d+)_(-?\d+)\.json$/.exec(f);
    if (!m) continue;
    const plan = (await read(`maps/${f}`)).plan;
    if (!plan) continue;
    plans.push({ file: `maps/${f}`, key: `${m[1]},${m[2]}`, band: bandOfPlace(Number(m[1]), S, count), layout: plan.layout ?? '', card: !!plan.card, individuals: (plan.objects ?? []).filter((o: { individual?: string }) => o.individual).length, name: plan.place?.name ?? '' });
  }
  const tally = new Map<string, number>();
  for (const p of plans) tally.set(`fascia ${p.band} ${p.layout || '(vuoto)'}`, (tally.get(`fascia ${p.band} ${p.layout || '(vuoto)'}`) ?? 0) + 1);
  for (const [k, n] of [...tally].sort()) console.log(`  ${k}: ${n}`);
  const astray = plans.filter((p) => p.layout && bandOf(p.layout) !== undefined && bandOf(p.layout) !== p.band);
  const drop = astray.filter((p) => !p.card && !p.individuals);
  const kept = astray.filter((p) => p.card || p.individuals);
  console.log(`  luoghi con l'ambiente di un'altra fascia: ${astray.length}; da ricomporre ${drop.length}, del Concilio (tenuti) ${kept.length}`);
  for (const p of kept) console.log(`    tenuto ${p.key} fascia ${p.band} ${p.layout} «${p.name}»${p.card ? ' (carta)' : ''}${p.individuals ? ` (${p.individuals} individui)` : ''}`);
  for (const p of drop.filter((x) => x.band === 0)) console.log(`    da ricomporre sull'orbita ${p.key} ${p.layout} «${p.name}»`);

  // The commons.
  const dist = await read(DISTRIBUTIONS).catch(() => undefined);
  const commonsEnvs = Object.keys(dist?.commons?.environments ?? {});
  const foreign = commonsEnvs.filter((id) => (bandOf(id) ?? 0) !== 0);
  console.log(`  terre comuni: ${commonsEnvs.map((id) => `${id} (${bandOf(id) ?? '—'})`).join(', ') || 'nessuna'}; di un pianeta ${foreign.length}`);
  const reserve = await read(NAMES).catch(() => ({ names: [] }));
  const deadNames = (reserve.names as Array<{ name: string; region?: string; fits?: string; at?: string }>).filter((n) => n.region === undefined && n.fits && layouts.layouts[n.fits] && (bandOf(n.fits) ?? 0) !== 0);
  console.log(`  nomi delle terre comuni per un ambiente di un pianeta: ${deadNames.map((n) => `«${n.name}» (${n.fits}${n.at ? `, a ${n.at}` : ''})`).join(', ') || 'nessuno'}`);

  if (!write || !said) continue;
  for (const [id, band] of Object.entries(said)) if (layouts.layouts[id]) layouts.layouts[id].band = band;
  await fs.writeFile(path.join(dir, LAYOUTS), JSON.stringify(layouts, null, 2) + '\n');
  if (dist?.commons && foreign.length) {
    const left = Object.fromEntries(Object.entries(dist.commons.environments).filter(([id]) => !foreign.includes(id)));
    if (Object.keys(left).length) dist.commons.environments = left;
    else delete dist.commons;
    await fs.writeFile(path.join(dir, DISTRIBUTIONS), JSON.stringify(dist, null, 2) + '\n');
  }
  if (deadNames.length) {
    reserve.names = reserve.names.filter((n: unknown) => !deadNames.includes(n as never));
    await fs.writeFile(path.join(dir, NAMES), JSON.stringify(reserve, null, 1) + '\n');
  }
  for (const p of drop) await fs.rm(path.join(dir, p.file));
  git('add', '-A');
  git('commit', '-q', '-m', `T713: gli ambienti delle fasce (ADR-0384): la fascia di ${Object.keys(said).length} ambienti, ${dist && !dist.commons ? 'le terre comuni da ripesare sull\'orbita' : 'le terre comuni sull\'orbita'}, ${deadNames.length} nomi per i pianeti tolti dalle terre comuni, ${drop.length} luoghi da ricomporre`);
  console.log(`  scritto: ${git('log', '-1', '--format=%h %s').trim()}`);
}
