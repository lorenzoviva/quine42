// What the tests of the aim share (T783, ADR-0433): a rifle one wields, which notes down what it is asked and where it shoots, a system that notes
// what everybody presses, and the browsers of a game of many. Used by `mira.test.ts` and by the suite of the vulnerabilities (`sicurezza/mira.test.ts`).

import { bundledFiles } from '../src/kernel/bundle';
import { Kernel } from '../src/kernel/kernel';
import { MockAiModels } from '../src/kernel/ai/mock';
import { memoryStore } from '../src/kernel/repo';
import type { FileMap } from '../src/kernel/types';
import { SessionClient } from '../src/session/client';
import { fakeLink, type ClientMsg, type ServerMsg } from '../src/session/protocol';
import type { SessionServer } from '../src/session/server';
import { ThinClient } from '../src/session/thin';
import { DT, manyPlayers } from './eventi';

const SHOOTS = `local M = {}
function M.on_action(user, target, item)
  local a = input.aim(user)
  ecs.set(user, "shot", { n = ((ecs.get(user, "shot") or {}).n or 0) + 1, x = a.x, y = a.y, dx = a.dx, dy = a.dy, at = target or -1 })
  return "Bang!"
end
return M`;
/** What everybody holds, presses and points at, as Lua reads it: how many times each action was pressed, and the ticks in a row one was. */
const NOTES = `local M = {}
function M.update(dt)
  for _, w in ipairs(world.wanderers()) do
    local s = ecs.get(w.id, "seen") or ecs.set(w.id, "seen", { use = 0, alt = 0, up = 0, down = 0, left = 0, right = 0, held = "" }) and ecs.get(w.id, "seen")
    local held = ""
    for _, a in ipairs({ "up", "down", "left", "right", "use", "alt" }) do
      if input.pressed(a, w.id) then s[a] = s[a] + 1 end
      if input.held(a, w.id) then held = held .. a .. ";" end
    end
    s.held = held
    local m = input.aim(w.id)
    s.x, s.y, s.dx, s.dy = m.x, m.y, m.dx, m.dy
  end
end
return M`;

const item = (id: string, aim: boolean) => ({
  [`modules/${id}/manifest.json`]: JSON.stringify({ id, name: id, kind: 'item', logic: 'logic.lua', ...(aim ? { aim: true } : {}), appearance: { glyph: 'r', color: '#aaaaaa' }, item: { stackable: false, maxStack: 1, weight: 1, equippable: true } }),
  [`modules/${id}/logic.lua`]: SHOOTS,
});

export const RIFLE = 'item.rifle';
/** The same code, whose manifest does not say that it reads the aim. */
export const BLIND = 'item.blind';

export const armed = (files: FileMap = bundledFiles): FileMap => ({
  ...files,
  ...item(RIFLE, true),
  ...item(BLIND, false),
  'modules/sys.notes/manifest.json': JSON.stringify({ id: 'sys.notes', name: 'Note', kind: 'system', logic: 'logic.lua', order: 90 }),
  'modules/sys.notes/logic.lua': NOTES,
});

export const bootArmed = (many = false): Promise<Kernel> => Kernel.boot({ files: many ? manyPlayers(armed()) : armed(), store: memoryStore(), ai: new MockAiModels() });

/** A wanderer has a thing in hand. */
export function wield(k: Kernel, who: string, id: string): void {
  k.as(who, () => {
    const inv = k.inventory();
    let at = inv.slots.findIndex((s) => s?.item === id);
    if (at < 0) k.give(id, 1), (at = inv.slots.findIndex((s) => s?.item === id));
    if (inv.equipped !== at) k.equipSlot(at);
  });
}

export interface Seen {
  use: number;
  alt: number;
  up: number;
  down: number;
  left: number;
  right: number;
  held: string;
  x: number;
  y: number;
  dx: number;
  dy: number;
}
/** What the system of the notes saw of a wanderer. */
export const seenOf = (k: Kernel, who: string): Seen => ({ ...(k.ecs.get(k.wandererAt(who)!.entity, 'seen') as Seen) });
/** What the rifle wrote of a wanderer's last shot. */
export const shotOf = (k: Kernel, who: string): { n: number; x: number; y: number; dx: number; dy: number; at: number } | undefined => k.ecs.get(k.wandererAt(who)!.entity, 'shot');

export interface Browser {
  thin: ThinClient;
  sent: ClientMsg[];
  got: ServerMsg[];
  /** Where the cursor is from the body, in tiles; none, out of the scene. */
  cursor?: { x: number; y: number };
}

/** A browser of a game of many, without the page: a session, a mirror kernel, a cursor; what it says and what it hears. */
export async function browser(server: SessionServer, id: string): Promise<Browser> {
  const { server: s, client: c } = fakeLink();
  const sent: ClientMsg[] = [], got: ServerMsg[] = [];
  const send = c.send.bind(c);
  c.send = (m: ClientMsg) => {
    sent.push(structuredClone(m));
    send(m);
  };
  c.onMessage((m) => got.push(m));
  server.connect(s);
  const session = new SessionClient(c, { id });
  await session.ready;
  const k = await Kernel.boot({ files: session.files, store: memoryStore(), ai: new MockAiModels(), mirror: true });
  const out: Browser = { thin: new ThinClient(k, session), sent, got };
  k.pointer = () => out.cursor && { x: k.wandererPos().x + out.cursor.x, y: k.wandererPos().y + out.cursor.y };
  return out;
}

/** Frames of the browsers, each before a tick of the server. */
export function frames(server: SessionServer, all: Browser[], n: number, between?: () => void): void {
  for (let i = 0; i < n; i++) {
    between?.();
    for (const b of all) {
      b.thin.k.tick(DT);
      b.thin.frame(DT);
    }
    server.tick(DT);
  }
}
export const keysOf = (b: Browser) => b.sent.filter((m): m is Extract<ClientMsg, { t: 'keys' }> => m.t === 'keys');
