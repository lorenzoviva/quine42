// T795 (ADR-0454): a world born offline whose map and whose bible name great grounds, for the browser: its Genesis is the game's own (`runGenesis`)
// on the local models, with what a Cartographer and a Narrator of that setting would have named added to their answers. No call to a model.
//
//   npx vite-node lab/banco/impianti-concilio/prepara.ts -- <neapolis|aurora|steampunk> <cartella dell'universo da creare>
//
// neapolis: a region «Ippodromo delle Mimose», a region «Cava del Monte Ferro», the bible's «Centro commerciale Le Gru»;
// aurora: the bible's «Rocca di Brentalta»; steampunk: a region «Ippodromo delle Mura».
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

const NAMED: Record<string, { theme: string; regions: Array<[name: string, description: string, direction: string, distance: number]>; places: string[] }> = {
  neapolis: {
    theme: 'moderno',
    regions: [['Ippodromo delle Mimose', 'La pista di sabbia oltre la tangenziale, con la tribuna e le scuderie.', 'west', 4], ['Cava del Monte Ferro', 'La vecchia cava di pietra sotto il colle, chiusa da anni.', 'north', 5]],
    places: ['Centro commerciale Le Gru — oltre la tangenziale, un grande scatolone di vetro coi negozi'],
  },
  aurora: { theme: 'medievale', regions: [], places: ['Rocca di Brentalta — il forte del barone, sul passo'] },
  steampunk: { theme: 'steampunk', regions: [["Ippodromo delle Mura", "La pista di sabbia all'ombra delle mura vecchie.", 'east', 4]], places: [] },
};
const [setting, dir] = process.argv.slice(2).filter((a) => a !== '--');
const named = NAMED[setting];
if (!named || !dir) throw new Error("uso: prepara.ts <neapolis|aurora|steampunk> <cartella dell'universo da creare>");
if (fs.existsSync(dir)) throw new Error(`${dir} esiste già`);

class Named extends MockAiModels {
  async text(call: TextCall): Promise<string> {
    const text = await super.text(call);
    if (call.task !== 'genesis.atlas' && call.task !== 'genesis.bible') return text;
    const a = JSON.parse(text);
    if (call.task === 'genesis.atlas') {
      const environment = a.regions?.[0]?.environment ?? 'village';
      a.regions = [...named.regions.map(([name, description, direction, distance]) => ({ name, description, environment, direction, distance, radius: 1 })), ...(a.regions ?? [])];
    } else a.places = [...named.places, ...(a.places ?? [])];
    return JSON.stringify(a);
  }
}

const ai = new Named();
ai.corruptRate = 0;
const k = await Kernel.boot({ files: { ...bundledFiles }, store: memoryStore(), ai, chunks: new MemoryChunks() });
if (!(await k.runGenesis(WORLD_THEMES.find((t) => t.id === named.theme)!.text, undefined, { mode: 'single' }))) throw new Error('la Genesi non è riuscita');
await k.planAhead(0, 0);
const files = { ...k.repo.working, [SEED_FILE]: JSON.stringify(seedHashes(bundledFiles), null, 1) + '\n' };
for (const [p, text] of Object.entries(files)) {
  const to = path.join(dir, p);
  fs.mkdirSync(path.dirname(to), { recursive: true });
  fs.writeFileSync(to, text);
}
const git = (...a: string[]) => execFileSync('git', ['-C', dir, '-c', 'user.name=prova', '-c', 'user.email=prova@localhost', ...a], { stdio: ['ignore', 'pipe', 'pipe'] });
git('init', '-q');
git('add', '-A');
git('commit', '-q', '-m', `genesi: ${setting} della prova (T795)`);
console.log(JSON.stringify({ impianti: k.precinctsBound(), ipogei: k.delvesBound().map(({ marks: _m, ...b }) => b), promesse: k.promises().map((p) => [p.name, p.at, p.region]), moduli: [...k.modules.keys()].filter((id) => /^(precinct|delve)\./.test(id)), guasti: k.faults.list() }, null, 1));
process.exit(0);
