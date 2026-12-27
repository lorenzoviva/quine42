// The modules of the tests of the ambience (T774, ADR-0427): a system that asks what it is told, a thing that asks of the land around it, and an
// atlas with one region far from the others. Used by `ambiente.test.ts` and by the suite of the vulnerabilities (`sicurezza/ambiente.test.ts`).

import { MockAiModels } from '../src/kernel/ai/mock';
import { bundledFiles } from '../src/kernel/bundle';
import { Kernel, type KernelOptions } from '../src/kernel/kernel';
import { memoryStore } from '../src/kernel/repo';
import type { FileMap } from '../src/kernel/types';
import { withModules, type TestModule } from './eventi';

const LOGIC = `local M = {}
function M.ask(key, value, t)
  local ok, why = world.ambient_set(key, value, t)
  return { ok = ok, why = why }
end
function M.flood(n)
  local ok = 0
  for i = 1, n do if world.ambient_set("fog", i / n) then ok = ok + 1 end end
  return ok
end
-- What only Lua can write: a number past every tile, a length without an end.
function M.far(x) return (world.ambient_set("fog", 0.5, { x = x == "nan" and 0/0 or tonumber(x), y = 1 })) end
function M.long(s) return (world.ambient_set("fog", 0.5, { x = 1, y = 1, seconds = tonumber(s) })) end
function M.hour(x, y)
  local d = world.day()
  return { day = d.day, phase = d.phase, seconds = d.seconds, length = d.length, light = world.daylight(x, y), world = world.daylight() }
end
return M
`;

/** A system: what it asks without a point is of the whole world. */
export const SKY: TestModule = { logic: LOGIC };
/** A thing: only of the land of a point. */
const STONE: FileMap = {
  'modules/prova.sasso/manifest.json': JSON.stringify({ id: 'prova.sasso', name: 'un sasso', kind: 'entity', logic: 'logic.lua', appearance: { glyph: 'o', color: '#808080' } }),
  'modules/prova.sasso/logic.lua': LOGIC,
};

/** An atlas with one region, «La Conca», the places from 2 to 4 east and from −1 to 1 south, and none anywhere else. */
export const ATLAS = JSON.stringify({ regions: [{ id: 'conca', name: 'La Conca', description: 'una conca', environment: 'fields', center: [3, 0], radius: 1 }] });

/** A universe without the weather of the seed (T813), which asks too. */
export const still = (files: FileMap): FileMap => Object.fromEntries(Object.entries(files).filter(([p]) => !p.startsWith('modules/sys.weather/')));

export const world = (over: FileMap = {}): FileMap => ({ ...withModules(still(bundledFiles), { 'prova.cielo': SKY }), ...STONE, 'world/atlas.json': ATLAS, ...over });

export const open = (files: FileMap = world(), opts: Partial<KernelOptions> = {}): Promise<Kernel> => Kernel.boot({ files, store: memoryStore(), ai: new MockAiModels(), ...opts });

/** The point in the middle of a place. */
export const middle = (k: Kernel, cx: number, cy: number): { x: number; y: number } => ({ x: (cx + 0.5) * k.config.chunkSize, y: (cy + 0.5) * k.config.chunkSize });

/** A module asks, in a tick of its own (the share of a tick is proved in `sicurezza/ambiente.test.ts`). */
export function ask(k: Kernel, key: unknown, value?: unknown, t?: Record<string, unknown>, by = 'prova.cielo'): { ok: boolean; why?: string } {
  (k as unknown as { ambientAsks: { at: number } }).ambientAsks.at = -1;
  const r = k.runModule(by, 'ask', key, value, t);
  if (r.failed) throw new Error(k.faults.list().map((f) => `${f.key}: ${f.message}`).join('; '));
  return r.value as { ok: boolean; why?: string };
}

/** What each of some places looks like, asked of the kernel as the server asks it. */
export function looks(k: Kernel, ...places: Array<[number, number]>): unknown[] {
  // Loaded or not, a place is of its region: a view is of the loaded ones, so they are here.
  for (const [cx, cy] of places) (k as unknown as { ensureChunk(cx: number, cy: number, urgent: boolean): unknown }).ensureChunk(cx, cy, true);
  const view = k.ambientViewAt(0, 0);
  return places.map(([cx, cy]) => (view && `${cx},${cy}` in view.at ? view.looks[view.at[`${cx},${cy}`]!] : undefined));
}
