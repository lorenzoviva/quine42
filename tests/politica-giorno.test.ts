// T792 (ADR-0429): the life calendar and venture rules as seed policy (`life:day`, `ventures:day`, `world.day_choose`, `world.calendar`).
// The kernel computes every valid, unwatched candidate of the day and hands them to listening modules via an event; a module chooses (or
// asks the Council with `council.ask("choose", …)`, or leaves the choice to the kernel); the engine in TypeScript writes the registries,
// removes bodies, commits, and asks the Narrator for tales.
// Covers: candidate parity, fallback without the module or with a silent/broken module, rejection of choices outside candidates, `choose`
// with ZDR decisions vs Google/scripts=0, and a sailors trial module living under different life & venture rules.

import { describe, expect, it } from 'vitest';
import { MockAiModels } from '../src/kernel/ai/mock';
import type { DecisionCall, DecisionModels, Decisions } from '../src/kernel/ai/decisions';
import { bundledFiles } from '../src/kernel/bundle';
import { MemoryChunks } from '../src/kernel/chunks';
import { Kernel } from '../src/kernel/kernel';
import {
  calendarCandidates,
  calendarDay,
  describeLifeCandidate,
  HARVEST_DAY,
  LIFE_FILE,
  readLife,
  readPeople,
  repairSociety,
  selectLifeCandidates,
  YEAR_DAYS,
  type Individual,
  type JobProgram,
  type People,
} from '../src/kernel/npc/model';
import { memoryStore } from '../src/kernel/repo';
import type { FileMap } from '../src/kernel/types';
import { developAll } from './espressivita/banco';

const STEP = 1 / 20;
const DAY = Kernel.DAY_SECONDS;
const at = (n: number, phase: 'morning' | 'day' | 'evening' | 'night') => (n + { morning: 0, day: 0.12, evening: 0.42, night: 0.58 }[phase] - 0.12) * DAY + 1;
const QUIET = { models: 0, sessions: 0, plots: 0, dialogues: 0, people: 0, packs: 0, entities: 0, inhabitants: 0, pieces: 0, reviews: 0, interiors: 0 };

const CALENDAR_PREFIX = 'modules/world.calendar/';
const withoutCalendar = (files: FileMap): FileMap => Object.fromEntries(Object.entries(files).filter(([p]) => !p.startsWith(CALENDAR_PREFIX)));
const withCalendarLogic = (files: FileMap, logic: string, events: string[] = ['life:day', 'ventures:day', 'council:answer']): FileMap => ({
  ...files,
  'modules/world.calendar/manifest.json': JSON.stringify({ id: 'world.calendar', name: 'Politica di prova', kind: 'data', version: '0.1.0', logic: 'logic.lua', order: 80, events }, null, 2) + '\n',
  'modules/world.calendar/logic.lua': logic,
});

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
  const people: Individual[] = [
    person('Ada', 'female', 'contadina', 'Borgo', { family: [{ name: 'Bruno', bond: 'fidanzata', kind: 'betrothed' }] }),
    person('Bruno', 'male', 'boscaiolo', 'Borgo', { family: [{ name: 'Ada', bond: 'fidanzato', kind: 'betrothed' }] }),
    person('Carla', 'female', 'contadina', 'Borgo', { family: [{ name: 'Dario', bond: 'moglie', kind: 'spouse' }] }),
    person('Dario', 'male', 'pescatore', 'Rive', { family: [{ name: 'Carla', bond: 'marito', kind: 'spouse' }] }),
    person('Elsa', 'female', 'contadina', 'Borgo'),
    person('Fausto', 'male', 'contadino', 'Borgo'),
    person('Gemma', 'female', 'erborista', 'Borgo', { age: 'giovane', traits: { curiosity: 0.9, openness: 0.8 } }),
    person('Igor', 'male', 'senza lavoro', 'Rive', { traits: { curiosity: 0.9 } }),
    person('Lena', 'female', 'pescatrice', 'Rive'),
    person('Mauro', 'male', 'pescatore', 'Rive', { traits: { temper: 0.9, distrust: 0.9 } }),
    person('Nella', 'female', 'tessitrice', 'Rive', { age: 'anziana' }),
    person('Osvaldo', 'male', 'boscaiolo', 'Borgo', { age: 'vecchio' }),
    person('Pia', 'female', 'boscaiola', 'Borgo'),
    person('Quinto', 'male', 'pescatore', 'Rive'),
    person('Rita', 'female', 'contadina', 'Rive'),
    person('Saverio', 'male', 'boscaiolo', 'Rive'),
  ];
  return repairSociety({ people, expected: [] }).people;
}

