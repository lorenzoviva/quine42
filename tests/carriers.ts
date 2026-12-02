// The carriers of the tests of «portato da» (T511, ADR-0298): a drone one hangs from (its code carries), a mule one climbs on (a rule of the
// Council carries), a crate, a wagon of land; a field of ground to try them on, alone or in a multiplayer game with a thin client each. Used by
// `portato.test.ts`, `portato-molti.test.ts` and the suite of the vulnerabilities (`sicurezza/portato.test.ts`, V-052).

import { expect } from 'vitest';
import { bundledFiles } from '../src/kernel/bundle';
import { Kernel } from '../src/kernel/kernel';
import { MockAiModels } from '../src/kernel/ai/mock';
import { memoryStore } from '../src/kernel/repo';
import { SessionServer } from '../src/session/server';
import type { ThinClient } from '../src/session/thin';
import type { FileMap } from '../src/kernel/types';
import { DT, run, thin } from './fleet';

export const DRONE = 'prova.drone';
export const MULE = 'prova.mulo';
export const CRATE = 'prova.cassa';
export const WAGON = 'prova.vagone';

/** The code of the drone: one hangs from it; what the world's code may not do, tried; another wanderer seized (refused in a multiplayer game). */
const DRONE_LUA = [
  'local M = {}',
  'function M.on_act(id, user, action)',
  '  if action == "aggancia" then',
  '    if world.carry(user, id, { lz = 1.5, leave = "Lasciati cadere" }) then return "Ti aggrappi al drone." end',
  '    return "Non ci arrivi."',
  '  end',
  '  if action == "prova" then',
  "    -- What the world's code may not do (V-052): write the component, make one, carry in a circle, beyond the reach, itself.",
  '    local wrote = ecs.set(user, "carrier", { by = id, lz = 3 })',
  '    local e = ecs.spawn({ pos = { x = 0, y = 0 }, carrier = { by = id } })',
  '    local copy = ecs.get(user, "carrier")',
  '    if copy then copy.lz = 4 end',
  '    local c = world.carrier(user)',
  '    local list = world.carrying(id)',
  '    return tostring(wrote) .. "|" .. tostring(ecs.get(e, "carrier") == nil) .. "|" .. tostring(c and c.lz) .. "|" .. tostring(c and c.leave) .. "|" .. tostring(#list) .. "|" .. tostring(world.carry(id, user)) .. "|" .. tostring(world.carry(user, id, { lx = 9 })) .. "|" .. tostring(world.carry(user, user))',
  '  end',
  '  if action == "afferra" then',
  '    -- Another wanderer than the one acting: in a multiplayer game nobody is carried where they do not want to go.',
  '    local ws = world.wanderers()',
  '    for i = 1, #ws do',
  '      local w = ws[i]',
  '      if w.id ~= user then return "afferra:" .. tostring(world.carry(w.id, id, { lz = 1 })) end',
  '    end',
  '    return "afferra:nessuno"',
  '  end',
  '  if action == "sposta" then',
  '    -- Where something carried is, for Lua, is a copy: writing it moves nothing.',
  '    for _, e in ipairs(world.carrying(id)) do',
  '      local p = ecs.get(e, "pos")',
  '      p.x = p.x + 50',
  '    end',
  '    return "spostato"',
  '  end',
  'end',
  'return M',
  '',
].join('\n');

/** The seed with the carriers of the tests; `game` the match (a multiplayer game: `{ mode: 'multiplayer' }`). */
export function withCarriers(game?: Record<string, unknown>): FileMap {
  const cfg = JSON.parse(bundledFiles['universe.json']!);
  const acts = ['aggancia', 'prova', 'afferra', 'sposta'].map((id) => ({ id, label: id === 'aggancia' ? 'Aggrappati' : id }));
  const drone = { id: DRONE, name: 'Drone', kind: 'entity', description: 'Un drone che porta.', appearance: { glyph: 'D', color: '#99aabb' }, physics: { solid: false, radius: 0.3 }, logic: 'logic.lua', actions: acts };
  const mule = { id: MULE, name: 'Mulo', kind: 'entity', description: 'Un mulo paziente.', appearance: { glyph: 'M', color: '#8a6a4a' }, physics: { solid: false, radius: 0.4 }, actions: [{ id: 'monta', label: 'Monta in groppa', effects: [{ type: 'carry', height: 1, leave: 'Scendi dal mulo' }] }] };
  const crate = { id: CRATE, name: 'Cassa', kind: 'entity', description: 'Una cassa.', appearance: { glyph: 'C', color: '#a07040' }, physics: { solid: false, radius: 0.3 } };
  const wagon = { id: WAGON, name: 'Vagone', kind: 'entity', description: 'Un vagone aperto.', appearance: { glyph: 'V', color: '#556677' }, physics: { solid: false, radius: 0.6 }, vehicle: { medium: 'land', speed: 3, accel: 2, turn: 1 } };
  return {
    ...bundledFiles,
    ...(game ? { 'universe.json': JSON.stringify({ ...cfg, game: { ...cfg.game, ...game } }, null, 2) } : {}),
    [`modules/${DRONE}/manifest.json`]: JSON.stringify(drone, null, 1),
    [`modules/${DRONE}/logic.lua`]: DRONE_LUA,
    [`modules/${MULE}/manifest.json`]: JSON.stringify(mule, null, 1),
    [`modules/${CRATE}/manifest.json`]: JSON.stringify(crate, null, 1),
    [`modules/${WAGON}/manifest.json`]: JSON.stringify(wagon, null, 1),
  };
}

