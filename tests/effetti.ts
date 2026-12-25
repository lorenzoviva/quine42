// The module of the tests of the sounds and the effects (T784, ADR-0439): it asks what it is told. Used by `effetti.test.ts` and by the suite of the
// vulnerabilities (`sicurezza/effetti.test.ts`).

import { MockAiModels } from '../src/kernel/ai/mock';
import { bundledFiles } from '../src/kernel/bundle';
import type { WorldCue, WorldFlash } from '../src/kernel/cues';
import { Kernel, type KernelOptions } from '../src/kernel/kernel';
import { memoryStore } from '../src/kernel/repo';
import type { FileMap } from '../src/kernel/types';
import { SessionClient } from '../src/session/client';
import { fakeLink, type ServerMsg } from '../src/session/protocol';
import type { SessionServer } from '../src/session/server';
import { ThinClient } from '../src/session/thin';
import { DT, withModules, type TestModule } from './eventi';

const LOGIC = `local M = {}
local function said(ok, why) return { ok = ok, why = why } end
function M.sound(name, x, y) return said(world.sound(name, x, y)) end
function M.flash(kind, x, y, t) return said(world.flash(kind, x, y, t)) end
function M.flood(what, n, x, y)
  local ok = 0
  for i = 1, n do
    if what == "sound" and world.sound("forge-hammer", x, y) or what ~= "sound" and world.flash(what, x, y) then ok = ok + 1 end
  end
  return ok
end
-- What only Lua can write: no number, one without an end.
function M.odd(v) return said(world.flash("spark", tonumber(v) or 0/0, 0)) end
return M
`;
const BELL: TestModule = { logic: LOGIC };

export const world = (over: FileMap = {}, more: string[] = []): FileMap => ({ ...withModules(bundledFiles, Object.fromEntries(['prova.campana', ...more].map((id) => [id, BELL]))), ...over });

export const open = (files: FileMap = world(), opts: Partial<KernelOptions> = {}): Promise<Kernel> => Kernel.boot({ files, store: memoryStore(), ai: new MockAiModels(), ...opts });

export function run(k: Kernel, fn: string, ...args: unknown[]): any {
  return by(k, 'prova.campana', fn, ...args);
}
export function by(k: Kernel, module: string, fn: string, ...args: unknown[]): any {
  const r = k.runModule(module, fn, ...args);
  if (r.failed) throw new Error(k.faults.list().map((f) => `${f.key}: ${f.message}`).join('; '));
  return r.value;
}

/** Every cue the kernel says from now on. */
export function heard(k: Kernel): WorldCue[] {
  const out: WorldCue[] = [];
  k.bus.on('world:cue', (c) => void out.push(c));
  return out;
}

export const glow = (over: Partial<WorldFlash> = {}): WorldFlash => ({ flash: 'glow', x: 0, y: 0, size: 2, seconds: 0.6, color: '#ffffff', ...over });

/** A wanderer in a game of many with a thin client of their own; `said`, every message that came to them. */
export async function join(server: SessionServer, id: string): Promise<{ session: SessionClient; mirror: Kernel; said: ServerMsg[] }> {
  const said: ServerMsg[] = [];
  const { server: s, client: c } = fakeLink();
  c.onMessage((m) => void said.push(m));
  server.connect(s);
  const session = new SessionClient(c, { id });
  await session.ready;
  const mirror = await Kernel.boot({ files: session.files, store: memoryStore(), ai: new MockAiModels(), mirror: true });
  void new ThinClient(mirror, session);
  for (let i = 0; i < 20; i++) server.tick(DT);
  return { session, mirror, said };
}