class Online extends MockAiModels {
  readonly name = 'prova' as 'offline';
}

/** Fake decision layer for `council.ask("choose", …)`: records calls and picks what `pick` decides. */
class ChoiceLayer implements DecisionModels {
  readonly name = 'prova-jev';
  calls: DecisionCall[] = [];
  constructor(
    readonly zeroRetention: boolean,
    private readonly pick: (options: Record<string, string>) => string,
  ) {}
  async decide(call: DecisionCall): Promise<Partial<Decisions>> {
    this.calls.push(call);
    const q = call.questions.choice as { criteria?: Record<string, string> } | undefined;
    const chosen = q?.criteria ? this.pick(q.criteria) : 'c1';
    return { choice: chosen, steers: false, meta: false, outside: false, explicit: false, nonsense: false };
  }
}

async function bootLife(opts: { files?: FileMap; people?: People; lives?: number; scripts?: number; decisions?: DecisionModels; online?: boolean } = {}): Promise<Kernel> {
  const base = opts.files ?? bundledFiles;
  const cfg = JSON.parse(base['universe.json']);
  const files: FileMap = {
    ...base,
    'universe.json': JSON.stringify({ ...cfg, ai: { ...cfg.ai, coefficients: { ...QUIET, lives: opts.lives ?? 0, scripts: opts.scripts ?? 0 } } }, null, 2),
    'world/people.json': JSON.stringify(opts.people ?? village(), null, 2),
  };
  return Kernel.boot({ files, store: memoryStore(), ai: opts.online ? new Online() : new MockAiModels(), ...(opts.decisions ? { decisions: opts.decisions } : {}) });
}

async function bootVentureWorld(files: FileMap = bundledFiles): Promise<Kernel> {
  const k = await Kernel.boot({ files, store: memoryStore(), ai: new MockAiModels(), chunks: new MemoryChunks() });
  await developAll(k);
  for (const id of k.ecs.query('mind')) k.ecs.destroy(id);
  return k;
}

const placeOf = (k: Kernel) => {
  const pc = k.wandererCarpet();
  const S = k.config.chunkSize;
  return { key: `${Math.floor(pc.x / S)},${Math.floor(pc.y / S)}`, cx: Math.floor(pc.x / S), cy: Math.floor(pc.y / S), S };
};

const roomyPlace = (k: Kernel) => {
  const here = placeOf(k);
  const S = here.S;
  const path = (k as unknown as { pathCode(): string }).pathCode();
  const roomy = (key: string) => {
    const ch = k.chunks.get(key);
    if (ch?.stage !== 'planned') return false;
    const inLot = (c: number, r: number) => ch.lots.some((b) => c >= b.x0 - 1 && c <= b.x1 + 1 && r >= b.y0 - 1 && r <= b.y1 + 1);
    const ground = (c: number, r: number) => {
      const t = k.palette[ch.tiles[r * S + c]];
      return !!t && !t.solid && !t.indoor && (t.layer ?? 'ground') === 'ground' && ch.tiles[r * S + c] !== path && !inLot(c, r);
    };
    for (let y0 = 2; y0 + 4 <= S - 2; y0++)
      for (let x0 = 2; x0 + 4 <= S - 2; x0++) {
        let ok = true;
        for (let r = y0; r < y0 + 4 && ok; r++) for (let c = x0; c < x0 + 4 && ok; c++) ok = ground(c, r);
        if (ok) return true;
      }
    return false;
  };
  for (const [dx, dy] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) {
    const cx = here.cx + dx, cy = here.cy + dy, key = `${cx},${cy}`;
    if (roomy(key)) return { key, cx, cy, S };
  }
  throw new Error('nessun luogo con terreno libero');
};

