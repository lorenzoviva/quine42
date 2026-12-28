// The trial of a universe's own lists with a real model (T823, ADR-0460): what its people ride, its furniture, its rooms, asked with the game's own task
// (`library.props`) for a world of T743, which is read and never written (`mondi-t743/universes`). On the queue of the subscription, never on the APIs.
//
//   npm run abbonamento -- --coda lab/out/coda-elenchi                 # who serves the queue, in another shell
//   npx vite-node lab/banco/elenchi/prova.ts -- [neapolis] [--soli]    # one call → lab/banco/elenchi/<world>.json; --soli: the lists alone, without things and signs

import fs from 'node:fs';
import path from 'node:path';
import { QueueAiModels } from '../../../src/kernel/ai/subscription';
import type { CallRecord } from '../../../src/kernel/ai/usage';
import { bundledFiles } from '../../../src/kernel/bundle';
import { MemoryChunks } from '../../../src/kernel/chunks';
import { Kernel } from '../../../src/kernel/kernel';
import { ORNAMENTS_FILE, startingOrnaments, writeWorldOrnaments } from '../../../src/kernel/ornaments';
import { REGEN_EFFORT, REGEN_MODEL } from '../../../src/kernel/regenerate';
import { memoryStore } from '../../../src/kernel/repo';
import { listsOf } from '../../../src/kernel/settingsdata';
import { SETTINGS_FILE, themeOfText } from '../../../src/kernel/themes';
import type { FileMap } from '../../../src/kernel/types';
import { prepareUniverse } from '../../../src/kernel/universes';
import { PROPS_FILE, startingProps, writeWorldProps } from '../../../src/kernel/worldprops';
import { diskQueueFetch } from '../../../server/subscriptionQueue';

const WORLDS = 'H:/projects/rune/.claude/worktrees/mondi-t743/universes';
const argv = process.argv.slice(2).filter((a) => a !== '--');
const alone = argv.includes('--soli');

function filesOf(name: string): FileMap {
  const out: FileMap = {};
  const root = path.join(WORLDS, name);
  const walk = (dir: string) => {
    for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
      const p = path.join(dir, e.name), rel = path.relative(root, p).split(path.sep).join('/');
      if (e.isDirectory()) {
        if (e.name !== '.git' && rel !== 'maps') walk(p);
      } else out[rel] = fs.readFileSync(p, 'utf8');
    }
  };
  walk(root);
  return prepareUniverse(out, bundledFiles).files;
}

const name = argv.find((a) => !a.startsWith('--')) ?? 'neapolis';
const files = filesOf(name);
const theme = files['prompts/theme.md'], id = themeOfText(theme)?.id;
if (alone) {
  files[PROPS_FILE] ??= writeWorldProps(startingProps(id));
  files[ORNAMENTS_FILE] ??= writeWorldOrnaments(startingOrnaments(id));
}
const before = listsOf(files, theme);
const ai = new QueueAiModels({ provider: 'claude', fetchImpl: diskQueueFetch(path.resolve('lab/out/coda-elenchi')), poll: 1000, timeout: 60 * 60_000, parallel: 1, model: REGEN_MODEL, effort: REGEN_EFFORT });
Object.defineProperty(ai, 'name', { value: 'differita' });
const k = await Kernel.boot({ files, store: memoryStore(), ai, chunks: new MemoryChunks() });
const records: CallRecord[] = [];
const listen = k.ai.onCall;
k.ai.onCall = (r: CallRecord) => (records.push(r), listen?.(r));
const text = ai.text.bind(ai);
ai.text = async (call) => {
  const answer = await text(call);
  fs.mkdirSync('lab/out/elenchi', { recursive: true });
  fs.writeFileSync(`lab/out/elenchi/${name}-${records.length}.txt`, `${call.prompt}\n\n=====\n\n${answer}`);
  return answer;
};
const target = alone ? 'lists' : 'world';
const t0 = Date.now();
const done = await k.enrich({ key: `props:${target}`, genre: 'props', target, distance: Infinity, want: 1, weight: 1 } as never);
console.log(name, target, done, `${Math.round((Date.now() - t0) / 1000)} s`, JSON.stringify(records.map((r) => ({ input: r.prompt, cached: r.cached, output: r.output }))), k.shortfalls.list().filter((s) => s.agent === 'artist').map((s) => s.reason).join(' | '));
console.log(k.council.feed.filter((l) => l.kind === 'scarta').map((l) => l.text).join('\n'));
const after = listsOf(k.files, theme);
const gone = (a: Readonly<Record<string, unknown>>, b: Readonly<Record<string, unknown>>) => Object.keys(a).filter((x) => !(x in b));
console.log('mezzi:', after.rides.map((r) => `${r.key}${r.line ? ' (linea)' : ''}: ${r.request}`).join('\n  '));
console.log('mobili tolti:', gone(before.furniture, after.furniture).join(', '), '| nuovi:', gone(after.furniture, before.furniture).map((x) => `${x}: ${JSON.stringify(after.furniture[x])}`).join('\n  '));
console.log('stanze cambiate:', Object.keys(after.rooms).filter((x) => JSON.stringify(after.rooms[x]) !== JSON.stringify(before.rooms[x])).map((x) => `${x}: ${JSON.stringify(after.rooms[x])}`).join('\n  '));
const { rides, furniture, rooms, whole } = JSON.parse(k.files[SETTINGS_FILE]);
fs.writeFileSync(path.resolve('lab/banco/elenchi', `${name}.json`), JSON.stringify({ rides, furniture, rooms, whole }, null, 1) + '\n');
