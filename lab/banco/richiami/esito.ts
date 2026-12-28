// What the code of `prova.ts` does in its world (T854): the oven is lit and goes dark by itself, the dog follows and goes home, the float goes under. No model.
//   npx vite-node lab/banco/richiami/esito.ts -- [--modello claude-opus-5-5]      # the code of before, then that of the model
import fs from 'node:fs';
import { MockAiModels } from '../../../src/kernel/ai/mock';
import { Kernel } from '../../../src/kernel/kernel';
import { memoryStore } from '../../../src/kernel/repo';
import type { FileMap } from '../../../src/kernel/types';
import { filesOf } from './mondi';

const argv = process.argv.slice(2);
const model = argv.includes('--modello') ? argv[argv.indexOf('--modello') + 1] : 'claude-opus-5-5';
const OVEN = 'obj.forno-comune-di-pratofon', ROD = 'item.canna-da-pesca-di-bambu', DOG = 'npc.tobia-cane-di-quartiere';

async function world(name: string, id: string, after: boolean): Promise<Kernel> {
  const files: FileMap = filesOf(name), dir = `lab/out/richiami/${name}/${id}.${model}`;
  if (after) {
    if (!fs.existsSync(`${dir}.lua`)) throw new Error(`manca ${dir}.lua: prima prova.ts`);
    files[`modules/${id}/logic.lua`] = fs.readFileSync(`${dir}.lua`, 'utf8');
    files[`modules/${id}/manifest.json`] = fs.readFileSync(`${dir}.json`, 'utf8');
  }
  return Kernel.boot({ files, store: memoryStore(), ai: new MockAiModels() });
}
const pass = (k: Kernel, s: number, each?: () => void) => {
  for (const end = k.time + s; k.time < end; ) k.tick(1 / 10), Object.assign(k.ecs.get(k.wandererEntity, 'needs'), { hunger: 100, thirst: 100, energy: 100, health: 100 }), each?.();
};
const put = (k: Kernel, id: string) => k.spawnModuleEntity(k.modules.get(id)!, k.carpet()!.ox + 1, k.carpet()!.oy + 1);

for (const after of [false, true]) {
  console.log(after ? `dopo (${model})` : 'prima');
  let k = await world('aurora', OVEN, after);
  let id = put(k, OVEN);
  const user = k.wandererEntity;
  // Some faggot or other: the code asks for the one it finds by its name, or for this id.
  const host = (k as unknown as { sandbox: { host: { inv_count(id: number, item: string): number } } }).sandbox.host;
  host.inv_count = () => 1;
  const said = k.runModule(OVEN, 'on_act', id, user, 'light').value;
  const t0 = k.time;
  let dark: number | undefined;
  // Less than what is left of the day: the change of the phase would put it out by chance.
  pass(k, 330, () => (dark ??= k.ecs.get(id, 'light').lit ? undefined : k.time - t0));
  console.log(`  forno: ${String(said).slice(0, 60)}… spento dopo ${dark?.toFixed(1) ?? 'mai, in 330'} s (il fuoco dura ${(k.daySeconds() * 0.45).toFixed(0)}, il giorno ${k.daySeconds()})`);
  console.log('  guasti:', k.faults.list().map((f) => f.key).join(', ') || 'nessuno');

  if (!after || fs.existsSync(`lab/out/richiami/neapolis/${DOG}.${model}.lua`)) {
  k = await world('neapolis', DOG, after);
  id = put(k, DOG);
  k.runModule(DOG, 'on_act', id, k.wandererEntity, 'pet');
  let free: number | undefined;
  const t1 = k.time;
  pass(k, 200, () => (free ??= k.ecs.get(id, 'mind').mode === 'follow' ? undefined : k.time - t1));
  console.log(`  cane: segue e poi smette dopo ${free?.toFixed(1) ?? 'mai, in 200'} s (ne vuole 90)`);
  console.log('  guasti:', k.faults.list().map((f) => f.key).join(', ') || 'nessuno');

  }
  k = await world('aurora', ROD, after);
  pass(k, 1);
  const me = k.wandererEntity, seen: string[] = [];
  (k as unknown as { sandbox: { host: { tile(x: number, y: number): string } } }).sandbox.host.tile = () => 'w';
  const speak = k.speak.bind(k);
  k.speak = ((e: number, text: string, ...r: never[]) => (seen.push(`${(k.time - t2).toFixed(1)} s «${text}»`), speak(e, text, ...r))) as typeof k.speak;
  k.bus.on('wanderer:told', (d: { text: string }) => seen.push(`${(k.time - t2).toFixed(1)} s «${d.text}»`));
  let t2 = k.time;
  console.log('  canna:', String(k.runModule(ROD, 'on_action', me, undefined, ROD).value).slice(0, 90));
  t2 = k.time;
  let bite = false;
  pass(k, 25, () => {
    if (!bite && seen.length) {
      bite = true;
      seen.push(String(k.runModule(ROD, 'on_action', me, undefined, ROD).value).slice(0, 90));
    }
  });
  console.log('   ', seen.join(' | ') || 'niente dice quando tirare, in 25 s');
  console.log('  guasti:', k.faults.list().map((f) => f.key).join(', ') || 'nessuno');
}
process.exit(0);