function setPeople(k: Kernel, list: Array<{ nome: string; mestiere: string; origine: string }>): void {
  const src = JSON.stringify({ persone: list.map((p) => ({ tipo: 'npc.villager', routine: [], famiglia: [], ...p })), attesi: [] }, null, 2) + '\n';
  (k as unknown as { repo: { write(p: string, s: string): void } }).repo.write('world/people.json', src);
  (k as unknown as { files: Record<string, string> }).files = { ...k.files, 'world/people.json': src };
}

function play(k: Kernel, seconds: number): void {
  for (let t = 0; t < seconds; t += STEP) k.tick(STEP);
}

describe('candidati del giorno e parità con il kernel (T792)', () => {
  it('calendarCandidates e describeLifeCandidate coincidono con calendarDay e distribuiscono i tipi oltre il tetto', () => {
    const people = village().people;
    const programs: JobProgram[] = [
      { id: 'farmer', names: ['contadino', 'contadina'], day: { morning: [], day: [], evening: [], night: [] } },
      { id: 'fisher', names: ['pescatore', 'pescatrice'], day: { morning: [], day: [], evening: [], night: [] } },
    ];
    const w = { people, life: { day: 34, since: { 'betrothed|Ada|Bruno': 0, 'colleague|Ada|Elsa': 0 }, events: [] }, day: 35, seed: 4242, programs };
    const cands = calendarCandidates(w);
    const direct = calendarDay(w);
    expect(cands.since).toEqual(direct.since);
    expect(cands.candidates.length).toBeGreaterThanOrEqual(4);
    const picked = cands.defaultId ? cands.candidates.find((c) => c.id === cands.defaultId) : undefined;
    expect(picked ? describeLifeCandidate(picked, w) : undefined).toEqual(direct.event);

    // 25 elders plus a betrothal and a trade (`fisher` exists in Rive, so Gemma in Borgo wants it): `selectLifeCandidates` keeps the default and spreads across kinds.
    const elders = Array.from({ length: 25 }, (_, i) => person(`Vecchio${i}`, 'male', 'boscaiolo', 'Borgo', { age: 'vecchio' }));
    const crowded = [
      ...elders,
      person('Gemma', 'female', 'senza lavoro', 'Borgo'),
      person('Elsa', 'female', 'contadina', 'Borgo'),
      person('Fausto', 'male', 'contadino', 'Borgo'),
      person('Lena', 'female', 'pescatrice', 'Rive'),
    ];
    const big = calendarCandidates({ people: crowded, life: { day: 0, since: {}, events: [] }, day: 1, seed: 4242, programs });
    expect(big.candidates.length).toBeGreaterThan(20);
    const selected = selectLifeCandidates(big.candidates, big.defaultId, 10);
    expect(selected).toHaveLength(10);
    if (big.defaultId) expect(selected.some((c) => c.id === big.defaultId)).toBe(true);
    expect(new Set(selected.map((c) => c.kind)).size).toBeGreaterThanOrEqual(3);
  });

  it('senza il modulo world.calendar vale esattamente la scelta del kernel (calendario delle vite e regole delle imprese)', async () => {
    const withMod = await bootLife();
    const withoutMod = await bootLife({ files: withoutCalendar(bundledFiles) });
    const evWith = withMod.ageWorld(90);
    const evWithout = withoutMod.ageWorld(90);
    expect(evWith).toEqual(evWithout);
    expect(readLife(withMod.files[LIFE_FILE])).toEqual(readLife(withoutMod.files[LIFE_FILE]));
    expect(readPeople(withMod.files)).toEqual(readPeople(withoutMod.files));

    // Also without world.calendar, venture rules (harvest & common house) still run identically via kernel fallback.
    const kv = await bootVentureWorld(withoutCalendar(bundledFiles));
    const { key, cx, cy, S } = placeOf(kv);
    setPeople(kv, [{ nome: 'Nives', mestiere: 'contadina', origine: `${key}#t0` }]);
    let n = 0;
    for (let i = 0; i < S * S && n < 5; i++) {
      const c = cx * S + (i % S), r = cy * S + Math.floor(i / S);
      if (kv.tileAt(c, r) === 'g' && kv.setTile(c, r, 'u')) n++;
    }
    kv.time = at(YEAR_DAYS + HARVEST_DAY, 'morning');
    play(kv, 3.5);
    expect(kv.ventures().find((v) => v.type === 'harvest' && v.chunk === key)).toMatchObject({ born_from: 'regola:raccolto' });
  }, 90_000);

  it('un modulo che ascolta ma tace, o che si rompe in on_event, lascia valere la scelta del kernel', async () => {
    const baseline = (await bootLife({ files: withoutCalendar(bundledFiles) })).ageWorld(45);

    const silent = await bootLife({ files: withCalendarLogic(bundledFiles, 'local M = {}\nfunction M.on_event(name, data) end\nreturn M\n') });
    expect(silent.ageWorld(45)).toEqual(baseline);

    const broken = await bootLife({ files: withCalendarLogic(bundledFiles, 'local M = {}\nfunction M.on_event(name, data) error("politica rotta") end\nreturn M\n') });
    expect(broken.ageWorld(45)).toEqual(baseline);
    expect(broken.faults.has('module:world.calendar:on_event')).toBe(true);
  }, 60_000);
});

