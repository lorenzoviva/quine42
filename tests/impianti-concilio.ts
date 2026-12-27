// What the tests of the precincts and the delves of the Council share (T795, ADR-0454): a Council of a world of its own on the local models, with the
// answers of a test first; the seed as a universe of a setting, with the regions a test gives its atlas.
import { bundledFiles } from '../src/kernel/bundle';
import { MockAiModels } from '../src/kernel/ai/mock';
import type { TextCall } from '../src/kernel/ai/models';
import { MemoryChunks } from '../src/kernel/chunks';
import { Kernel, type Chunk } from '../src/kernel/kernel';
import type { Deficit } from '../src/kernel/library';
import type { PrecinctBound } from '../src/kernel/precinct';
import { memoryStore } from '../src/kernel/repo';
import type { FileMap } from '../src/kernel/types';
import { NoComplexes } from './reti-sottosuolo-criteri';

/** The local models as the Council of a world of its own (they are not «offline»), with the answers of a test first, by task. */
export class CouncilAt extends MockAiModels {
  readonly name = 'prova' as 'offline';
  /** They write no world of their own: they are the Council of whatever world this is. */
  readonly world = undefined as unknown as string;
  calls: TextCall[] = [];
  constructor(readonly first: Partial<Record<string, unknown[]>> = {}) {
    super();
    this.corruptRate = 0;
  }
  async text(call: TextCall): Promise<string> {
    this.calls.push(call);
    const own = this.first[call.task ?? '']?.shift();
    return own === undefined ? super.text(call) : JSON.stringify(own);
  }
  asked(task: string): TextCall[] {
    return this.calls.filter((c) => c.task === task);
  }
}

/** Only what the enrichment asks for the lands: the world writes nothing else by itself. */
const QUIET = { chunks: 1, models: 1, sessions: 0, plots: 0, dialogues: 0, people: 0, packs: 0, entities: 0, inhabitants: 0, pieces: 0, reviews: 0, interiors: 0, lives: 0 };

export interface Land {
  id: string;
  name: string;
  center: [number, number];
  radius: number;
  environment?: string;
  promise?: string;
}

/** The seed as a universe of a setting that builds complexes, with these regions on its atlas. */
export function worldOf(setting: string | undefined, regions: Land[] = [], more: FileMap = {}, ai: Record<string, unknown> = {}): FileMap {
  const cfg = JSON.parse(bundledFiles['universe.json']);
  const atlas = { regions: regions.map((r) => ({ description: '', environment: 'village', ...r })) };
  return {
    ...bundledFiles,
    'world/atlas.json': JSON.stringify(atlas, null, 1) + '\n',
    'universe.json': JSON.stringify({ ...cfg, ...(setting ? { setting } : {}), complexes: true, ai: { ...cfg.ai, coefficients: QUIET, ...ai } }, null, 2) + '\n',
    ...more,
  };
}

/** Its complexes are never woven: what is asked here is where they stand. */
export const bootWorld = (files: FileMap, ai: MockAiModels = new CouncilAt(), chunks = new MemoryChunks()) => Kernel.boot({ files, store: memoryStore(), ai, chunks, forms: new NoComplexes() });

export const placesOf = (b: Pick<PrecinctBound, 'x' | 'y' | 'w' | 'h'>) => Array.from({ length: b.w * b.h }, (_, i): [number, number] => [b.x + (i % b.w), b.y + Math.floor(i / b.w)]);
export const at = (k: Kernel, cx: number, cy: number) => k.chunks.get(`${cx},${cy}`) as Chunk;
export const need = (genre: Deficit['genre'], target: string): Deficit => ({ genre, target, key: `${genre}:${target}`, distance: 0, want: 1, lack: 1 });
/** What the Council did not give, for the message of an assertion. */
export const shortfallsOf = (k: Kernel): string => k.shortfalls.list().map((s) => `${s.task}: ${s.reason}`).join(' | ');
