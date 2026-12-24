// V-071 (T792, ADR-0429): the day-policy events (`life:day`, `ventures:day`) and `world.day_choose(offer, choice)`.
// What must hold: ceilings live in `LUA_LIMITS.calendar` (rule 8e); choices outside the kernel's candidates, malformed values, forged or
// already-closed offers are refused (single-use offer, never double-executed); only a module that listens to the event may answer it; a
// carpet rune (wanderer, rule 8b), a mirror client and a read-only universe are refused; rate-limiting stops floods with one fault and a
// shortfall entry; a slow `council.ask` never stalls the calendar (timeout falls back to the kernel's default) and invariants (watched,
// alive, consumed) are re-checked when an async choice arrives; no wanderer words, memories or sheets enter the events, and nothing of
// offers or candidates leaves on the wire to multiplayer clients (rules 8f, 9).

import { describe, expect, it } from 'vitest';
import { MockAiModels } from '../../src/kernel/ai/mock';
import type { DecisionCall, DecisionModels, Decisions } from '../../src/kernel/ai/decisions';
import { bundledFiles } from '../../src/kernel/bundle';
import { LUA_LIMITS } from '../../src/kernel/contract';
import { Kernel } from '../../src/kernel/kernel';
import { calendarCandidates, LIFE_FILE, readLife, readPeople, repairSociety, type Individual, type People } from '../../src/kernel/npc/model';
import { memoryStore } from '../../src/kernel/repo';
import type { FileMap } from '../../src/kernel/types';
import { SessionClient } from '../../src/session/client';
import { playerFiles, publicFiles } from '../../src/session/files';
import { fakeLink, type ServerMsg } from '../../src/session/protocol';
import { SessionServer } from '../../src/session/server';

const L = LUA_LIMITS.calendar;
const STEP = 1 / 20;
const DAY = Kernel.DAY_SECONDS;
const at = (n: number, phase: 'morning' | 'day' | 'evening' | 'night') => (n + { morning: 0, day: 0.12, evening: 0.42, night: 0.58 }[phase] - 0.12) * DAY + 1;
const QUIET = { models: 0, sessions: 0, plots: 0, dialogues: 0, people: 0, packs: 0, entities: 0, inhabitants: 0, pieces: 0, reviews: 0, interiors: 0 };

const person = (name: string, gender: 'male' | 'female', job: string, place: string, extra: Partial<Individual> = {}): Individual => ({
  name,
  kind: 'npc.villager',
  species: 'person',
  gender,
  job,
  age: 'adulto',
  family: [],
  routine: [],
  place,
  origin: `${place === 'Borgo' ? '40,40' : '43,41'}#o-${name}`,
  persona: `Sei ${name}.`,
  ...extra,
});

function village(): People {
  return repairSociety({
    people: [
      person('Ada', 'female', 'contadina', 'Borgo', {
        family: [{ name: 'Bruno', bond: 'fidanzata', kind: 'betrothed' }],
        memories: [{ when: 'giorno 1', text: 'Lucia Mondella abita in via Roma 12', weight: 3, wanderer: 'me' }],
        said: [{ wanderer: 'me', text: 'segreto del viandante', day: 1 }],
      }),
      person('Bruno', 'male', 'boscaiolo', 'Borgo', { family: [{ name: 'Ada', bond: 'fidanzato', kind: 'betrothed' }] }),
      person('Carla', 'female', 'contadina', 'Borgo', { family: [{ name: 'Dario', bond: 'moglie', kind: 'spouse' }] }),
      person('Dario', 'male', 'pescatore', 'Rive', { family: [{ name: 'Carla', bond: 'marito', kind: 'spouse' }] }),
      person('Elsa', 'female', 'contadina', 'Borgo'),
      person('Fausto', 'male', 'contadino', 'Borgo'),
      person('Osvaldo', 'male', 'boscaiolo', 'Borgo', { age: 'vecchio' }),
    ],
    expected: [],
  }).people;
}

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