describe('scelte fuori dai candidati rifiutate (T792)', () => {
  it('una scelta fuori dai candidati viene rifiutata (life:day e ventures:day) e non esegue mai nulla di inventato', async () => {
    const lifeProber = `local M = {}
function M.on_event(name, data)
  if name ~= "life:day" then return end
  local log = world.store_get("log") or {}
  local ok1, why1 = world.day_choose(data.offer, "inventato")
  local ok2, why2 = world.day_choose(data.offer, nil)
  local ok3, why3 = world.day_choose(data.offer, 99)
  local ok4, why4 = world.day_choose(data.offer, { "c1" })
  local ok5, why5 = world.day_choose("offerta-finta", "none")
  log[#log + 1] = { ok1 = ok1, why1 = why1, ok2 = ok2, why2 = why2, ok3 = ok3, why3 = why3, ok4 = ok4, why4 = why4, ok5 = ok5, why5 = why5 }
  world.store_set("log", log)
  -- Leaves the offer unanswered after the rejected calls: the kernel's default must still hold.
end
return M
`;
    const baseline = (await bootLife({ files: withoutCalendar(bundledFiles) })).ageWorld(20);
    const k = await bootLife({ files: withCalendarLogic(bundledFiles, lifeProber, ['life:day']) });
    const events = k.ageWorld(20);
    expect(events).toEqual(baseline);
    const log = k.stores.get('world.calendar', 'log') as Array<Record<string, unknown>>;
    expect(log.length).toBeGreaterThan(0);
    for (const r of log) {
      expect(r).toMatchObject({ ok1: false, why1: 'choice', ok2: false, why2: 'choice', ok3: false, why3: 'choice', ok4: false, why4: 'choice', ok5: false, why5: 'offer' });
    }

    // Ventures: a list containing one valid id AND one invalid id is refused as a whole (nothing started by that bad call),
    // then explicitly choosing "none" cancels the default harvest so 0 harvests start.
    const ventureProber = `local M = {}
function M.on_event(name, data)
  if name ~= "ventures:day" then return end
  local first = data.candidates[1] and data.candidates[1].id or "v1"
  local ok1, why1 = world.day_choose(data.offer, { first, "v999" })
  local ok2, why2 = world.day_choose(data.offer, { bad = first })
  local ok3, why3 = world.day_choose(data.offer, 42)
  local ok4, why4 = world.day_choose(data.offer, {})
  local ok5, why5 = world.day_choose(data.offer, { first })
  world.store_set("vlog", { ok1 = ok1, why1 = why1, ok2 = ok2, why2 = why2, ok3 = ok3, why3 = why3, ok4 = ok4, why4 = why4, ok5 = ok5, why5 = why5 })
end
return M
`;
    const kv = await bootVentureWorld(withCalendarLogic(bundledFiles, ventureProber, ['ventures:day']));
    const { key, cx, cy, S } = placeOf(kv);
    setPeople(kv, [{ nome: 'Nives', mestiere: 'contadina', origine: `${key}#t0` }]);
    let n = 0;
    for (let i = 0; i < S * S && n < 5; i++) {
      const c = cx * S + (i % S), r = cy * S + Math.floor(i / S);
      if (kv.tileAt(c, r) === 'g' && kv.setTile(c, r, 'u')) n++;
    }
    kv.time = at(YEAR_DAYS + HARVEST_DAY, 'morning');
    play(kv, 3.5);
    const vlog = kv.stores.get('world.calendar', 'vlog') as Record<string, unknown>;
    expect(vlog).toMatchObject({ ok1: false, why1: 'choice', ok2: false, why2: 'choice', ok3: false, why3: 'choice', ok4: true, ok5: false, why5: 'offer' });
    // Explicitly chose `{}` (none): no harvest started even on harvest day.
    expect(kv.ventures().filter((v) => v.type === 'harvest')).toEqual([]);
  }, 90_000);
});

