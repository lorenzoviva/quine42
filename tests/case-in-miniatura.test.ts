import { describe, expect, it } from 'vitest';
import { MockAiModels } from '../src/kernel/ai/mock';
import type { TextCall } from '../src/kernel/ai/models';
import type { MjNode } from '../src/kernel/mj';
import type { EnvironmentDef } from '../src/kernel/types';
import { LARGE_LOT, MEDIUM_LOT, narrowLot, oddLot, SMALL_LOT } from '../src/kernel/stamps';
import type { ChunkPlan } from '../src/kernel/agents/cartography';
import { oddBuildings } from '../src/kernel/validator';
import { boot } from './world';

// T651 (ADR-0334): the toy houses came back a third time, in neapolis's centre after its regeneration from the seed. Not from the Sculptor's
// checks (T428, T572: every entry fits its class) but from the lots: its Genesis wrote the environment «Quartiere dei Condomini» with houses
// of 5 × 5, walls included. On them a Large at 16 (6.25 tiles) does not fit, so `claimSizes` kept the forno of Ortensia Medium, 2.3 tiles,
// while the common houses beside it stand Large, 5.9 tiles. The validator refused a program with such buildings.
// T718 (ADR-0377): the Medium from the metre is 4 × 4 at 16 and stands on the buildings of 5 and 6 (80-67 % of their side): what the
// validator refuses now are the buildings narrower than 4, where no room of 9 tiles² fits and the Medium juts out.

/** A building of `n` × `n`, walls included, with its ring of free ground: the rule as neapolis's Cartographer wrote it (n = 5). */
function houses(n: number): MjNode {
  const m = n + 2;
  const row = (s: string) => `*${s}*`;
  const out = ['*'.repeat(m), row('h'.repeat(n)), ...Array.from({ length: n - 2 }, () => row(`h${'f'.repeat(n - 2)}h`)), row(`${'h'.repeat((n - 1) / 2)}d${'h'.repeat((n - 1) / 2)}`), '*'.repeat(m)];
  return {
    type: 'sequence',
    children: [
      // The draft cleared to the meadow, as a city's is paved: the buildings find room on every draft of trial.
      { type: 'prl', rules: [...'tpsmnrjk'].map((c) => ({ in: c, out: 'g', p: 1 })) },
      { type: 'one', rules: [{ in: Array.from({ length: m }, () => 'g'.repeat(m)).join('/'), out: out.join('/') }], steps: 3 },
      { type: 'path', from: 'd', to: 'g', on: 'gp', color: 'p', steps: 3 },
    ],
  } as unknown as MjNode;
}

const def = (program: MjNode): EnvironmentDef => ({ name: 'Quartiere dei Condomini', description: 'palazzine color sabbia', environment: 'mixed', program });

describe('the toy houses of a structure on a building of 5 × 5 (T651)', () => {
  it('a building is a small house or holds a Large: neither is odd', () => {
    expect(oddLot(4, 4)).toBe(false);
    expect(oddLot(3, 4)).toBe(false);
    expect(oddLot(5, 5)).toBe(true);
    expect(oddLot(6, 6)).toBe(true);
    expect(oddLot(4, 8)).toBe(true);
    expect(oddLot(7, 7)).toBe(false);
    expect(oddLot(7, 9)).toBe(false);
    expect([SMALL_LOT, LARGE_LOT]).toEqual([5, 7]);
    // The environments written from now (T718): a building is at least 4 × 4, walls included.
    expect(MEDIUM_LOT).toBe(4);
    expect([narrowLot(3, 3), narrowLot(3, 4), narrowLot(4, 4), narrowLot(5, 5), narrowLot(4, 8), narrowLot(7, 7)]).toEqual([true, true, false, false, false, false]);
  });

  it('the validator takes neapolis’s houses of 5 × 5 (they hold the Medium, T718) and those of 7 × 7, and refuses the houses of 3 × 3', async () => {
    const k = await boot();
    const narrow = k.validator.validateEnvironment('casette', def(houses(3)), k.palette, k.sampleDrafts(), k.strata);
    expect(narrow.join()).toMatch(/edifici di 3×3 caselle.*almeno 4 × 4.*struttura Media.*da 7 × 7 una Grande/);
    // Read from the rules, whatever the drafts: drafts of trial that place none do not let them through.
    expect(k.validator.validateEnvironment('casette', def(houses(3)), k.palette, [], k.strata).join()).toMatch(/edifici di 3×3/);
    expect(oddBuildings(houses(3), k.palette)).toEqual(['3×3']);
    expect(oddBuildings(houses(5), k.palette)).toEqual([]);
    expect(oddBuildings(houses(7), k.palette)).toEqual([]);
    for (const n of [5, 7]) expect(k.validator.validateEnvironment('quartiere-condomini', def(houses(n)), k.palette, k.sampleDrafts(), k.strata), String(n)).toEqual([]);
  });

  it('every environment of the seed has only small houses and buildings that hold a Large', async () => {
    const k = await boot();
    for (const [id, d] of Object.entries(k.content.layouts)) expect(k.validator.validateEnvironment(id, d, k.palette, k.sampleDrafts(), k.strata).join(), id).not.toMatch(/edifici di/);
  });

  it('the Cartographer’s houses of 3 × 3 go back to him; on the houses of 5 × 5 he writes again the structure he asks Medium is the one-room house of 4 × 4, never a toy house (T718)', async () => {
    const calls: string[] = [];
    class Cartographer extends MockAiModels {
      async text(call: TextCall): Promise<string> {
        if (call.task !== 'cartographer.environment') return super.text(call);
        calls.push(call.prompt);
        const program = houses(calls.length === 1 ? 3 : 5);
        return JSON.stringify({ id: 'quartiere_condomini', name: 'Quartiere dei Condomini', description: 'palazzine color sabbia con il citofono al portone', type: 'mixed', program_json: JSON.stringify(program), new_terrains: [], region: { name: 'Quartiere dei Condomini', description: 'le palazzine', direction: 'east', distance: 4, radius: 1 } });
      }
    }
    const k = await boot(new Cartographer());
    const r = await k.createEnvironment('un quartiere di condomini');
    expect(r.ok).toBe(true);
    expect(calls.length).toBe(2);
    // The second time the Cartographer is told why.
    expect(calls[1]).toMatch(/edifici di 3×3/);
    const id = Object.keys(k.content.layouts).find((x) => x.startsWith('quartiere_condomini'))!;
    expect(JSON.stringify(k.content.layouts[id].program)).toContain('hhhhh');
    // A place of it with the forno asked Medium, as the kernel makes a plan (from the metre): its building of 5 holds the Medium of 4 × 4.
    const plan = { place: { name: 'Piazzetta del forno', description: 'il forno di Ortensia' }, layout: id, objects: [], runes: [], fresh: [], structures: [{ concept: 'il forno di quartiere di Ortensia', size: 'medium' }], metric: true } as unknown as ChunkPlan;
    const lots = k.structureLotSizes(3, 0, plan);
    expect(lots.length).toBeGreaterThan(0);
    for (const l of lots) expect(narrowLot(l.w, l.h), JSON.stringify(lots)).toBe(false);
    expect(Math.min(lots[0].w, lots[0].h)).toBe(5);
    expect(Math.min(lots[0].w, lots[0].h)).toBeLessThan(LARGE_LOT);
  });
});
