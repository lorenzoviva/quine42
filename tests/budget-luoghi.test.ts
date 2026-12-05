// The budget no longer stops a place (T668, ADR-0352; ADR-0231 has no object left). Until L9 a new place was a call to the Cartographer, and
// when the budget refused it (the session's text, the day's cap of the gate, a key without credit) the place stayed a draft, held, asked again
// `BUDGET_RETRY` seconds later (T457). Now the kernel composes every place from the library, without a call: whatever the models refuse, a
// place is born, saved once, and nothing waits for the budget.
import { describe, expect, it } from 'vitest';
import { BudgetError, type TextCall } from '../src/kernel/ai/models';
import { MockAiModels } from '../src/kernel/ai/mock';
import { bundledFiles } from '../src/kernel/bundle';
import { MemoryChunks, type ChunkRecord } from '../src/kernel/chunks';
import { Kernel } from '../src/kernel/kernel';
import { memoryStore } from '../src/kernel/repo';
import { develop, settle } from './world';

/** The store of the plans, counting what is written to it. */
class Counting extends MemoryChunks {
  saved: string[] = [];
  async save(key: string, record: ChunkRecord): Promise<void> {
    this.saved.push(key);
    return super.save(key, record);
  }
}

/** The local models, refusing every call as `refuse` says once it is set: a budget error, another error. */
function models(refuse: { with?: () => Error }): { ai: MockAiModels; asked: () => string[] } {
  const ai = new MockAiModels();
  const asked: string[] = [];
  const text = ai.text.bind(ai);
  ai.text = async (call: TextCall) => {
    asked.push(call.task ?? '');
    if (refuse.with) throw refuse.with();
    return text(call);
  };
  return { ai, asked: () => asked };
}

async function world() {
  const chunks = new Counting();
  const refuse: { with?: () => Error } = {};
  const m = models(refuse);
  const k = await Kernel.boot({ files: bundledFiles, store: memoryStore(), ai: m.ai, chunks });
  await develop(k);
  chunks.saved = [];
  return { k, chunks, asked: m.asked, refuse };
}

const savedAt = (chunks: Counting, cx: number, cy: number) => chunks.saved.filter((key) => key.endsWith(`:${cx},${cy}`));

describe('il budget non ferma più i luoghi (T668; prima T457)', () => {
  it('coi modelli che rifiutano per budget un luogo nuovo si compone lo stesso, si salva una volta e non chiama nessuno', async () => {
    const { k, chunks, asked, refuse } = await world();
    // (5, 0) and (-5, 0) are land in the seed's world (open sea is the kernel's too).
    const cases: Array<[number, () => Error]> = [[5, () => new BudgetError('la spesa del giorno')], [-5, () => new Error('risposta senza senso')]];
    for (const [cx, error] of cases) {
      refuse.with = error;
      const before = asked().length;
      expect(await k.planAhead(cx, 0)).toBe('nuovo');
      expect(asked().length).toBe(before);
      expect(k.chunks.get(`${cx},0`)?.stage).toBe('planned');
      expect(k.chunks.get(`${cx},0`)?.place?.name).toBeTruthy();
      expect(savedAt(chunks, cx, 0)).toHaveLength(1);
    }
  });

  it('i luoghi attorno al viandante non aspettano niente: lontano da dove si era, nessuna bozza trattenuta', async () => {
    const { k, refuse } = await world();
    refuse.with = () => new BudgetError('il testo');
    Object.assign(k.carpet()!, { ox: 4 * k.config.chunkSize, oy: 4 * k.config.chunkSize });
    for (let i = 0; i < 400 && (i < 10 || [...k.chunks.values()].some((ch) => ch.stage === 'draft')); i++) {
      k.tick(1 / 60);
      await settle(5);
    }
    expect([...k.chunks.values()].filter((ch) => ch.stage === 'draft').map((ch) => ch.key)).toEqual([]);
    expect([...k.chunks.values()].some((ch) => ch.held)).toBe(false);
  });
});
