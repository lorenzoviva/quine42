// The Engineer's bench (T787): the brake on the money, and the prototype of the loop of turns with a scripted Engineer. No model is called.

import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { BenchModels, Brake, BrakeError, LocalEngineer, MOST_OUTPUT, systemWritten, worstCost } from '../lab/banco/ingegnere/modelli';
import { judge, shownOrder } from '../lab/banco/ingegnere/giudice';
import { tryInWorld } from '../lab/banco/ingegnere/prove';
import { REQUESTS } from '../lab/banco/ingegnere/richieste';
import { check, contractTool, draftOf, engineerLoop, LOOP_LIMITS, onWorkbench, readable, readTool, revisedCall, singleCall } from '../lab/scripts/ingegnere-ciclo';
import { Council } from '../src/kernel/agents/council';
import { EngineerRequest } from '../src/kernel/agents/engineer';
import { emptyUsage, type AiModels, type TextCall } from '../src/kernel/ai/models';
import { MockAiModels } from '../src/kernel/ai/mock';
import { bundledFiles } from '../src/kernel/bundle';
import { Kernel } from '../src/kernel/kernel';
import { memoryStore } from '../src/kernel/repo';

const world = (): Promise<Kernel> => {
  const ai = new MockAiModels();
  ai.corruptRate = 0;
  return Kernel.boot({ files: { ...bundledFiles }, store: memoryStore(), ai });
};
const ctx = { items: [], mechanics: [] };

/** An Engineer that answers what a test wrote, turn after turn. */
function scripted(answers: unknown[], usd = 0): AiModels & { calls: TextCall[] } {
  const calls: TextCall[] = [];
  return {
    name: 'copione',
    usage: emptyUsage(),
    limits: { text: 100 },
    calls,
    text: async (call) => {
      calls.push(call);
      call.onRecord?.({ model: call.model ?? '', agent: call.agent, task: call.task, prompt: 100, cached: 0, output: 10, thoughts: 0, usd });
      const a = answers[calls.length - 1];
      return typeof a === 'string' ? a : JSON.stringify(a);
    },
  };
}

/** A mechanic with a counter: kept in the store, or only in the component of the wanderer. */
const counter = (lasts: boolean) => ({
  name: lasts ? 'Conta che resta' : 'Conta che si perde',
  description: 'Un pulsante che conta.',
  panel: { title: 'Conta', elements: [{ type: 'button', id: 'conta', label: 'Conta' }, { type: 'text', label: 'Quante', field: 'tally.n' }] },
  logic: [
    'local M = {}',
    'function M.on_ui(user, action)',
    `  local n = (${lasts ? 'world.store_get("n")' : '(ecs.get(user, "tally") or {}).n'} or 0) + 1`,
    ...(lasts ? ['  world.store_set("n", n)'] : []),
    '  ecs.set(user, "tally", { n = n })',
    '  return "Uno in più."',
    'end',
    ...(lasts ? ['function M.update(dt)', '  for _, w in ipairs(world.wanderers()) do', '    if not ecs.get(w.id, "tally") then ecs.set(w.id, "tally", { n = world.store_get("n") or 0 }) end', '  end', 'end'] : []),
    'return M',
  ].join('\n'),
  cases: [{ title: 'Si conta', story: 'Il conto sale.', steps: [{ type: 'button', action: 'conta' }], duration: 0.5, watch: ['tally.n'] }],
});