describe('world.calendar con council.ask("choose", …) (T792, ADR-0426)', () => {
  it('con scripts = 1 su una via che non conserva niente, world.calendar chiede al Concilio tra più candidati che passano e il kernel esegue la scelta', async () => {
    // Build a village and find a day where >= 2 candidates pass simultaneously under the real seed and job programs of `universe.json`.
    const v = village();
    const probe = await bootLife({ people: v });
    const seed = probe.config.seed;
    const programs = probe.jobPrograms();
    const life: { day: number; since: Record<string, number>; events: [] } = { day: 39, since: { 'betrothed|Ada|Bruno': 0, 'spouse|Carla|Dario': 0, 'colleague|Ada|Elsa': 0 }, events: [] };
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
    expect(passingIds.length).toBeGreaterThanOrEqual(2);

    // Decision layer picks the SECOND passing candidate (different from the kernel's default `passingIds[0]`).
    const wanted = passingIds[1];
    const layer = new ChoiceLayer(true, (opts) => (wanted in opts ? wanted : Object.keys(opts)[0]));
    const filesWithLife: FileMap = {
      ...bundledFiles,
      [LIFE_FILE]: JSON.stringify({ day: multiDay - 1, since: life.since, events: [] }, null, 2) + '\n',
    };
    const k = await bootLife({ files: filesWithLife, people: v, lives: 0, scripts: 1, decisions: layer, online: true });
    // Advance clock to `multiDay` and tick normally (async `council.ask("choose", …)` resolves across ticks!).
    k.time = at(multiDay, 'morning');
    for (let i = 0; i < 90; i++) {
      k.tick(STEP);
      if (i % 5 === 0) await new Promise((r) => setTimeout(r, 5));
    }
    expect(layer.calls.length).toBe(1);
    expect(layer.calls[0].task).toBe('lua.choose');
    const saved = readLife(k.files[LIFE_FILE])!;
    expect(saved.day).toBe(multiDay);
    expect(saved.events).toHaveLength(1);
    const chosenCand = calendarCandidates({ people: v.people, life: { ...life, day: multiDay - 1 }, day: multiDay, seed, programs }).candidates.find((x) => x.id === wanted)!;
    expect(saved.events[0].kind).toBe(chosenCand.kind);
    expect(saved.events[0].who.slice(0, chosenCand.who.length)).toEqual(chosenCand.who);

    // With a non-ZDR decision layer (like Google key / TypeSafe direct): falls back to the module's rule (`passingIds[0]`) with 0 calls.
    const keptLayer = new ChoiceLayer(false, () => wanted);
    const kGoogle = await bootLife({ files: filesWithLife, people: v, lives: 0, scripts: 1, decisions: keptLayer, online: true });
    kGoogle.time = at(multiDay, 'morning');
    for (let i = 0; i < 90; i++) {
      kGoogle.tick(STEP);
      if (i % 5 === 0) await new Promise((r) => setTimeout(r, 5));
    }
    expect(keptLayer.calls).toEqual([]);
    const savedDefault = readLife(kGoogle.files[LIFE_FILE])!;
    const defaultCand = calendarCandidates({ people: v.people, life: { ...life, day: multiDay - 1 }, day: multiDay, seed, programs }).candidates.find((x) => x.id === passingIds[0])!;
    expect(savedDefault.events[0].kind).toBe(defaultCand.kind);
    expect(savedDefault.events[0].who.slice(0, defaultCand.who.length)).toEqual(defaultCand.who);
  }, 90_000);
});