function makeFiles(opts: { logic?: string; events?: string[]; extraModules?: Record<string, { manifest: Record<string, unknown>; logic: string }>; scripts?: number; many?: boolean; life?: Record<string, unknown>; kernelVer?: string } = {}): FileMap {
  const cfg = JSON.parse(bundledFiles['universe.json']);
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
    'world/people.json': JSON.stringify(village(), null, 2),
  };
  if (opts.life) files[LIFE_FILE] = JSON.stringify(opts.life, null, 2) + '\n';
  if (opts.logic !== undefined) {
    files['modules/world.calendar/manifest.json'] = JSON.stringify({ id: 'world.calendar', name: 'Politica', kind: 'data', version: '0.1.0', logic: 'logic.lua', order: 80, events: opts.events ?? ['life:day', 'ventures:day', 'council:answer'] }, null, 2) + '\n';
    files['modules/world.calendar/logic.lua'] = opts.logic;
  }
  for (const [id, m] of Object.entries(opts.extraModules ?? {})) {
    files[`modules/${id}/manifest.json`] = JSON.stringify({ id, name: id, kind: 'data', version: '0.1.0', logic: 'logic.lua', ...m.manifest }, null, 2) + '\n';
    files[`modules/${id}/logic.lua`] = m.logic;
  }
  return files;
}