describe('the brake', () => {
  it('a call starts only if the ceiling holds it at its dearest, counting those under way', () => {
    const b = new Brake(1);
    b.hold(0.6);
    expect(() => b.hold(0.5)).toThrow(BrakeError);
    b.settle(0.6, 0.1);
    expect(b.spent).toBeCloseTo(0.1);
    b.hold(0.5);
    b.settle(0.5, 0.5);
    expect(() => b.hold(0.5)).toThrow(/freno/);
  });

  it('counts every launch of the bench: the ledger is on the disk, and one that does not read stops it', () => {
    const file = path.join(mkdtempSync(path.join(tmpdir(), 'freno-')), 'spesa.json');
    const first = new Brake(5, file);
    first.hold(1);
    first.settle(1, 0.75);
    expect(JSON.parse(readFileSync(file, 'utf8')).usd).toBeCloseTo(0.75);
    const second = new Brake(5, file);
    expect(second.spent).toBeCloseTo(0.75);
    expect(() => second.hold(4.5)).toThrow(BrakeError);
    writeFileSync(file, '{"usd":"molto"}');
    expect(() => new Brake(5, file)).toThrow(BrakeError);
  });

  it('knows the price of every model it calls, and refuses one it does not', () => {
    expect(worstCost('gemini-4-argon', 60_000)).toBeGreaterThan(0.3);
    expect(() => worstCost('un-modello', 10)).toThrow(BrakeError);
  });

  it('asks Gemini for no more tokens than it held the money for, and counts what the call cost', async () => {
    const bodies: Array<{ generationConfig: Record<string, unknown> }> = [];
    const brake = new Brake(1);
    const fetchImpl = (async (_url: unknown, init: RequestInit) => {
      bodies.push(JSON.parse(String(init.body)));
      return new Response(JSON.stringify({ candidates: [{ content: { parts: [{ text: '{}' }] } }], usageMetadata: { promptTokenCount: 1_000_000, candidatesTokenCount: 0 } }));
    }) as typeof fetch;
    await new BenchModels({ brake, googleKey: 'finta', fetchImpl }).text({ agent: 'engineer', task: 'mechanic.design', system: 's', prompt: 'p', model: 'gemini-3.1-flash-lite', schema: { type: 'OBJECT' } });
    expect(bodies[0].generationConfig).toMatchObject({ maxOutputTokens: MOST_OUTPUT, responseMimeType: 'application/json' });
    expect(brake.spent).toBeCloseTo(0.25);
  });

  it('stops a call of Google before it leaves, and never sends one without its key', async () => {
    const call: TextCall = { agent: 'engineer', task: 'mechanic.design', system: 's', prompt: 'p', model: 'gemini-4-argon' };
    await expect(new BenchModels({ brake: new Brake(0.01), googleKey: 'finta' }).text(call)).rejects.toThrow(/freno/);
    await expect(new BenchModels({ brake: new Brake(5) }).text(call)).rejects.toThrow(/chiave/);
  });

  it('says written to the cache only the system, as the routes of the game write it (T788)', () => {
    // A first turn: the CLI wrote the whole prompt, 37 000 tokens; the system is 71 698 characters, 27 576 tokens of them.
    expect(systemWritten(37_000, 0, 71_698)).toBe(27_576);
    // A turn after: the system was read, what the CLI wrote is the conversation, which the game does not write.
    expect(systemWritten(15_500, 27_573, 71_698)).toBe(3);
    expect(systemWritten(15_500, 27_600, 71_698)).toBe(0);
    // Never more than what was written, and nothing without a prompt.
    expect(systemWritten(5_000, 0, 71_698)).toBe(5_000);
    expect(systemWritten(0, 0, 0)).toBe(0);
  });
});

describe('the tools of the loop', () => {
  it('read only what the study lists, from the map in memory: never who plays, what was spent, the settings, the prompts of the agents', () => {
    for (const p of ['modules/sys.work/logic.lua', 'modules/sys.work/manifest.json', 'models/index.json', 'world/canon.md', 'world/lexicon.md', 'world/style.md', 'world/rules.json', 'prompts/theme.md']) expect(readable(p), p).toBe(true);
    for (const p of ['world/people.json', 'world/players/me.json', 'world/stores/x.json', 'world/usage.json', 'world/bible.json', 'universe.json', 'seed.json', 'prompts/agents/engineer.md', 'modules/../universe.json', 'src/kernel/kernel.ts', '../.env', 'modules/x/../../universe.json']) {
      expect(readable(p), p).toBe(false);
      expect(readTool({ ...bundledFiles, [p]: 'SEGRETO' }, p)).not.toContain('SEGRETO');
    }
    expect(readTool({ 'modules/a.b/logic.lua': 'x'.repeat(20_000) }, 'modules/a.b/logic.lua').length).toBeLessThan(LOOP_LIMITS.readSize + 100);
    expect(readTool(bundledFiles, 'modules/')).toContain('sys.work');
  });

  it('give a section of the Contract, or say which there are', () => {
    expect(contractTool('limits')).toContain('subscriptions');
    expect(contractTool('segreti')).toMatch(/the sections are/);
  });

  it('the workbench keeps what a turn does not say', () => {
    const one = onWorkbench({}, { name: 'A', logic: 'return {}', panel: { title: 'x', elements: [{ type: 'button' }] } });
    const two = onWorkbench(one.bundle, { name: '', logic: 'return { }', panel: { title: '', elements: [] }, cases: [] });
    expect(two.wrote).toEqual(['logic']);
    expect(two.bundle).toMatchObject({ name: 'A', logic: 'return { }', panel: { title: 'x' } });
  });
});

