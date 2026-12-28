// Le quattro cose di T856 (ADR-0467) rigiocate nel kernel, col codice di prima e con quello riscritto dall'Ingegnere. I mondi di T743 si leggono soltanto;
// il codice è quello di questa cartella.
//
//   npx vite-node lab/banco/cose-con-dati/esito.ts
import fs from 'node:fs';
import { MockAiModels } from '../../../src/kernel/ai/mock';
import { shownOf } from '../../../src/kernel/inventory';
import { Kernel } from '../../../src/kernel/kernel';
import { memoryStore } from '../../../src/kernel/repo';
import type { FileMap } from '../../../src/kernel/types';
import { filesOf } from '../richiami/mondi';

const DIR = 'lab/banco/cose-con-dati';
const LANTERN = 'item.lanterna-da-minatore-d-o', TRUNK = 'obj.baule-da-viaggio-di-cuoi', CARD = 'item.scheda-telefonica-del-du', LOCKER = 'obj.armadietto-da-spogliatoi';
const EVENTS: Record<string, string[]> = { [LANTERN]: ['timer', 'item:moved'] };

async function boot(world: string, modules: string[], after: boolean): Promise<Kernel> {
  const files: FileMap = { ...filesOf(world) };
  const cfg = JSON.parse(files['universe.json']);
  files['universe.json'] = JSON.stringify({ ...cfg, game: { ...cfg.game, mode: 'multiplayer' } });
  for (const m of modules) {
    files[`modules/${m}/logic.lua`] = fs.readFileSync(`${DIR}/${world}/${m}.${after ? 'claude-opus-5-5' : 'prima'}.lua`, 'utf8');
    if (after && EVENTS[m]) files[`modules/${m}/manifest.json`] = JSON.stringify({ ...JSON.parse(files[`modules/${m}/manifest.json`]), events: EVENTS[m] });
  }
  const ai = new MockAiModels();
  ai.latency = 0;
  const k = await Kernel.boot({ files, store: memoryStore(), ai });
  for (const w of ['anna', 'bea']) k.addWanderer(w);
  pass(k, 0.2);
  return k;
}
const pass = (k: Kernel, s: number) => {
  for (const end = k.time + s; k.time < end; ) k.tick(1 / 20);
};
const beside = (k: Kernel) => {
  const a = k.wandererAt('anna')!;
  k.as('bea', () => {
    const p = k.wandererPos();
    Object.assign(k.carpet()!, { ox: a.x + 0.8 - p.x, oy: a.y - p.y });
  });
};
const what = (k: Kernel, w: string, item: string) => k.as(w, () => k.inventory().slots.filter((s) => s?.item === item).map((s) => JSON.stringify(shownOf(s) ?? 'nuova')).join(' ') || 'niente');
const at = (k: Kernel, w: string, item: string) => k.as(w, () => k.inventory().slots.findIndex((s) => s?.item === item));

for (const after of [false, true]) {
  console.log(after ? '\n== il codice riscritto' : '== il codice di prima');
  {
    const k = await boot('orichalcum', [LANTERN, TRUNK], after);
    const said: string[] = [];
    k.bus.on('ui:message', (m) => said.push(String(m.text)));
    k.as('anna', () => (k.inventory().slots.fill(null), k.give(LANTERN, 1)));
    k.as('bea', () => k.inventory().slots.fill(null));
    k.as('anna', () => k.useSlot(at(k, 'anna', LANTERN)));
    pass(k, 150);
    console.log('lanterna, 150 s accesa: Anna ha', what(k, 'anna', LANTERN));
    beside(k);
    k.as('anna', () => k.giveTo('bea', at(k, 'anna', LANTERN)));
    pass(k, 1);
    const lit = (w: string) => k.as(w, () => !!k.states().lanterna_minatore);
    console.log('  donata: Bea ha', what(k, 'bea', LANTERN), '· la luce è di', [lit('anna') && 'Anna', lit('bea') && 'Bea'].filter(Boolean).join(' e ') || 'nessuno');
    k.as('bea', () => k.useSlot(at(k, 'bea', LANTERN)));
    console.log('  Bea la usa:', said.at(-1)?.slice(0, 150));
    const trunk = k.spawnModuleEntity(k.modules.get(TRUNK)!, k.wandererAt('anna')!.x + 1, k.wandererAt('anna')!.y);
    console.log('baule, cinghie strette: dal menu si apre?', !!k.as('anna', () => k.openContainer(trunk)));
    for (let i = 0; i < 6 && (after ? k.locked(trunk) : i < 1); i++) await k.as('anna', () => k.perform(trunk, 'act:open'));
    console.log('  dopo «Apri il baule»:', !!k.as('anna', () => k.openContainer(trunk)));
    console.log('  guasti:', k.faults.list().map((f) => f.key).filter((x) => x.includes(LANTERN) || x.includes(TRUNK)).join(' ') || 'nessuno');
  }
  {
    const k = await boot('neapolis', [CARD, LOCKER], after);
    const said: string[] = [];
    k.bus.on('ui:message', (m) => said.push(String(m.text)));
    k.as('anna', () => (k.inventory().slots.fill(null), k.give(CARD, 2)));
    k.as('bea', () => k.inventory().slots.fill(null));
    const a = k.wandererAt('anna')!;
    const booth = k.spawnModuleEntity(k.modules.get('obj.cabina-telefonica-grigia')!, a.x + 1, a.y);
    const first = at(k, 'anna', CARD);
    for (let i = 0; i < 4; i++) k.as('anna', () => k.useSlot(first));
    console.log('scheda, quattro telefonate: Anna ha', what(k, 'anna', CARD), '·', said.at(-1)?.slice(-60));
    beside(k);
    k.ecs.destroy(booth);
    k.as('anna', () => k.giveTo('bea', first));
    k.as('bea', () => k.useSlot(at(k, 'bea', CARD)));
    console.log('  donata, Bea la usa:', what(k, 'bea', CARD), '·', said.at(-1)?.slice(0, 160));
    const locker = k.spawnModuleEntity(k.modules.get(LOCKER)!, a.x, a.y + 1);
    console.log('armadietto col lucchetto: dal menu si apre?', !!k.as('anna', () => k.openContainer(locker)));
    k.as('anna', () => k.give('item.cacciavite', 1));
    await k.as('anna', () => k.perform(locker, 'act:force_open'));
    console.log('  forzato col cacciavite:', !!k.as('anna', () => k.openContainer(locker)));
    console.log('  guasti:', k.faults.list().map((f) => f.key).filter((x) => x.includes(CARD) || x.includes(LOCKER)).join(' ') || 'nessuno');
  }
}
process.exit(0);
