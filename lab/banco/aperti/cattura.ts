// The bench of the open-weight models (T369, README.md here): the calls of the Council, captured from a game played offline. The local models
// answer (MockAiModels), the Council writes its real prompts, systems and schemas: a Genesis, the places around the start, the people, the
// Referente, the Actor. Each call is a case of the bench, with the task, the agent, the Sculptor's specialty and how the game checks it.

import { Kernel } from '../../../src/kernel/kernel';
import { bundledFiles } from '../../../src/kernel/bundle';
import { memoryStore } from '../../../src/kernel/repo';
import { MockAiModels } from '../../../src/kernel/ai/mock';
import type { Schema, TextCall } from '../../../src/kernel/ai/models';
import { agentReply, examine, liaisonReply, npcDialogue, npcReply, npcSheet } from '../../../src/kernel/agents/minds';

export interface Case {
  /** `task` or `task:specialty`: the route the compatible endpoint would take. */
  route: string;
  task: string;
  agent: string;
  specialty?: string;
  /** The model the game would ask (the Sculptor and the Artist have their own). */
  model?: string;
  system: string;
  prompt: string;
  schema?: Schema;
  temperature?: number;
  /** Photos the call carries: an open model of the bench does not see them, the case is left out. */
  images: number;
  /** The answer of the local models, for the form of a program the game takes. */
  local: string;
}

/** The local models, with every call they answer kept. */
class Recording extends MockAiModels {
  readonly cases: Case[] = [];
  async text(call: TextCall): Promise<string> {
    const local = await super.text(call);
    this.cases.push({
      route: call.specialty ? `${call.task}:${call.specialty}` : call.task,
      task: call.task,
      agent: call.agent,
      ...(call.specialty ? { specialty: call.specialty } : {}),
      ...(call.model ? { model: call.model } : {}),
      system: call.system,
      prompt: call.prompt,
      ...(call.schema ? { schema: call.schema } : {}),
      ...(call.temperature !== undefined ? { temperature: call.temperature } : {}),
      images: call.images?.length ?? 0,
      local,
    });
    return local;
  }
}

/** A ring of places around the start, in order of distance. */
const ring = (r: number) => {
  const out: Array<[number, number]> = [];
  for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) if (x || y) out.push([x, y]);
  return out.sort((a, b) => Math.hypot(...a) - Math.hypot(...b));
};

/** Plays offline and gives every call the Council made. `log` says the steps. */
export async function capture(theme: string, places = 6, log: (s: string) => void = () => {}): Promise<Case[]> {
  const ai = new Recording();
  const k = await Kernel.boot({ files: bundledFiles, store: memoryStore(), ai });
  log('Genesi…');
  if (!(await k.runGenesis(theme))) throw new Error('la Genesi offline non è riuscita');
  for (const [cx, cy] of ring(2).slice(0, places)) {
    log(`luogo ${cx},${cy}…`);
    await k.planAhead(cx, cy).catch((e) => log(`  ${cx},${cy}: ${(e as Error).message}`));
  }
  const c = k.council;
  const persona = 'Una pastora anziana, schiva, che conosce ogni sentiero delle colline e diffida dei forestieri.';
  log('le persone, il Referente, l’Attore…');
  const npc = { chi: 'comune', name: 'Mirta', persona, mood: 'diffidente', mode: 'wander', carrying: ['bastone', 'forma di cacio'], place: 'il pascolo alto', history: [], facts: { ora: 'mattina', tempo: 'nebbia' } };
  await npcReply(c, npc, 'Buongiorno! Sai dove posso trovare acqua da bere?');
  await npcReply(c, { ...npc, history: [{ who: 'player', text: 'Buongiorno!' }, { who: 'npc', text: 'Mh. Buongiorno a te.' }] }, 'Mi daresti un pezzo di quel cacio? Ho fame.');
  const sheet = await npcSheet(c, { name: 'Mirta', persona, job: 'pastora', gender: 'donna', age: 'anziana', bonds: ['figlio Tano'], routine: 'all’alba al pascolo, al tramonto all’ovile', carries: ['bastone', 'forma di cacio'] });
  await npcReply(c, { ...npc, sheet }, 'Che cosa temi, quando scende la nebbia?', undefined, { agent: 'actor' });
  await npcDialogue(c, { name: 'Mirta', job: 'pastora', does: 'conta le pecore', memories: '', secrets: '' }, { name: 'Tano', job: 'mugnaio', bond: 'madre', does: 'porta la farina', memories: '', secrets: 'ha un debito col fabbro' }, 'il mulino sul torrente');
  await npcDialogue(c, { name: 'Mirta', job: 'pastora', sheet, does: 'conta le pecore', memories: '', secrets: '' }, { name: 'Tano', job: 'mugnaio', bond: 'madre', does: 'porta la farina', memories: '', secrets: '' }, 'il mulino sul torrente', undefined, { agent: 'actor' });
  await examine(c, { name: 'pietra miliare', description: 'una pietra squadrata ai margini del sentiero', lore: 'segna il confine dei pascoli' }, { luogo: 'il pascolo alto' });
  await liaisonReply(c, [], 'Vorrei che nella piazza del villaggio ci fosse una fontana con l’acqua che canta.');
  await liaisonReply(c, [], 'Mi daresti una runa per accendere il fuoco?');
  await agentReply(c, 'cartographer', [], 'Come scegli dove nasce un villaggio?');
  await k.freeCraft('intreccio una corda con l’erba secca').catch(() => undefined);
  return ai.cases;
}