describe('the loop of turns, with a scripted Engineer', () => {
  it('reads, is refused by the validator with the reason, mends, runs its cases and hands in', async () => {
    const k = await world();
    const models = new LocalEngineer();
    const r = await engineerLoop(new Council(models, () => k.council.world()), k, REQUESTS[0].text, { turns: 6, engineer: new EngineerRequest('claude-opus-5-6', 0.6), ctx });
    expect(r.how).toBe('submitted');
    expect(r.turns.map((t) => t.calls.map((c) => c.tool))).toEqual([['read', 'read', 'contract', 'validate'], ['validate', 'bench'], ['submit']]);
    expect(r.turns[0].gave).toMatch(/«world\/people.json» cannot be read/);
    expect(r.turns[0].gave).toMatch(/REFUSED[\s\S]*armour_up/);
    expect(r.turns[1].gave).toMatch(/passes/);
    expect(r.taken!.errors).toEqual([]);
    expect(r.taken!.logic).not.toContain('armour_up');
    // Each turn reads the ones before, after a head that never changes.
    expect(models.prompts[2].startsWith(models.prompts[0].split('\n\n# Turn 1')[0])).toBe(true);
    expect(models.prompts[2]).toContain('# Turn 1: the kernel');
    // Nothing entered the universe the bench was opened on.
    expect(k.modules.has(r.taken!.manifest.id)).toBe(false);
  });

  it('a single call is today’s: one answer, and one more with the reasons when it is refused', async () => {
    const k = await world();
    const bad = { ...counter(false), logic: 'local M = {}\nfunction M.on_ui(user, action) world.fly(user) end\nreturn M' };
    const models = scripted([bad, counter(false)]);
    const r = await singleCall(new Council(models, () => k.council.world()), k, 'Un conto', { engineer: new EngineerRequest('claude-opus-5-6', 0.6), ctx });
    expect(r.attempts.length).toBe(2);
    expect(r.attempts[0].feedback).toMatch(/fly/);
    expect(models.calls[1].prompt).toMatch(/THE PREVIOUS ATTEMPT DID NOT WORK/);
    expect(r.taken!.manifest.id).toBe('mech.conta-che-si-perde');
  });

  it('at the end of the turns the last bundle that validated is taken; past the ceiling no other model goes on', async () => {
    const k = await world();
    const wait = { plan: 'I look.', calls: [{ tool: 'validate' }], bundle: counter(true) };
    const broken = { plan: 'I break it.', calls: [{ tool: 'validate' }], bundle: { logic: 'return 3 +' } };
    const run = (answers: unknown[], turns: number, engineer: EngineerRequest, usd = 0) => {
      const models = scripted(answers, usd);
      return engineerLoop(new Council(models, () => k.council.world()), k, 'Un conto', { turns, engineer, ctx }).then((r) => ({ r, calls: models.calls.length }));
    };
    const ended = await run([wait, broken], 2, new EngineerRequest('claude-opus-5-6', 9));
    expect(ended.r).toMatchObject({ how: 'last-valid', stopped: 'turns' });
    expect(ended.r.taken!.logic).toContain('store_get');
    const dear = await run([wait, wait, wait, wait], 4, new EngineerRequest('claude-opus-5-6', 0.5), 0.2);
    expect(dear.calls).toBe(2);
    expect(dear.r).toMatchObject({ how: 'last-valid', stopped: 'ceiling' });
    const lost = await run(['non è JSON', 'nemmeno'], 2, new EngineerRequest('claude-opus-5-6', 9));
    expect(lost.r).toMatchObject({ how: 'nothing', stopped: 'turns' });
  });
});

describe('the loop mended', () => {
  const run = async (answers: unknown[], engineer: EngineerRequest, usd: number, mended: boolean) => {
    const k = await world();
    const models = scripted(answers, usd);
    const r = await engineerLoop(new Council(models, () => k.council.world()), k, 'Un conto', { turns: 6, engineer, ctx, mended });
    return { r, calls: models.calls };
  };
  const mine = { plan: 'My module.', calls: [{ tool: 'validate' }], bundle: counter(true) };
  const probe = { plan: 'I try something.', calls: [{ tool: 'bench' }], probe: true, bundle: { logic: counter(false).logic, cases: counter(false).cases } };

  it('a probe serves its turn and never enters: what the ceiling lets in is the module on the workbench', async () => {
    const mended = await run([mine, probe], new EngineerRequest('claude-opus-5-6', 0.5), 0.2, true);
    expect(mended.r.turns[1].gave).toMatch(/case «Si conta»: passes[\s\S]*that was a probe/);
    expect(mended.r.taken!.logic).toContain('store_get');
    // As § 7.2 has it, the last thing that validated enters: the probe.
    const plain = await run([mine, probe], new EngineerRequest('claude-opus-5-6', 0.5), 0.2, false);
    expect(plain.r.taken!.logic).not.toContain('store_get');
  });

  it('the last turn is announced when the money has room for one call and not for two', async () => {
    const { r, calls } = await run([mine, mine, mine, mine], new EngineerRequest('claude-opus-5-6', 0.7), 0.2, true);
    expect(calls.map((c) => /THE LAST ONE/.test(c.prompt))).toEqual([false, false, true]);
    expect(r).toMatchObject({ how: 'last-valid', stopped: 'ceiling' });
  });
});

