// V-073 (T791, ADR-0431): the outfit and fork policy events (`people:dress`, `people:fork`) via `world.choose(offer, choice)`.
// What must hold: ceilings live in `LUA_LIMITS.offers` (rule 8e); fork choices outside the feasible options of the offer (even valid
// `FORK_OPTIONS` not offered here), outfit choices outside offered garments or on the wrong zone, prototype keys, malformed values and
// replays on the same single-use offer are refused; only a module listening to that event may answer it; carpet runes (rule 8b), mirrors,
// read-only universes and floods past `LUA_LIMITS.offers.calls` are refused; no wanderer words, memories, sheets, persona or family enter
// `people:fork` or `people:dress`, and nothing of offers, traits or fork options leaves on the wire to multiplayer clients (rules 8f, 9).

import { describe, expect, it } from 'vitest';
import type { DecisionCall, DecisionModels, Decisions } from '../../src/kernel/ai/decisions';
import { MockAiModels } from '../../src/kernel/ai/mock';
import { bundledFiles } from '../../src/kernel/bundle';
import { LUA_LIMITS } from '../../src/kernel/contract';
import { Kernel } from '../../src/kernel/kernel';
import { traitsOf, type ForkOption, type Individual } from '../../src/kernel/npc/model';
import { memoryStore } from '../../src/kernel/repo';
import type { FileMap } from '../../src/kernel/types';
import { SessionClient } from '../../src/session/client';
import { fakeLink, type ServerMsg } from '../../src/session/protocol';
import { SessionServer } from '../../src/session/server';

const L = LUA_LIMITS.offers;
const STEP = 1 / 20;
const QUIET = { models: 0, sessions: 0, plots: 0, dialogues: 0, people: 0, packs: 0, entities: 0, inhabitants: 0, pieces: 0, reviews: 0, interiors: 0 };

class Online extends MockAiModels {
  readonly name = 'prova' as 'offline';
}

class SlowChoice implements DecisionModels {
  readonly name = 'lento';
  readonly zeroRetention = true;
  resolve?: (choice: string) => void;
  decide(_call: DecisionCall): Promise<Partial<Decisions>> {
    return new Promise((ok) => {
      this.resolve = (choice) => ok({ choice, steers: false, meta: false, outside: false, explicit: false, nonsense: false });
    });
  }
}

function makeFiles(opts: {
  forkLogic?: string;
  outfitLogic?: string;
  extraModules?: Record<string, { manifest: Record<string, unknown>; logic: string }>;
  scripts?: number;
  many?: boolean;
  kernelVer?: string;
} = {}): FileMap {
  const cfg = JSON.parse(bundledFiles['universe.json']);
  const people: Individual[] = [
    {
      name: 'Ada',
      kind: 'npc.villager',
      species: 'person',
      gender: 'female',
      job: 'fabbro',
      family: [{ name: 'Bruno', bond: 'sorella' }],
      routine: [],
      origin: '0,0#ada',
      persona: 'Segreto della persona di Ada.',
      memories: [{ when: 'giorno 1', text: 'Lucia Mondella abita in via Roma 12', weight: 3, wanderer: 'me' }],
      said: [{ wanderer: 'me', text: 'parola riservata del viandante', day: 1 }],
      sheet: { text: 'Scheda privata di Ada per l Attore.', fingerprint: 'fp' },
    },
  ];
  const files: FileMap = {
    ...bundledFiles,
    'universe.json': JSON.stringify(
      {
        ...cfg,
        ...(opts.kernelVer ? { kernel: opts.kernelVer, kernels: { from: opts.kernelVer.split('.').slice(0, 2).join('.') } } : {}),
        ...(opts.many ? { game: { mode: 'multiplayer', death: 3 } } : {}),
        ai: { ...cfg.ai, coefficients: { ...QUIET, lives: 0, scripts: opts.scripts ?? 0 } },
      },
      null,
      2,
    ),
    'world/people.json': JSON.stringify({ people, expected: [] }, null, 2),
  };
  if (opts.forkLogic !== undefined) {
    files['modules/world.forks/manifest.json'] = JSON.stringify({ id: 'world.forks', name: 'Bivi', kind: 'data', version: '0.1.0', logic: 'logic.lua', order: 80, events: ['people:fork', 'council:answer'] }, null, 2) + '\n';
    files['modules/world.forks/logic.lua'] = opts.forkLogic;
  }
  if (opts.outfitLogic !== undefined) {
    files['modules/world.outfits/manifest.json'] = JSON.stringify({ id: 'world.outfits', name: 'Abiti', kind: 'data', version: '0.1.0', logic: 'logic.lua', order: 80, events: ['people:dress'] }, null, 2) + '\n';
    files['modules/world.outfits/logic.lua'] = opts.outfitLogic;
  }
  for (const [id, m] of Object.entries(opts.extraModules ?? {})) {
    files[`modules/${id}/manifest.json`] = JSON.stringify({ id, name: id, kind: 'data', version: '0.1.0', logic: 'logic.lua', ...m.manifest }, null, 2) + '\n';
    files[`modules/${id}/logic.lua`] = m.logic;
  }
  return files;
}