describe('V-071 · la politica del giorno da Lua (life:day, ventures:day, world.day_choose)', () => {
  it('V-071 i tetti sono del kernel, in una tabella sola', () => {
    expect(L.candidates.value).toBeLessThanOrEqual(16);
    expect(L.calls.value).toBeLessThanOrEqual(16);
    expect(L.timeout.value).toBeGreaterThanOrEqual(5);
    expect(L.timeout.value).toBeLessThanOrEqual(30);
  });

  it('V-071 una scelta fuori dai candidati, malformata o ripetuta sulla stessa offerta è rifiutata (offerta a uso singolo)', async () => {
    const logic = `local M = {}
function M.on_event(name, data)
  if name ~= "life:day" then return end
  local first = data.candidates[1] and data.candidates[1].id or "c1"
  local a, wa = world.day_choose(data.offer, "__proto__")
  local b, wb = world.day_choose(data.offer, "constructor")
  local c, wc = world.day_choose(data.offer, "c999")
  local d, wd = world.day_choose(data.offer, 0 / 0)
  local e, we = world.day_choose(123, first)
  local ok, wok = world.day_choose(data.offer, first)
  -- Replay on the exact same offer token: must be refused (single-use).
  local dup, wdup = world.day_choose(data.offer, first)
  world.store_set("res", { a = a, wa = wa, b = b, wb = wb, c = c, wc = wc, d = d, wd = wd, e = e, we = we, ok = ok, wok = wok, dup = dup, wdup = wdup })
end
return M
`;
    const k = await Kernel.boot({ files: makeFiles({ logic, events: ['life:day'] }), store: memoryStore(), ai: new MockAiModels() });
    const events = k.ageWorld(1);
    expect(events.length).toBeLessThanOrEqual(1);
    const res = k.stores.get('world.calendar', 'res') as Record<string, unknown>;
    expect(res).toMatchObject({ a: false, wa: 'choice', b: false, wb: 'choice', c: false, wc: 'choice', d: false, wd: 'choice', e: false, we: 'offer', ok: true, dup: false, wdup: 'offer' });
  }, 60_000);

  it('V-071 un modulo che non ascolta l’evento non può rispondere a un’offerta altrui (listen)', async () => {
    // `world.calendar` receives `life:day` and broadcasts the offer token to a bystander module that does NOT listen to `life:day`.
    const leaker = `local M = {}
function M.on_event(name, data)
  if name ~= "life:day" then return end
  -- Keep the offer open across ticks by asking council.ask("choose", …).
  local c1 = data.candidates[1]
  local t = council.ask("choose", { question = "Quale scelta?", options = { a = "prima", b = "seconda" }, rule = "a" })
  if t then world.store_set("offer", data.offer) end
  bus.emit("leak", { offer = data.offer, pick = c1 and c1.id or "none" })
end
return M
`;
    const thief = `local M = {}
function M.on_event(name, data)
  if name ~= "lua:leak" then return end
  local ok, why = world.day_choose(data.offer, data.pick)
  world.store_set("snipe", { ok = ok, why = why })
end
return M
`;
    const slow = new SlowChoice();
    const files = makeFiles({
      logic: leaker,
      scripts: 1,
      life: { day: 39, since: { 'betrothed|Ada|Bruno': 0 }, events: [] },
      extraModules: { 'prova.intruso': { manifest: { events: ['lua:leak'], order: 10 }, logic: thief } },
    });
    const k = await Kernel.boot({ files, store: memoryStore(), ai: new Online(), decisions: slow });
    k.time = at(40, 'morning');
    for (let i = 0; i < 80; i++) {
      k.tick(STEP);
      if (i % 5 === 0) await new Promise((r) => setTimeout(r, 2));
    }
    const snipe = k.stores.get('prova.intruso', 'snipe') as Record<string, unknown>;
    expect(snipe).toEqual({ ok: false, why: 'listen' });
    // Offer is still open (not hijacked by the non-listener).
    const offer = k.stores.get('world.calendar', 'offer') as string;
    expect(k.npc.offerOpen(offer)).toBe(true);
  }, 60_000);

  it('V-071 solo un modulo del mondo sceglie: mai una riga del tappeto (regola 8b), mai uno specchio, mai un universo in sola lettura', async () => {
    const k = await Kernel.boot({ files: makeFiles(), store: memoryStore(), ai: new MockAiModels() });
    const self = k as unknown as { lineRunning: boolean };
    expect(k.sandbox.setLine('politica', '(function() local ok, why = world.day_choose("l1x", "none"); return tostring(ok) .. ":" .. tostring(why) end)()')).toBeNull();
    self.lineRunning = true;
    try {
      expect(k.sandbox.runLine('politica', true)).toBe('"false:module"');
    } finally {
      self.lineRunning = false;
    }

    // Mirror client refuses `world.day_choose`.
    const probe = `local M = {}\nfunction M.try_choose() local ok, why = world.day_choose("l1x", "none"); return tostring(ok) .. ":" .. tostring(why) end\nreturn M\n`;
    const mirror = await Kernel.boot({ files: makeFiles({ extraModules: { 'prova.specchio': { manifest: {}, logic: probe } } }), store: memoryStore(), ai: new MockAiModels(), mirror: true });
    expect(mirror.runModule('prova.specchio', 'try_choose').value).toBe('false:mirror');

    // Read-only universe (future kernel contract) refuses `world.day_choose`.
    const ro = await Kernel.boot({ files: makeFiles({ kernelVer: '9.9.0', extraModules: { 'prova.solalettura': { manifest: {}, logic: probe } } }), store: memoryStore(), ai: new MockAiModels() });
    expect(ro.readOnly()).toBeDefined();
    expect(ro.runModule('prova.solalettura', 'try_choose').value).toBe('false:readonly');
  }, 60_000);

  it('V-071 troppe chiamate a world.day_choose in un tick: tetto del kernel (regola 8e), guasto unico che passa dopo un secondo quieto', async () => {
    const flooder = `local M = {}
function M.flood(n)
  local rates = 0
  for i = 1, n do
    local ok, why = world.day_choose("l-inesistente", "none")
    if not ok and why == "rate" then rates = rates + 1 end
  end
  return rates
end
return M
`;
    const k = await Kernel.boot({ files: makeFiles({ extraModules: { 'prova.raffica': { manifest: {}, logic: flooder } } }), store: memoryStore(), ai: new MockAiModels() });
    k.tick(STEP);
    const excess = 25;
    expect(k.runModule('prova.raffica', 'flood', L.calls.value + excess).value).toBe(excess);
    expect(k.faults.get('module:prova.raffica:calendar')?.message).toContain(`più di ${L.calls.value}`);
    expect(k.shortfalls.list().some((s) => s.outcome === 'gap' && s.needs?.name === 'world.day_choose')).toBe(true);
    // Passes after a quiet second.
    for (let i = 0; i < 70; i++) k.tick(STEP);
    expect(k.faults.has('module:prova.raffica:calendar')).toBe(false);
  }, 60_000);

  it('V-071 un council.ask lento non ferma il calendario (scadenza → scelta del kernel) e gli invarianti (visto dal viandante) si ricontrollano alla risposta', async () => {
    // Part A: slow `council.ask` that never resolves -> after `L.timeout` seconds, kernel falls back to its own default and writes `life.json`.
    const v = village();
    const probe = await Kernel.boot({ files: makeFiles(), store: memoryStore(), ai: new MockAiModels() });
    const seed = probe.config.seed;
    const programs = probe.jobPrograms();
    const life = { day: 39, since: { 'betrothed|Ada|Bruno': 0, 'spouse|Carla|Dario': 0, 'colleague|Ada|Elsa': 0 }, events: [] as never[] };
    let multiDay = -1;
    let passingIds: string[] = [];
    for (let d = 40; d < 120; d++) {
      const c = calendarCandidates({ people: v.people, life: { ...life, day: d - 1 }, day: d, seed, programs });
      const pass = c.candidates.filter((x) => x.pass);
      if (pass.length >= 2) {
        multiDay = d;
        passingIds = pass.map((x) => x.id);
        break;
      }
    }
    expect(multiDay).toBeGreaterThanOrEqual(40);

    const hung = new SlowChoice();
    const k1 = await Kernel.boot({ files: makeFiles({ scripts: 1, life: { ...life, day: multiDay - 1 } }), store: memoryStore(), ai: new Online(), decisions: hung });
    k1.time = at(multiDay, 'morning');
    for (let i = 0; i < 65; i++) k1.tick(STEP);
    // Offer is waiting on the hung `council.ask`.
    expect(hung.resolve).toBeDefined();
    expect(readLife(k1.files[LIFE_FILE])?.day).toBe(multiDay - 1);
    // Advance past timeout (`L.timeout` seconds) and tick until the next 1-second NPC tick: kernel settles with default!
    k1.time += L.timeout.value + 1;
    for (let i = 0; i < 65; i++) k1.tick(STEP);
    expect(readLife(k1.files[LIFE_FILE])?.day).toBe(multiDay);

    // Part B: wanderer walks next to the chosen person while `council.ask` is in flight -> invariant re-checked, watched person untouched!
    const slow2 = new SlowChoice();
    const k2 = await Kernel.boot({ files: makeFiles({ scripts: 1, life: { ...life, day: multiDay - 1 } }), store: memoryStore(), ai: new Online(), decisions: slow2 });
    const targetCand = calendarCandidates({ people: v.people, life: { ...life, day: multiDay - 1 }, day: multiDay, seed, programs }).candidates.find((x) => x.id === passingIds[1])!;
    k2.time = at(multiDay, 'morning');
    for (let i = 0; i < 65; i++) k2.tick(STEP);
    expect(slow2.resolve).toBeDefined();
    // Place the chosen individual's body right next to the wanderer (within LIFE_SIGHT = 16) before the async answer arrives!
    const pc = k2.wandererCarpet();
    const body = k2.spawnModuleEntity(k2.modules.get('npc.villager')!, pc.x + 2, pc.y + 2, undefined, v.people.find((p) => p.name === targetCand.who[0])!.origin)!;
    k2.ecs.set(body, 'identity', { name: targetCand.who[0], persona: '', look: '', carrying: [], wearing: [], job: 'contadina' });
    slow2.resolve!(passingIds[1]);
    for (let i = 0; i < 20; i++) {
      k2.tick(STEP);
      await new Promise((r) => setTimeout(r, 2));
    }
    const after = readLife(k2.files[LIFE_FILE])!;
    expect(after.day).toBe(multiDay);
    // Because the person became watched while the Council was thinking, the event did NOT execute!
    expect(after.events).toEqual([]);
  }, 90_000);

  it('V-071 regole 8f e 9: nessuna parola di viandante né ricordo negli eventi del giorno, e ai client in multigiocatore non esce nulla di offerte né candidati', async () => {
    const spy = `local M = {}
function M.on_event(name, data)
  if name == "life:day" then
    world.store_set("seen_life", data)
    world.day_choose(data.offer, data.default or "none")
  end
end
return M
`;
    const files = makeFiles({ logic: spy, events: ['life:day'], many: true, life: { day: 39, since: { 'betrothed|Ada|Bruno': 0 }, events: [] } });
    const k = await Kernel.boot({ files, store: memoryStore(), ai: new MockAiModels() });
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
    k.time = at(40, 'morning');
    for (let i = 0; i < 70; i++) server.tick(STEP);

    // Inspect what Lua received in `life:day`: only allowed candidate fields, NEVER wanderer memories/said/persona.
    const seen = k.stores.get('world.calendar', 'seen_life') as { offer: string; candidates: Array<Record<string, unknown>> };
    expect(seen).toBeDefined();
    expect(seen.candidates.length).toBeGreaterThan(0);
    const dump = JSON.stringify(seen);
    for (const secret of ['Lucia Mondella', 'via Roma', 'segreto del viandante', 'persona', 'memories', 'family']) expect(dump, secret).not.toContain(secret);
    const allowed = new Set(['id', 'kind', 'who', 'to', 'place', 'chunk', 'chance', 'draw', 'pass']);
    for (const cand of seen.candidates) for (const key of Object.keys(cand)) expect(allowed.has(key), `campo inatteso: ${key}`).toBe(true);

    // Nothing of the offer token, candidates, or `life.json` leaves to a client on the wire or in file lists.
    for (const outFiles of [playerFiles(k.files), publicFiles(k.files)]) expect(outFiles[LIFE_FILE]).toBeUndefined();
    const wire = JSON.stringify(sent);
    for (const never of [seen.offer, 'life:day', 'ventures:day', 'day_choose', '"candidates"']) expect(wire, never).not.toContain(never);
    expect(readPeople(k.files).people.length).toBeGreaterThan(0);
  }, 90_000);
});
