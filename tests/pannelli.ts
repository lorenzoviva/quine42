// What the tests of the rich panels share (T782, ADR-0430): the two modules of trial (`espressivita/moduli/obj.terminal`, a terminal with a maze in
// it, and `obj.chessboard`, a board two play at), the small ones that open something from an event, and how one gets near a thing and away.
// Used by `pannelli-ricchi.test.ts` and by the suite of the vulnerabilities (`sicurezza/pannelli.test.ts`, V-072).

import type { Kernel } from '../src/kernel/kernel';
import type { PanelKey } from '../src/kernel/contract';
import type { TestModule } from './eventi';
import { DT } from './eventi';

/** A letter that comes to whoever takes something from the ground: a panel opened by nobody's action, in an event they caused. */
export const LETTER: TestModule = {
  events: ['item:taken'],
  ui: { id: 'letter', title: 'Una lettera', tab: false, elements: [{ type: 'text', label: 'Dice', field: 'letter.text' }, { type: 'button', id: 'burn', label: 'Brucia' }] },
  logic: `local M = {}
function M.on_event(name, data)
  ecs.set(data.who, "letter", { text = "Per " .. data.chi, hidden = "la firma" })
  ui.open(data.who, "letter")
end
function M.on_ui(user, action)
  ecs.set(user, "letter", { text = "cenere" })
end
return M`,
};

/** A box that opens by itself before whoever puts something down: a container opened outside any action. */
export const GIFT: TestModule = {
  events: ['item:dropped'],
  logic: `local M = {}
function M.on_event(name, data)
  world.open(ecs.first("gift_box"))
end
return M`,
};

/** Whatever a test asks of `ui.open` and `ui.close`, from inside a module, as the doing of who is its `user`; and what they answer in the turn of a system. */
export const ASKER: TestModule = {
  singleton: { asker: { turn: '' } },
  ui: [
    { id: 'plain', title: 'Aperto da sé', tab: false, elements: [{ type: 'label', label: 'Niente da fare qui.' }] },
    { id: 'desk', title: 'Scrittoio', elements: [{ type: 'button', id: 'go', label: 'Vai' }] },
  ],
  logic: `local M = {}
local function said(ok, why) return tostring(ok) .. (why and (":" .. why) or "") end
function M.on_act(id, user, action)
  local kind, panel, who = action:match("^(%a+) ?([^ ]*) ?(%d*)$")
  local whom = who ~= "" and tonumber(who) or user
  if kind == "open" then return said(ui.open(whom, panel)) end
  if kind == "from" then return said(ui.open(whom, panel, { entity = id })) end
  return said(ui.close(whom))
end
function M.update(dt)
  local a = ecs.get(ecs.first("asker"), "asker")
  if a.turn == "ask" then a.turn = said(ui.open(world.player(), "plain")) end
end
return M`,
};

/** The body of a thing of the tests `dx` tiles east of a wanderer; with an `origin`, one that is the same at every opening of the world. */
export function thing(k: Kernel, module: string, who = 'me', dx = 1.5, origin?: string): number {
  const at = k.as(who, () => k.wandererCarpet());
  return k.spawnModuleEntity(k.modules.get(module)!, at.x + dx, at.y, undefined, origin);
}

/** A wanderer is somewhere else, their carpet under them. */
export function moveTo(k: Kernel, who: string, x: number, y: number): void {
  k.as(who, () => {
    const p = k.wandererPos();
    Object.assign(k.carpet()!, { ox: x - p.x, oy: y - p.y });
  });
}

/** The world goes on for some ticks. */
export function ticks(k: Kernel, n: number): void {
  for (let i = 0; i < n; i++) k.tick(DT);
}

/** The shortest way out of the maze of the terminal, by the keys, read from what its panel shows: `map` has the sign, `floor` the walls (1) and the way out (2). */
export function wayOut(map: string, floor: string): PanelKey[] {
  const walls = floor.split('\n');
  const row = map.split('\n').findIndex((l) => l.includes('@'));
  const start = { r: row, c: map.split('\n')[row]!.indexOf('@'), way: [] as PanelKey[] };
  const seen = new Set([`${start.r},${start.c}`]);
  for (const queue = [start]; queue.length; ) {
    const at = queue.shift()!;
    if (walls[at.r]![at.c] === '2') return at.way;
    for (const [key, dr, dc] of [['up', -1, 0], ['down', 1, 0], ['left', 0, -1], ['right', 0, 1]] as const) {
      const r = at.r + dr, c = at.c + dc;
      if (walls[r]?.[c] === '1' || walls[r]?.[c] === undefined || seen.has(`${r},${c}`)) continue;
      seen.add(`${r},${c}`);
      queue.push({ r, c, way: [...at.way, key] });
    }
  }
  throw new Error('no way out of the maze');
}