describe('V-073 · abiti e bivi da Lua (people:dress, people:fork, world.choose)', () => {
  it('V-073 i tetti stanno in LUA_LIMITS.offers', () => {
    expect(L.garments.value).toBeLessThanOrEqual(64);
    expect(L.calls.value).toBeLessThanOrEqual(16);
    expect(L.timeout.value).toBeGreaterThanOrEqual(5);
    expect(L.timeout.value).toBeLessThanOrEqual(30);
  });

  it('V-073 scelte fuori dalle opzioni fattibili di people:fork, chiavi prototipo, malformate e replay sono rifiutati', async () => {
    const forkLogic = `local M = {}
function M.on_event(name, data)
  if name ~= "people:fork" then return end
  local a, wa = world.choose(data.offer, "__proto__")
  local b, wb = world.choose(data.offer, "constructor")
  local c, wc = world.choose(data.offer, "buy") -- valid FORK_OPTION, but NOT offered in data.options!
  local d, wd = world.choose(data.offer, "none")
  local e, we = world.choose(data.offer, 0 / 0)
  local ok, wok = world.choose(data.offer, data.options[1])
  local dup, wdup = world.choose(data.offer, data.options[1])
  world.store_set("res", { a = a, wa = wa, b = b, wb = wb, c = c, wc = wc, d = d, wd = wd, e = e, we = we, ok = ok, wok = wok, dup = dup, wdup = wdup })
end
return M
`;
    const k = await Kernel.boot({ files: makeFiles({ forkLogic }), store: memoryStore(), ai: new MockAiModels() });
    const opts: ForkOption[] = ['wait', 'continue'];
    expect(k.npc.chooseSeedFork(opts, traitsOf({ name: 'Ada' }, k.config.seed), { name: 'Ada', day: 1, phase: 'morning', step: 1, kind: 'blocked' })).toBe('wait');
    expect(k.stores.get('world.forks', 'res')).toMatchObject({
      a: false, wa: 'choice', b: false, wb: 'choice', c: false, wc: 'choice', d: false, wd: 'choice', e: false, we: 'choice', ok: true, dup: false, wdup: 'offer',
    });
  }, 60_000);

  it('V-073 capi non offerti, zone sbagliate, chiavi prototipo e replay in people:dress sono rifiutati', async () => {
    const outfitLogic = `local M = {}
function M.on_event(name, data)
  if name ~= "people:dress" then return end
  local a, wa = world.choose(data.offer, { head = "item.grembiule-cuoio" }) -- torso garment on head
  local b, wb = world.choose(data.offer, { torso = "item.moneta" }) -- non-garment item
  local c, wc = world.choose(data.offer, { __proto__ = "item.cappello-paglia" })
  local d, wd = world.choose(data.offer, { constructor = "item.cappello-paglia" })
  local m, wm = world.choose(data.offer, { torso = "item.grembiule-cuoio", __proto__ = "item.cappello-paglia" })
  local e, we = world.choose(data.offer, { "item.cappello-paglia" }) -- array instead of zone map
  local ok, wok = world.choose(data.offer, { torso = "item.grembiule-cuoio" })
  local dup, wdup = world.choose(data.offer, { head = "item.cappello-paglia" })
  world.store_set("res", { a = a, wa = wa, b = b, wb = wb, c = c, wc = wc, d = d, wd = wd, m = m, wm = wm, e = e, we = we, ok = ok, wok = wok, dup = dup, wdup = wdup })
end
return M
`;
    const k = await Kernel.boot({ files: makeFiles({ outfitLogic }), store: memoryStore(), ai: new MockAiModels() });
    expect(k.npc.chooseOutfit([], 'fabbro', 'Ada')).toEqual({ torso: 'item.grembiule-cuoio' });
    expect(k.stores.get('world.outfits', 'res')).toMatchObject({
      a: false, wa: 'choice', b: false, wb: 'choice', c: false, wc: 'choice', d: false, wd: 'choice', m: false, wm: 'choice', e: false, we: 'choice', ok: true, dup: false, wdup: 'offer',
    });
  }, 60_000);

  it('V-073 un modulo che non ascolta people:fork non può rispondere a un’offerta altrui (listen)', async () => {
    const leaker = `local M = {}
function M.on_event(name, data)
  if name ~= "people:fork" then return end
  local t = council.ask("choose", { question = "Cosa fare?", options = { wait = "aspetta", continue = "avanti" }, rule = "wait" })
  if t then world.store_set("offer", data.offer) end
  bus.emit("leak_fork", { offer = data.offer, pick = data.options[1] })
end
return M
`;
    const thief = `local M = {}
function M.on_event(name, data)
  if name ~= "lua:leak_fork" then return end
  local ok, why = world.choose(data.offer, data.pick)
  world.store_set("snipe", { ok = ok, why = why })
end
return M
`;
    const slow = new SlowChoice();
    const files = makeFiles({
      forkLogic: leaker,
      scripts: 1,
      extraModules: { 'prova.intruso': { manifest: { events: ['lua:leak_fork'], order: 10 }, logic: thief } },
    });
    const k = await Kernel.boot({ files, store: memoryStore(), ai: new Online(), decisions: slow });
    const pc = k.wandererCarpet();
    const prog = k.jobPrograms()[0];
    const id = k.spawnModuleEntity(k.modules.get('npc.villager')!, pc.x + 2, pc.y, undefined, '0,0#ada')!;
    k.ecs.set(id, 'identity', { name: 'Ada', persona: '', look: '', carrying: [], job: prog.names[0] });
    const ph = k.hourNow().phase;
    k.ecs.set(id, 'job', { id: prog.id, day: k.day(), phase: ph, tasks: [{ does: 'wait', duration: 10 }], forks: ['blocked'] });
    k.ecs.set(id, 'work', { phase: ph, day: k.day(), step: 1, fork: { reason: 'failed:no_way', step: 1, at: k.time } });
    for (let i = 0; i < 80; i++) {
      k.tick(STEP);
      if (i % 5 === 0) await new Promise((r) => setTimeout(r, 2));
    }
    expect(k.stores.get('prova.intruso', 'snipe')).toEqual({ ok: false, why: 'listen' });
    const offer = k.stores.get('world.forks', 'offer') as string;
    expect(offer).toBeTruthy();
    expect(k.npc.offerOpen(offer)).toBe(true);
    // Timeout settles the hung fork offer safely with the kernel's fallback!
    k.time += L.timeout.value + 1;
    for (let i = 0; i < 65; i++) k.tick(STEP);
    expect(k.npc.offerOpen(offer)).toBe(false);
    expect(k.ecs.get(id, 'work').fork).toBeUndefined();
  }, 60_000);

  it('V-073 regole 8f e 9: nessuna parola di viandante, ricordo, scheda o famiglia entra in people:fork o people:dress, e niente esce sul filo ai client', async () => {
    const forkSpy = `local M = {}
function M.on_event(name, data)
  if name == "people:fork" then
    world.store_set("seen_fork", data)
    world.choose(data.offer, data.options[1])
  end
end
return M
`;
    const outfitSpy = `local M = {}
function M.on_event(name, data)
  if name == "people:dress" then
    world.store_set("seen_dress", data)
    world.choose(data.offer, { torso = "item.grembiule-cuoio" })
  end
end
return M
`;
    const k = await Kernel.boot({ files: makeFiles({ forkLogic: forkSpy, outfitLogic: outfitSpy, many: true }), store: memoryStore(), ai: new MockAiModels() });
    const server = new SessionServer(k);
    const { server: s, client: c } = fakeLink();
    const sent: ServerMsg[] = [];
    const origSend = s.send.bind(s);
    s.send = (m) => {
      sent.push(JSON.parse(JSON.stringify(m)));
      origSend(m);
    };
    server.connect(s);
    await new SessionClient(c, { id: 'anna', cap: 100 }).ready;

    // Trigger both `people:dress` (via ensureIdentity) and `people:fork` (via live tick).
    const at = k.wandererAt('anna')!;
    const npc = k.spawnModuleEntity(k.modules.get('npc.villager')!, at.x + 2, at.y, undefined, '0,0#ada')!;
    await k.ensureIdentity(npc);
    const prog = k.jobPrograms().find((p) => p.id === 'smith')!;
    const ph = k.hourNow().phase;
    k.ecs.set(npc, 'job', { id: prog.id, day: k.day(), phase: ph, tasks: [{ does: 'wait', duration: 10 }], forks: ['blocked'] });
    k.ecs.set(npc, 'work', { phase: ph, day: k.day(), step: 1, fork: { reason: 'failed:no_way', step: 1, at: k.time } });
    for (let i = 0; i < 70; i++) server.tick(STEP);

    const seenDress = k.stores.get('world.outfits', 'seen_dress') as Record<string, unknown>;
    const seenFork = k.stores.get('world.forks', 'seen_fork') as Record<string, unknown>;
    expect(seenDress).toBeDefined();
    expect(seenFork).toBeDefined();
    const dump = JSON.stringify({ seenDress, seenFork });
    for (const secret of ['Lucia Mondella', 'via Roma', 'parola riservata', 'Segreto della persona', 'Scheda privata', 'Bruno', 'memories', 'family', 'sheet', 'persona']) {
      expect(dump, secret).not.toContain(secret);
    }
    const allowedDress = new Set(['offer', 'who', 'job', 'wears', 'zones', 'time']);
    for (const key of Object.keys(seenDress)) expect(allowedDress.has(key), `dress.${key}`).toBe(true);
    const allowedFork = new Set(['offer', 'who', 'job', 'kind', 'item', 'day', 'phase', 'step', 'options', 'traits', 'draw', 'time']);
    for (const key of Object.keys(seenFork)) expect(allowedFork.has(key), `fork.${key}`).toBe(true);

    const wire = JSON.stringify(sent);
    for (const never of [String(seenDress.offer), String(seenFork.offer), 'people:dress', 'people:fork', '"traits"', '"draw"']) {
      expect(wire, never).not.toContain(never);
    }
  }, 60_000);

  it('V-073 tetto a tick (rate), tappeto (module) e specchio (mirror) bloccano abusi su people:dress e people:fork', async () => {
    const floodLogic = `local M = {}
function M.on_event(name, data)
  if name ~= "people:dress" then return end
  local hit
  for i = 1, 25 do
    local ok, why = world.choose(data.offer, { head = "item.non-esiste" })
    if not ok and why == "rate" then hit = i break end
  end
  world.store_set("rate_at", hit or 0)
end
return M
`;
    const k = await Kernel.boot({ files: makeFiles({ outfitLogic: floodLogic }), store: memoryStore(), ai: new MockAiModels() });
    // Rate limit hits right after `LUA_LIMITS.offers.calls` and falls back to kernel outfitOf.
    expect(k.npc.chooseOutfit([], 'fabbro', 'Ada')).toEqual({ torso: 'item.grembiule-cuoio' });
    expect(k.stores.get('world.outfits', 'rate_at')).toBe(L.calls.value + 1);
    expect(k.faults.has('module:world.outfits:choose')).toBe(true);
    // Carpet rune cannot call world.choose (module).
    const self = k as unknown as { lineRunning: boolean };
    expect(k.sandbox.setLine('abiti', '(function() local ok, why = world.choose("fake", "wait"); return tostring(ok) .. ":" .. tostring(why) end)()')).toBeNull();
    self.lineRunning = true;
    try {
      expect(k.sandbox.runLine('abiti', true)).toBe('"false:module"');
    } finally {
      self.lineRunning = false;
    }
    // Mirror never lets world.choose succeed (even if invoked directly) and keeps outfitOf fallback.
    const m = await Kernel.boot({ files: makeFiles({ outfitLogic: floodLogic }), store: memoryStore(), ai: new MockAiModels(), mirror: true });
    expect(m.npc.chooseOutfit([], 'fabbro', 'Ada')).toEqual({ torso: 'item.grembiule-cuoio' });
    expect(m.stores.get('world.outfits', 'rate_at')).toBeUndefined();
  }, 60_000);
});
