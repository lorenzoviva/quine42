// T708 (ADR-0384): universes born with the hydrography, made on the disk at no cost for the measures of docs/design/idrografia.md (§§ 2.2 and
// 4.5 on a new universe of every nature): the deferred generation (tools/generazione/genera.ts) with the offline models as its queue, so the
// Genesis of a setting and the places in a spiral from the centre are the kernel's and the local models', never a paid call.
//
//   npx vite-node lab/scripts/idrografia-nuovi.ts -- [--universi universes] [--luoghi 121] [<nome>=<tema> …]
//
// Default: `idro-colline=medievale` (the hills), `idro-western=western` (the true relief), `idro-pirati=pirates` (the archipelago). A
// universe that is there goes on (the generation resumes where it stopped). Then the measures:
//   npx vite-node lab/scripts/idrografia.ts -- --oggi universes/idro-colline universes/idro-western universes/idro-pirati
import path from 'node:path';
import { MockAiModels } from '../../src/kernel/ai/mock';
import { emptyUsage, type AiModels, type TextCall } from '../../src/kernel/ai/models';
import { WORLD_THEMES } from '../../src/kernel/themes';
import { generateUniverse } from '../../tools/generazione/genera';

const args = process.argv.filter((a) => a !== '--').slice(2);
const opt = (name: string) => {
  const i = args.indexOf(name);
  return i >= 0 ? args[i + 1] : undefined;
};
const dir = path.resolve(opt('--universi') ?? 'universes');
const luoghi = Number(opt('--luoghi') ?? 121);
const named = args.filter((a, i) => /^[a-z0-9-]+=[a-z]+$/.test(a) && !['--universi', '--luoghi'].includes(args[i - 1] ?? ''));
const wanted = (named.length ? named : ['idro-colline=medievale', 'idro-western=western', 'idro-pirati=pirates']).map((a) => a.split('=') as [string, string]);

/** The offline models as the queue: every answer the local models', nothing leaves the machine. */
class OfflineQueue implements AiModels {
  readonly name = 'abbonamento-claude';
  readonly usage = emptyUsage();
  limits = { text: Infinity };
  onCall?: AiModels['onCall'];
  private mock = new MockAiModels();
  constructor() {
    this.mock.latency = 0;
  }
  async text(call: TextCall): Promise<string> {
    this.usage.text++;
    return this.mock.text(call);
  }
}

for (const [name, themeId] of wanted) {
  const theme = WORLD_THEMES.find((t) => t.id === themeId);
  if (!theme) throw new Error(`tema sconosciuto: ${themeId} (${WORLD_THEMES.map((t) => t.id).join(', ')})`);
  const t0 = Date.now();
  const out = await generateUniverse({
    name,
    dir,
    queue: new OfflineQueue(),
    weekly: async () => ({ usato: 0, reset: 'mai' }),
    theme: theme.text,
    luoghi,
    modelli: 0,
    brani: 0,
    libreria: 0,
    log: () => undefined,
  });
  console.log(`${name} (${themeId}): ${out.esito}${out.motivo ? ` (${out.motivo})` : ''}, ${out.fatti.length} passi in ${((Date.now() - t0) / 1000).toFixed(0)} s`);
}
process.exit(0);