export async function boot(files: FileMap): Promise<Kernel> {
  const k = await Kernel.boot({ files, store: memoryStore(), ai: new MockAiModels() });
  for (let i = 0; i < 120 && k.chunks.get('0,0')?.stage !== 'planned'; i++) {
    k.tick(DT);
    await new Promise((r) => setTimeout(r, 25));
  }
  k.tick(DT);
  return k;
}

/** A field of ground 16 × 10 tiles in the first place (its corner `x0`, `y0`), everything else on it taken away; its wall and its ground. */
export function clearField(k: Kernel): { x0: number; y0: number; wall: string; ground: string } {
  const c = k.wandererCarpet();
  const x0 = Math.floor(c.x) + 1, y0 = Math.floor(c.y) + 1;
  const ground = Object.keys(k.palette).find((t) => t !== '?' && !k.palette[t].solid && (k.palette[t].layer ?? 'ground') === 'ground')!;
  const wall = Object.keys(k.palette).find((t) => t !== '?' && k.palette[t].solid && k.palette[t].layer !== 'liquid')!;
  for (let r = 0; r < 10; r++) for (let col = 0; col < 16; col++) expect(k.setTile(x0 + col, y0 + r, ground)).toBe(true);
  for (const id of k.ecs.query('pos')) {
    const p = k.ecs.get(id, 'pos');
    if (id !== k.wandererEntity && !k.ecs.has(id, 'player') && p.x > x0 - 4 && p.x < x0 + 20 && p.y > y0 - 4 && p.y < y0 + 14) k.ecs.destroy(id);
  }
  return { x0, y0, wall, ground };
}

/**
 * The field alone: the carpet still, the wanderer at its west side. `spawn` puts a thing of the tests there, `move` slides an entity (as its
 * code would) and ticks; `said` is what the world says.
 */
export async function field(files = withCarriers()) {
  const k = await boot(files);
  k.carpet()!.active = false;
  const { x0, y0, wall, ground } = clearField(k);
  /** The wanderer at a point of the carpet, on the ground. */
  const stand = (x: number, y: number) => {
    const p = k.wandererPos();
    Object.assign(k.carpet()!, { ox: x - p.x, oy: y - p.y });
    delete p.z;
    k.tick(DT);
  };
  stand(x0 + 2.5, y0 + 4.5);
  const spawn = (module: string, x: number, y: number) => k.spawnModuleEntity(k.modules.get(module)!, x, y);
  const move = (id: number, dx: number, dy: number, ticks = 1, turn = 0) => {
    for (let i = 0; i < ticks; i++) {
      const p = k.ecs.get(id, 'pos');
      p.x += dx;
      p.y += dy;
      const f = k.ecs.get(id, 'form');
      if (f && turn) f.yaw = (Number(f.yaw) || 0) + turn;
      k.tick(DT);
    }
  };
  const said: string[] = [];
  k.bus.on('ui:message', (m: { text: string }) => said.push(m.text));
  k.bus.on('ui:dialog', (m: { text: string }) => said.push(m.text));
  return { k, x0, y0, wall, ground, stand, spawn, move, said };
}

/**
 * The field in a multiplayer game: a server, Anna and Bruno each on a thin client of their own, a drone between them. `put` puts a wanderer
 * somewhere as the world would (their client told); `fly` moves the drone on the server while the world goes on; `droneIn` is its entity in a
 * mirror; `avatar` another wanderer's body there.
 */
export async function crowd() {
  const k = await boot(withCarriers({ mode: 'multiplayer', death: 3 }));
  k.carpet()!.active = false;
  const server = new SessionServer(k);
  const anna = await thin(server, 'anna', 'Anna');
  const bruno = await thin(server, 'bruno', 'Bruno');
  const all: ThinClient[] = [anna, bruno];
  const { x0, y0, wall } = clearField(k);
  const put = (id: string, x: number, y: number) => {
    k.as(id, () => {
      const p = k.wandererPos();
      delete p.z;
      Object.assign(k.carpet()!, { ox: x - p.x, oy: y - p.y });
    });
    k.tick(DT);
    k.bus.emit('wanderer:pushed', { id });
  };
  put('anna', x0 + 2.5, y0 + 4.5);
  put('bruno', x0 + 2.5, y0 + 6.5);
  const drone = k.spawnModuleEntity(k.modules.get(DRONE)!, x0 + 3.5, y0 + 4.5);
  run(server, all, 20);
  const fly = (dx: number, dy: number, frames: number) => run(server, all, frames, () => {
    const p = k.ecs.get(drone, 'pos');
    p.x += dx;
    p.y += dy;
  });
  const droneIn = (c: ThinClient) => c.k.ecs.query('module').find((e) => c.k.ecs.get(e, 'module').id === DRONE)!;
  const avatar = (c: ThinClient, id: string) => c.k.ecs.query('remote').find((e) => c.k.ecs.get(e, 'remote').id === id)!;
  const body = (id: string) => k.wandererAt(id)!.entity;
  return { k, server, anna, bruno, all, x0, y0, wall, put, drone, fly, droneIn, avatar, body };
}