describe('one revision with what the kernel saw', () => {
  it('two calls, the second with the module and what was seen of it; a revision that does not hold leaves the first', async () => {
    const k = await world();
    const run = async (answers: unknown[]) => {
      const models = scripted(answers);
      const r = await revisedCall(new Council(models, () => k.council.world()), k, 'Un conto', { engineer: new EngineerRequest('claude-opus-5-6', 0.6), ctx, trial: async () => 'VISTO NEL MONDO' });
      return { r, calls: models.calls };
    };
    const good = await run([counter(false), counter(true)]);
    expect(good.calls.length).toBe(2);
    expect(good.calls[1].prompt).toContain('VISTO NEL MONDO');
    expect(good.calls[1].prompt).toContain('case «Si conta»: passes');
    expect(good.calls[1].prompt).toContain('Conta che si perde');
    expect(good.r.taken!.logic).toContain('store_get');
    const worse = await run([counter(false), { ...counter(true), logic: 'return 3 +' }]);
    expect(worse.r.taken!.draft.name).toBe('Conta che si perde');
    const refused = await run([{ ...counter(true), logic: 'return 3 +' }, counter(true)]);
    expect(refused.calls[1].prompt).toContain('REFUSED');
    expect(refused.r.taken!.draft.name).toBe('Conta che resta');
  });
});

describe('the trial in a whole world', () => {
  it('sees what a module forgets when the world opens again', async () => {
    const k = await world();
    const trial = async (lasts: boolean) => {
      const c = check(k, await draftOf(counter(lasts), 'Un conto'));
      expect(c.errors).toEqual([]);
      return tryInWorld({ manifest: c.manifest, logic: c.logic });
    };
    const kept = await trial(true);
    expect(kept.error).toBeUndefined();
    expect(kept.changed).toEqual(['tally.n']);
    expect(kept.forgotten).toEqual([]);
    expect([...kept.faults.alone, ...kept.faults.reopened, ...kept.faults.many]).toEqual([]);
    const lost = await trial(false);
    expect(lost.forgotten).toEqual(['tally.n']);
  }, 120_000);
});

describe('the blind judge', () => {
  it('sees the modules in a drawn order, never whose they are; the verdicts come back to whom they belong', async () => {
    const k = await world();
    const of = async (lasts: boolean) => {
      const c = check(k, await draftOf(counter(lasts), 'Un conto'));
      return { module: { manifest: c.manifest, logic: c.logic }, cases: [] };
    };
    const group = { singola: await of(false), ciclo: await of(true) };
    const v = (overall: number) => ({ needs: [1, 1, 1, 1, 1], correct: overall, world: overall, overall, defects: [] });
    const orders = new Set<string>();
    for (const key of ['uno', 'due', 'tre', 'quattro', 'cinque', 'sei']) {
      const order = shownOrder(key, Object.keys(group));
      orders.add(order.join());
      // The judge prefers A, whoever is there.
      const models = scripted([{ a: v(8), b: v(3), ranking: ['a', 'b'], why: 'perché' }]);
      const r = await judge(models, 'claude-opus-5-6', REQUESTS[0], group, key);
      expect(r.ranking).toEqual(order);
      expect(r.verdicts[order[0]].overall).toBe(8);
      expect(r.verdicts[order[1]].overall).toBe(3);
      expect(models.calls[0].system + models.calls[0].prompt).not.toMatch(/ciclo|singola|contesto|single call|loop of turns|gemini|opus|sonnet|haiku|fable/i);
    }
    expect(orders.size).toBe(2);
    await expect(judge(scripted([{ a: v(8), why: '' }]), 'claude-opus-5-6', REQUESTS[0], group, 'uno')).rejects.toThrow(/incompleto/);
  });
});
