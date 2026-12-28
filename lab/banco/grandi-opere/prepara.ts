// T846 (ADR-0462): a world born offline two lands of which are led by a role its set has no great work of, for the browser: its Genesis is the game's own
// (`runGenesis`) on the local models, whose Architect answers with what the real one wrote (<world>-<role>.json, prova.ts) where there is one, else with the
// local models' work. No call to a model.
//
//   npx vite-node lab/banco/grandi-opere/prepara.ts -- <aurora|neapolis|steampunk> <the folder of the universe to make>

import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { bundledFiles } from '../../../src/kernel/bundle';
import { MockAiModels } from '../../../src/kernel/ai/mock';
import type { TextCall } from '../../../src/kernel/ai/models';
import { MemoryChunks } from '../../../src/kernel/chunks';
import { Kernel } from '../../../src/kernel/kernel';
import { memoryStore } from '../../../src/kernel/repo';
import { WORLD_THEMES } from '../../../src/kernel/themes';
import { SEED_FILE, seedHashes } from '../../../src/kernel/universes';

const THEMES: Record<string, string> = { aurora: 'medievale', neapolis: 'moderno', steampunk: 'steampunk' };
/** The land the real answer is for, on the lot of one place; the other, larger, for the local models. */
const LANDS = [
  { role: 'worship', name: 'Santuario di Spigadoro', description: 'Un santuario di pietra chiara in mezzo ai campi, dedicato alla Madre dei Campi.', direction: 'east', distance: 4, radius: 1 },
  { role: 'harbour', name: 'Approdo di Morella', description: 'I magazzini e la dogana del lago.', direction: 'south', distance: 5, radius: 2 },
];
const [setting, dir] = process.argv.slice(2).filter((a) => a !== '--');
if (!THEMES[setting] || !dir) throw new Error("uso: prepara.ts <aurora|neapolis|steampunk> <cartella dell'universo da creare>");
if (fs.existsSync(dir)) throw new Error(`${dir} esiste già`);

class Led extends MockAiModels {
  async text(call: TextCall): Promise<string> {
    const text = await super.text(call);
    if (call.task === 'genesis.works') {
      const role = (call.data as { role: string }).role, file = `lab/banco/grandi-opere/${setting}-${role}.json`;
      console.log('grande opera', role, (call.data as { ground: string }).ground, fs.existsSync(file) ? 'la risposta vera' : 'i modelli locali');
      return fs.existsSync(file) ? fs.readFileSync(file, 'utf8') : text;
    }
    if (call.task !== 'genesis.atlas' && call.task !== 'genesis.distributions') return text;
    const a = JSON.parse(text);
    if (call.task === 'genesis.atlas') {
      const environment = a.regions?.[0]?.environment ?? 'village';
      a.regions = [...LANDS.map(({ role: _r, ...l }) => ({ ...l, environment })), ...(a.regions ?? [])];
    } else {
      a.distributions.push(...LANDS.map((l) => ({ ...a.distributions[0], id: l.role, name: l.name, structures: [{ role: l.role, weight: 50 }, { role: 'dwelling', weight: 20 }] })));
      for (const l of LANDS) a.regions = a.regions.map((r: { region: string }) => (r.region === l.name ? { ...r, distribution: l.role } : r));
    }
    return JSON.stringify(a);
  }
}

const ai = new Led();
ai.corruptRate = 0;
const k = await Kernel.boot({ files: { ...bundledFiles }, store: memoryStore(), ai, chunks: new MemoryChunks() });
if (!(await k.runGenesis(WORLD_THEMES.find((t) => t.id === THEMES[setting])!.text, undefined, { mode: 'single' }))) throw new Error('la Genesi non è riuscita');
await k.planAhead(0, 0);
const files: Record<string, string> = { ...k.repo.working, [SEED_FILE]: JSON.stringify(seedHashes(bundledFiles), null, 1) + '\n' };
for (const [p, text] of Object.entries(files)) {
  const to = path.join(dir, p);
  fs.mkdirSync(path.dirname(to), { recursive: true });
  fs.writeFileSync(to, text);
}
const git = (...a: string[]) => execFileSync('git', ['-C', dir, '-c', 'user.name=prova', '-c', 'user.email=prova@localhost', ...a], { stdio: ['ignore', 'pipe', 'pipe'] });
git('init', '-q');
git('add', '-A');
git('commit', '-q', '-m', `genesi: ${setting} della prova (T846)`);
const atlas = JSON.parse(files['world/atlas.json']).regions as Array<{ name: string; center: [number, number]; radius: number }>;
for (const l of LANDS) {
  const r = atlas.find((x) => x.name === l.name);
  if (!r) continue;
  for (let y = r.center[1] - r.radius; y <= r.center[1] + r.radius; y++) for (let x = r.center[0] - r.radius; x <= r.center[0] + r.radius; x++) await k.planAhead(x, y);
  const seats = [...k.chunks.values()].flatMap((c) => (c.plan?.structures ?? []).flatMap((s) => (s.quarter && k.complexModule()!.quarters.find((q) => q.name === s.quarter)?.role === l.role ? [{ place: c.key, complex: s.complex, seed: s.seed, block: c.plan!.block }] : [])));
  console.log(l.name, r.center, r.radius, JSON.stringify(seats));
}
console.log('mancanze', k.shortfalls.list().map((s) => `${s.task}: ${s.reason}`).join(' | ') || 'nessuna', '· guasti', k.faults.list().length);
process.exit(0);