describe('modulo di prova coi marinai che vive con altre regole (T792)', () => {
  // Sailors' policy:
  // - Lives: never marry (`wedding`) and never move in (`move`); prioritize camaraderie (`bond`) and taking up a trade (`trade`)
  //   with higher probability (`draw < 0.85`), otherwise allow betrothals only on even days.
  // - Ventures: build a common house as soon as 1 family lacks one (`excess >= 1`, instead of 3), and harvest whenever >= 2 ripe tiles
  //   exist on any day of the year (instead of waiting for harvest day with 4 tiles).
  const SAILORS_LUA = `local M = {}

local function choose_life(data)
  local cands = data.candidates
  if type(cands) ~= "table" or #cands == 0 then
    world.day_choose(data.offer, "none")
    return
  end
  -- 1. Sailors prize crew bonds and learning a trade above all else.
  for _, pref in ipairs({ "bond", "trade" }) do
    for _, c in ipairs(cands) do
      if c.kind == pref and c.draw < 0.85 then
        world.day_choose(data.offer, c.id)
        return
      end
    end
  end
  -- 2. Never settle down with weddings or moves; other non-settling candidates follow their normal pass on even days.
  if data.day % 2 == 0 then
    for _, c in ipairs(cands) do
      if c.kind ~= "wedding" and c.kind ~= "move" and c.pass then
        world.day_choose(data.offer, c.id)
        return
      end
    end
  end
  world.day_choose(data.offer, "none")
end

local function choose_ventures(data)
  local pick = {}
  if type(data.candidates) == "table" then
    for _, c in ipairs(data.candidates) do
      if c.kind == "house" and (c.excess or 0) >= 1 then
        pick[#pick + 1] = c.id
      elseif c.kind == "harvest" and (c.cells or 0) >= 2 then
        pick[#pick + 1] = c.id
      end
    end
  end
  world.day_choose(data.offer, pick)
end

function M.on_event(name, data)
  if type(data) ~= "table" then return end
  if name == "life:day" then choose_life(data)
  elseif name == "ventures:day" then choose_ventures(data) end
end

return M
`;

  it('i marinai vivono 90 giorni senza nozze né traslochi, privilegiando legami e mestieri; il motore tiene registro e coerenza', async () => {
    const defaultEvents = (await bootLife()).ageWorld(90);
    expect(defaultEvents.some((e) => e.kind === 'wedding')).toBe(true);
    expect(defaultEvents.some((e) => e.kind === 'move')).toBe(true);

    // Installed as a custom module alongside world.calendar with lower order (`order: 20` overrides `world.calendar`'s `order: 80`).
    const files: FileMap = {
      ...bundledFiles,
      'modules/prova.marinai/manifest.json': JSON.stringify({
        id: 'prova.marinai',
        name: 'Regole dei marinai',
        kind: 'data',
        version: '0.1.0',
        logic: 'logic.lua',
        order: 20,
        events: ['life:day', 'ventures:day'],
      }),
      'modules/prova.marinai/logic.lua': SAILORS_LUA,
    };
    const k = await bootLife({ files });
    const sailorEvents = k.ageWorld(90);
    expect(sailorEvents.length).toBeGreaterThan(0);
    expect(sailorEvents.filter((e) => e.kind === 'wedding')).toEqual([]);
    expect(sailorEvents.filter((e) => e.kind === 'move')).toEqual([]);
    expect(sailorEvents.some((e) => e.kind === 'bond')).toBe(true);
    expect(sailorEvents.some((e) => e.kind === 'trade')).toBe(true);
    // The kernel engine still wrote `world/life.json`, updated `world/people.json`, chronicles and kept the society coherent.
    const saved = readLife(k.files[LIFE_FILE])!;
    expect(saved.day).toBe(k.day());
    expect(saved.events.map((e) => e.text)).toEqual(sailorEvents.map((e) => e.text));
    const after = readPeople(k.files);
    expect(repairSociety(after).fixes).toEqual([]);
    expect(after.people.some((p) => (p.chronicle?.length ?? 0) > 0)).toBe(true);
  }, 60_000);

  it('i marinai fanno nascere casa comune già con 1 famiglia in più e raccolto fuori stagione con 2 caselle mature', async () => {
    // Default world on day 2 with excess=1 and 2 ripe crop tiles: neither common house nor harvest starts.
    const kDefault = await bootVentureWorld(bundledFiles);
    const room = roomyPlace(kDefault);
    const lots = kDefault.chunks.get(room.key)!.lots.length;
    const people = Array.from({ length: lots + 1 }, (_, i) => ({ nome: `Marinaio ${i}`, mestiere: i === 0 ? 'fabbro' : 'contadino', origine: `${room.key}#m${i}` }));
    setPeople(kDefault, people);
    const placeCrops = (k: Kernel, count: number) => {
      let n = 0;
      for (let i = 0; i < room.S * room.S && n < count; i++) {
        const c = room.cx * room.S + (i % room.S), r = room.cy * room.S + Math.floor(i / room.S);
        if (k.tileAt(c, r) === 'g' && k.setTile(c, r, 'u')) n++;
      }
      expect(n).toBe(count);
    };
    placeCrops(kDefault, 2);
    kDefault.time = at(2, 'morning');
    play(kDefault, 3.5);
    expect(kDefault.ventures().filter((v) => v.born_from === 'regola:casa' || v.born_from === 'regola:raccolto')).toEqual([]);

    // Same setup with the sailors policy replacing world.calendar: both ventures are born, staffed by the kernel on valid free ground!
    const kSailors = await bootVentureWorld(withCalendarLogic(bundledFiles, SAILORS_LUA, ['life:day', 'ventures:day']));
    setPeople(kSailors, people);
    placeCrops(kSailors, 2);
    kSailors.time = at(2, 'morning');
    play(kSailors, 3.5);
    const house = kSailors.ventures().find((v) => v.born_from === 'regola:casa' && v.chunk === room.key);
    const harvest = kSailors.ventures().find((v) => v.born_from === 'regola:raccolto' && v.chunk === room.key);
    expect(house).toBeDefined();
    expect(house!.area).toBeDefined();
    expect(house!.team.length).toBeGreaterThan(0);
    expect(harvest).toBeDefined();
    expect(harvest!.task).toMatchObject({ tile: 'u', item: 'item.grano' });
  }, 90_000);
});
