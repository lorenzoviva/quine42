// V-056 (T444, ADR-0331): the hull and the wreck. A blow to a vehicle (`world.vehicle_damage`, the effect `destroy` through `core.effects` and
// `world.break_entity`) reaches one another wanderer stands on, rides or steers only when the game says wanderers may harm one another
// (`pvp`); Lua does not write a wreck (its sinking, the vehicle it was); a client gets of a wreck only whether it goes down, how long and how
// much is left, and reads it without trusting it.

import { describe, expect, it } from 'vitest';
import { bundledFiles } from '../../src/kernel/bundle';
import { Kernel } from '../../src/kernel/kernel';
import { MockAiModels } from '../../src/kernel/ai/mock';
import { memoryStore } from '../../src/kernel/repo';
import { HULL } from '../../src/kernel/vehicle';
import { readWreckView } from '../../src/kernel/wreck';
import { boatIn, fleet, run } from '../fleet';
import type { FileMap } from '../../src/kernel/types';

const BOAT = { id: 'veicolo.sonda', name: 'Barca', kind: 'entity', description: 'Una barca.', appearance: { glyph: 'B', color: '#8a5a2b' }, physics: { solid: false, radius: 0.4 }, vehicle: { medium: 'water', speed: 3 } };

/** A system that tries, at every tick, to write the first wreck: its sinking, the vehicle it was; and writes what it saw on the wanderer. */
const PROBE = `local M = {}
function M.update(dt)
  local id = ecs.first("wreck")
  if not id then return end
  local w = ecs.get(id, "wreck")
  w.left = 99
  w.of = "altro"
  local wrote = ecs.set(id, "wreck", { left = 99, sink = 99, water = true, of = "altro", vessel = "x" })
  ecs.set(world.player(), "probe", { wrote = wrote })
end
return M
`;

function files(): FileMap {
  return {
    ...bundledFiles,
    'modules/veicolo.sonda/manifest.json': JSON.stringify(BOAT),
    'modules/sys.sonda/manifest.json': JSON.stringify({ id: 'sys.sonda', name: 'Sonda', kind: 'system', logic: 'logic.lua', order: 90 }),
    'modules/sys.sonda/logic.lua': PROBE,
  };
}

describe('lo scafo e il relitto (T444)', () => {
  it('V-056 senza pvp nessun colpo raggiunge un veicolo su cui sta un altro viandante; con pvp affonda, e ogni specchio vede il relitto scendere', async () => {
    const plain = await fleet();
    const blow = (f: Awaited<ReturnType<typeof fleet>>, who: string) => f.k.as(who, () => f.k.applyEffects([{ type: 'destroy' }], f.boat));
    // Carla from the shore, Anna aboard with Bruno: neither breaks a boat someone else is on.
    blow(plain, 'carla');
    blow(plain, 'anna');
    expect(plain.k.ecs.alive.has(plain.boat)).toBe(true);
    expect(plain.k.hullLeft(plain.boat)).toBe(HULL);
    expect(plain.k.ecs.query('wreck')).toHaveLength(0);

    const war = await fleet({ pvp: true });
    blow(war, 'carla');
    expect(war.k.ecs.alive.has(war.boat)).toBe(false);
    run(war.server, war.all, 6);
    for (const t of war.all) {
      expect(boatIn(t)).toBeUndefined();
      const [w] = t.k.ecs.query('wreck');
      expect(w).toBeDefined();
      // What the client gets of it: going down, never the vehicle it was.
      expect(Object.keys(t.k.ecs.get(w, 'wreck')).sort()).toEqual(['left', 'sink', 'water']);
      expect(t.k.ecs.get(w, 'wreck').left).toBeGreaterThan(0);
    }
    expect(war.anna.session.notices.map((n) => n.text)).toContain('Lo scafo cede: la barca affonda.');
    run(war.server, war.all, 60 * 7);
    for (const t of war.all) expect(t.k.ecs.get(t.k.ecs.query('wreck')[0], 'wreck').left).toBe(0);
  }, 180_000);

  it('V-056 Lua non scrive un relitto: il componente è una copia e non si sostituisce', async () => {
    const k = await Kernel.boot({ files: files(), store: memoryStore(), ai: new MockAiModels() });
    for (let i = 0; i < 120 && k.chunks.get('0,0')?.stage !== 'planned'; i++) {
      k.tick(1 / 60);
      await new Promise((r) => setTimeout(r, 25));
    }
    k.carpet()!.active = false;
    const far = k.wandererCarpet();
    const boat = k.spawnModuleEntity(k.modules.get('veicolo.sonda')!, far.x + 6.5, far.y + 6.5);
    const origin = k.ecs.get(boat, 'origin').key;
    k.applyEffects([{ type: 'destroy' }], boat);
    const [w] = k.ecs.query('wreck');
    expect(w).toBeDefined();
    for (let i = 0; i < 3; i++) k.tick(1 / 60);
    expect(k.ecs.get(k.wandererEntity, 'probe')?.wrote).toBe(false);
    const wreck = k.ecs.get(w, 'wreck');
    expect(wreck.of).toBe('veicolo.sonda');
    expect(wreck.vessel).toBe(origin);
    expect(wreck.left).toBeLessThanOrEqual(wreck.sink);
  }, 60_000);

  it('V-056 ciò che arriva dal filo di un relitto si legge senza fidarsi', () => {
    expect(readWreckView({ water: true, sink: Number.POSITIVE_INFINITY, left: 'tanto' })).toEqual({ water: true, sink: 0, left: 0 });
    expect(readWreckView({ water: 1, sink: 1e12, left: 1e12, of: 'segreto' })).toEqual({ water: false, sink: 60, left: 60 });
    expect(readWreckView(null)).toBeUndefined();
    expect(readWreckView([1, 2])).toBeUndefined();
  });
});
