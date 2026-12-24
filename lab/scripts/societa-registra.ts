// T790 (ADR-0415, studio § 6.4 passo 1): registra e confronta sulle sei copie (`astra`, `aurora`, `neapolis`, `orichalcum`, `sidera`, `thalassa`)
// ciò che la gente del mondo fa prima e dopo aver portato le tabelle in `world.society`:
//   1. 90 giorni di calendario (`Kernel.ageWorld(90)`: eventi, segni `since`, stato finale di `people.json`);
//   2. gli abiti di ogni individuo del registro e della riserva (`outfitOf`);
//   3. le scelte del seme ai bivi (`seedFork`, `forkFor`, `optionMeaning`, `forkTasks`);
//   4. le imprese nate dalle regole del kernel (ricostruzione, casa comune, raccolto) e la contabilità fuori vista;
//   5. una prova su una giornata diversa da 600 s (900 s), per misurare e contare ciò che la giornata vera cambia nei tre punti corretti.
//
// Le copie si leggono in sola lettura (mai modificate); le mappe si leggono da `maps/` senza scriverle.
//
//   npx vite-node lab/scripts/societa-registra.ts -- [--universi lab/out/societa/universi] --salva lab/out/societa/prima.json
//   npx vite-node lab/scripts/societa-registra.ts -- [--universi lab/out/societa/universi] --confronta lab/out/societa/prima.json

import fs from 'node:fs';
import path from 'node:path';
import { engineVersion } from '../../server/formsEngine';
import { MockAiModels } from '../../src/kernel/ai/mock';
import { bundledFiles } from '../../src/kernel/bundle';
import type { ChunkRecord, ChunkStore } from '../../src/kernel/chunks';
import { COEFFICIENT_KEYS } from '../../src/kernel/coefficients';
import { sharedForms } from '../../src/kernel/forms';
import { Kernel } from '../../src/kernel/kernel';
import { diskForms } from '../../src/session/formsDisk';
import { forkTasks, optionMeaning } from '../../src/kernel/npc/forks';
import {
  FORK_OPTIONS,
  HARVEST_DAY,
  LIFE_FILE,
  YEAR_DAYS,
  defaultRoutine,
  forkFor,
  inferActivity,
  lifeStage,
  matchJob,
  missingWords,
  readLife,
  readPeople,
  sheetFingerprint,
  traitWords,
  traitsOf,
  type DayPhase,
  type Garment,
  type Individual,
  type JobTask,
  type Venture,
} from '../../src/kernel/npc/model';
import { memoryStore, Repo } from '../../src/kernel/repo';
import type { FileMap, ItemDef } from '../../src/kernel/types';
import { prepareUniverse } from '../../src/kernel/universes';

const UNIVERSES = ['astra', 'aurora', 'neapolis', 'orichalcum', 'sidera', 'thalassa'] as const;

const FORK_SCENARIOS: ReadonlyArray<{ kind: string; day: number; phase: DayPhase; step: number }> = [
  { kind: 'missing:item.grano', day: 0, phase: 'morning', step: 1 },
  { kind: 'missing:item.ciocco', day: 5, phase: 'day', step: 2 },
  { kind: 'blocked', day: 12, phase: 'evening', step: 1 },
  { kind: 'full', day: 5, phase: 'day', step: 1 },
];

const SAMPLE_FAILED: JobTask = { does: 'produce', item: 'item.pane', with: 'item.grano' };

function readUniverseFiles(dir: string): FileMap {
  const out: FileMap = {};
  const walk = (d: string, base: string) => {
    for (const e of fs.readdirSync(d, { withFileTypes: true })) {
      if (e.name.startsWith('.')) continue;
      const rel = base ? `${base}/${e.name}` : e.name;
      if (e.isDirectory()) {
        if (rel !== 'maps') walk(path.join(d, e.name), rel);
      } else out[rel] = fs.readFileSync(path.join(d, e.name), 'utf8').replace(/\r\n/g, '\n');
    }
  };
  walk(dir, '');
  return out;
}

function readOnlyChunks(dir: string): ChunkStore {
  return {
    async load(key) {
      const t = await fs.promises.readFile(path.join(dir, 'maps', `${key.replace(/[:,]/g, '_')}.json`), 'utf8').catch(() => undefined);
      return t ? (JSON.parse(t) as ChunkRecord) : undefined;
    },
    async save() {},
    async clear() {},
  };
}

function prepareOffline(dir: string, overrideDay?: number): { files: FileMap; chunks: ChunkStore } {
  const raw = readUniverseFiles(dir);
  const up = prepareUniverse(raw, bundledFiles).files;
  const cfg = JSON.parse(up['universe.json']);
  const knobs = Object.fromEntries(COEFFICIENT_KEYS.map((k) => [k, 0]));
  const nature = overrideDay !== undefined ? { ...(cfg.nature ?? {}), day: overrideDay } : cfg.nature;
  up['universe.json'] = JSON.stringify({ ...cfg, ...(nature ? { nature } : {}), ai: { ...cfg.ai, coefficients: knobs, coefficienti: undefined, actor: { ...(cfg.ai?.actor ?? {}), on: false } } }, null, 2);
  return { files: up, chunks: readOnlyChunks(dir) };
}

async function bootPrepared(dir: string, overrideDay?: number): Promise<{ k: Kernel; chunks: ChunkStore }> {
  const { files, chunks } = prepareOffline(dir, overrideDay);
  const k = await Kernel.boot({ files, store: memoryStore(), ai: new MockAiModels(), chunks });
  return { k, chunks };
}

async function loadSavedNear(k: Kernel, chunks: ChunkStore): Promise<void> {
  // Load saved plans directly around (0, 0) without running `develop()` (which would rebuild precincts/delves on setting universes).
  const priv = k as unknown as {
    genDraft(cx: number, cy: number, plan?: unknown): string;
    recordKey(ch: { cx: number; cy: number; key: string }): string;
    draftOfBefore(cx: number, plan: unknown): boolean;
    applyPlan(ch: unknown, plan: unknown): void;
  };
  for (const [cx, cy] of [
    [0, 0],
    [1, 0],
    [0, 1],
    [-1, 0],
    [0, -1],
  ]) {
    const key = `${cx},${cy}`;
    const rec = await chunks.load(priv.recordKey({ cx, cy, key }));
    if (!rec || (rec.plan.layout && !k.content.layouts[rec.plan.layout])) continue;
    const draft = priv.draftOfBefore(cx, rec.plan) ? priv.genDraft(cx, cy, rec.plan) : priv.genDraft(cx, cy);
    const ch = { cx, cy, key, draft, tiles: draft, version: 0, stage: 'draft' as const, lots: [], chi: k.wanderer().id };
    k.chunks.set(key, ch as never);
    priv.applyPlan(ch, rec.plan);
  }
}

/** Advances time and ticks the society subsystem plus day-policy events (without streaming new chunks). */
function tickNpcOnly(k: Kernel, steps: number, dt = 1 / 20): void {
  const priv = k as unknown as { tickCount: number; hearEvents(): void; sandbox: { tickBegin(): void; tickEnd(): number } };
  for (let i = 0; i < steps; i++) {
    k.time += dt;
    priv.tickCount++;
    priv.sandbox.tickBegin();
    priv.hearEvents();
    priv.sandbox.tickEnd();
    k.npc.tick();
  }
}

function summarizeVenture(v: Venture, k: Kernel) {
  return {
    id: v.id,
    title: v.title,
    type: v.type,
    state: v.state,
    chunk: v.chunk,
    spot: { x: Math.round(v.spot.x * 1000) / 1000, y: Math.round(v.spot.y * 1000) / 1000 },
    ...(v.lot !== undefined ? { lot: v.lot } : {}),
    ...(v.origin ? { origin: v.origin } : {}),
    ...(v.area ? { area: v.area } : {}),
    ...(v.class ? { class: v.class } : {}),
    ...(v.size ? { size: v.size } : {}),
    phases: v.phases,
    roles: v.roles,
    team: v.team,
    brought: v.brought,
    worked: Math.round(v.worked * 1000) / 1000,
    start: v.start,
    ...(v.expires !== undefined ? { expires: v.expires } : {}),
    ...(v.task ? { task: v.task } : {}),
    born_from: v.born_from,
    missing: missingWords(v, (it) => k.itemInfo(it).name),
  };
}

function summarizePerson(p: Individual) {
  return {
    name: p.name,
    species: p.species ?? 'person',
    gender: p.gender ?? null,
    job: p.job,
    age: p.age ?? null,
    stage: lifeStage(p),
    place: p.place ?? null,
    origin: p.origin ?? null,
    died: p.died ?? null,
    livesWith: p.livesWith ?? null,
    declared: p.declared ?? null,
    family: p.family,
    routine: p.routine,
    chronicle: p.chronicle ?? [],
    sheetFingerprint: sheetFingerprint(p),
    traitWords: traitWords(p.traits),
    defaultRoutineDay: defaultRoutine(p.job).find((r) => r.when === 'day') ?? null,
    inferredActivity: inferActivity(p.job, 'work'),
  };
}

const TRACE = process.argv.includes('--trace');
const step = (msg: string) => {
  if (TRACE) console.error(`[${(performance.now() / 1000).toFixed(2)}s] ${msg}`);
};

async function recordUniverse(dir: string) {
  const name = path.basename(dir);
  step(`${name}: boot 1`);
  // 1. Calendar (90 days), outfits, forks on the initial state.
  const { k } = await bootPrepared(dir);
  step(`${name}: boot 1 done`);
  const initialPeople = readPeople(k.files);
  const programs = k.npc.jobPrograms();
  const seed = k.config.seed;

  // Outfits for every non-animal individual in people and reserve.
  const garments: Garment[] = [];
  for (const d of k.content.items.values()) {
    const zone = k.wornZone(d.id);
    if (zone) garments.push({ id: d.id, name: d.name, description: d.description, tags: d.tags, zone });
  }
  const outfitFor = (p: Individual, scope: 'people' | 'reserve') => {
    const named = (p.wears ?? []).map((n) => k.content.byName(n)).filter((d): d is ItemDef => !!d);
    return { scope, name: p.name, job: p.job, wears: p.wears ?? [], outfit: k.npc.chooseOutfit(named.map((d) => d.id), p.job, p.name) };
  };
  const outfits = [
    ...[...initialPeople.people].filter((p) => (k.speciesOf(p.kind) ?? p.species ?? 'person') !== 'animal').sort((a, b) => a.name.localeCompare(b.name)).map((p) => outfitFor(p, 'people')),
    ...(initialPeople.reserve ?? [])
      .flatMap((n) => n.members)
      .filter((p) => (k.speciesOf(p.kind) ?? p.species ?? 'person') !== 'animal')
      .sort((a, b) => a.name.localeCompare(b.name))
      .map((p) => outfitFor(p, 'reserve')),
  ];

  // Forks for every living person in people.
  const forks = [...initialPeople.people]
    .filter((p) => p.died === undefined && (k.speciesOf(p.kind) ?? p.species ?? 'person') !== 'animal')
    .sort((a, b) => a.name.localeCompare(b.name))
    .map((p) => {
      const prog = matchJob(p.job, programs);
      const traits = traitsOf(p, seed);
      const choices = FORK_SCENARIOS.map((s) => {
        const f = forkFor(prog ?? {}, s.kind);
        const options = f?.options ?? [];
        const item = s.kind.startsWith('missing:') ? s.kind.slice('missing:'.length) : undefined;
        const choice = options.length ? k.npc.chooseSeedFork(options, traits, { name: p.name, job: p.job, day: s.day, phase: s.phase, step: s.step, kind: s.kind, item }) : null;
        return { kind: s.kind, day: s.day, phase: s.phase, step: s.step, options, choice };
      });
      return { name: p.name, job: p.job, program: prog?.id ?? null, traits, choices };
    });

  const forkOptions = FORK_OPTIONS.map((o) => ({
    option: o,
    meaning: optionMeaning(o, 'grano'),
    tasks: forkTasks(o, SAMPLE_FAILED, 'item.grano', 'Ehi!'),
  }));

  step(`${name}: ageWorld(90)`);
  // Calendar: 90 days.
  const agedEvents = k.ageWorld(90);
  step(`${name}: ageWorld done (${agedEvents.length})`);
  const life = readLife(k.files[LIFE_FILE]);
  const sinceSorted = Object.fromEntries(Object.entries(life?.since ?? {}).sort(([a], [b]) => a.localeCompare(b)));
  const peopleAfter = readPeople(k.files).people.map(summarizePerson);

  // 2. Ventures born from rules (rebuilding, common house, harvest) and out-of-sight accounting on a single loaded kernel.
  step(`${name}: boot 2`);
  const { k: kv, chunks: kvChunks } = await bootPrepared(dir);
  step(`${name}: loadSavedNear`);
  await loadSavedNear(kv, kvChunks);
  step(`${name}: loadSavedNear done (${kv.chunks.size} chunks)`);
  const loadedKeys = [...kv.chunks.values()].filter((c) => c.stage === 'planned').map((c) => c.key).sort();
  const S = kv.config.chunkSize;

  // Rule B (natural): tick once at day YEAR_DAYS + HARVEST_DAY before seeding anything synthetic.
  kv.time = (YEAR_DAYS + HARVEST_DAY - 0.12) * kv.daySeconds() + 1;
  step(`${name}: tick 1`);
  tickNpcOnly(kv, 65, 1 / 20);
  step(`${name}: tick 1 done`);
  const naturalRuleVentures = kv.ventures().filter((v) => v.born_from.startsWith('regola:')).map((v) => summarizeVenture(v, kv));

  // Rule A (rebuilding): first structure on a loaded chunk.
  const structId = kv.ecs
    .query('structure', 'origin')
    .filter((e) => /^-?\d+,-?\d+#s\d+$/.test(kv.ecs.get(e, 'origin').key))
    .sort((a, b) => kv.ecs.get(a, 'origin').key.localeCompare(kv.ecs.get(b, 'origin').key))[0];
  let rebuilding: ReturnType<typeof summarizeVenture> | null = null;
  if (structId !== undefined) {
    const origin = kv.ecs.get(structId, 'origin').key as string;
    const st = kv.ecs.get(structId, 'structure') as { concept?: string; class?: string; size?: string };
    const form = kv.ecs.get(structId, 'form');
    const pos = kv.ecs.get(structId, 'pos') as { x: number; y: number };
    kv.npc.buildingFell(origin, st, form, pos);
    const found = kv.ventures().find((v) => v.born_from === 'regola:ricostruzione' && v.origin === origin);
    if (found) rebuilding = summarizeVenture(found, kv);
  }

  // Rule B2 (common house) & C (harvest): find a loaded chunk with free ground for a common house, and seed 5 ripe crop tiles in the first planned chunk.
  const worksites = (kv.npc as unknown as { worksites: { freeArea(ch: unknown, side: number): { x0: number; y0: number; x1: number; y1: number } | undefined } }).worksites;
  const roomyChunk = loadedKeys.map((key) => kv.chunks.get(key)!).find((ch) => ch.stage === 'planned' && !!worksites.freeArea(ch, 4));
  const harvestChunk = loadedKeys.map((key) => kv.chunks.get(key)!).find((ch) => ch.stage === 'planned' && !kv.ventures().some((v) => v.chunk === ch.key && v.type === 'harvest'));
  let seededHarvest: ReturnType<typeof summarizeVenture> | null = null;
  let seededHouse: ReturnType<typeof summarizeVenture> | null = null;
  if (harvestChunk) {
    const tasks = kv.npc.jobPrograms().flatMap((p) => [...p.day.morning, ...p.day.day, ...p.day.evening]);
    const sown = new Set(tasks.flatMap((t) => (t.does === 'transform' && t.to ? [t.to] : [])));
    const gather = tasks.find((t) => t.does === 'gather' && t.tile && Object.entries(kv.palette).some(([c, d]) => d.ripens?.in === t.tile && sown.has(c)));
    if (gather?.tile) {
      let placed = 0;
      for (let i = 0; i < S * S && placed < 5; i++) {
        const c = harvestChunk.cx * S + (i % S);
        const r = harvestChunk.cy * S + Math.floor(i / S);
        const cur = kv.tileAt(c, r);
        if (cur && !kv.palette[cur]?.solid && !kv.palette[cur]?.indoor && (kv.palette[cur]?.layer ?? 'ground') === 'ground') {
          if (kv.setTile(c, r, gather.tile)) placed++;
        }
      }
    }
  }
  const curPeople = readPeople(kv.files);
  const synPeople: Individual[] = [
    { name: 'FuoriFabbro', kind: 'npc.villager', species: 'person', gender: 'male', job: 'fabbro', family: [], routine: [], origin: '99,99#af0' },
    { name: 'FuoriContadina', kind: 'npc.villager', species: 'person', gender: 'female', job: 'contadina', family: [], routine: [], origin: '98,98#af1' },
  ];
  if (roomyChunk) {
    const extraNeeded = roomyChunk.lots.length + 3;
    for (let i = 0; i < extraNeeded; i++) {
      synPeople.push({
        name: `ProvaCasa_${i}`,
        kind: 'npc.villager',
        species: 'person',
        gender: 'male',
        job: i === 0 ? 'fabbro' : 'contadino',
        family: [],
        routine: [],
        origin: `${roomyChunk.key}#syn${i}`,
      });
    }
  }
  const nextPeople = JSON.stringify({ ...curPeople, people: [...curPeople.people, ...synPeople] }, null, 2) + '\n';
  (kv as unknown as { repo: { write(p: string, s: string): void } }).repo.write('world/people.json', nextPeople);
  (kv as unknown as { files: FileMap }).files = { ...kv.files, 'world/people.json': nextPeople };
  // Next harvest year (day 2 * YEAR_DAYS + HARVEST_DAY), evening: triggers common house, harvest, and out-of-sight accounting on 99,99 & 98,98.
  kv.stores.set('sys.work', 'deposit:99:99', { 'item.ciocco': 20, 'item.chiodi': 10 });
  kv.npc.buildingFell('99,99#s0', { concept: 'una casa', class: 'structure', size: 'medium' }, undefined, { x: 99 * S + 9, y: 99 * S + 9 });
  kv.time = (2 * YEAR_DAYS + HARVEST_DAY + 0.42 - 0.12) * kv.daySeconds() + 1;
  step(`${name}: tick 2`);
  tickNpcOnly(kv, 65, 1 / 20);
  step(`${name}: tick 2 done`);
  if (harvestChunk) {
    const h = kv.ventures().find((v) => v.born_from === 'regola:raccolto' && v.chunk === harvestChunk.key);
    if (h) seededHarvest = summarizeVenture(h, kv);
  }
  if (roomyChunk) {
    const c = kv.ventures().find((v) => v.born_from === 'regola:casa' && v.chunk === roomyChunk.key);
    if (c) seededHouse = summarizeVenture(c, kv);
  }
  const awayVenture = kv.ventures().find((v) => v.chunk === '99,99');
  const away = {
    venture: awayVenture ? summarizeVenture(awayVenture, kv) : null,
    deposit99: kv.placeDeposit('99,99'),
    deposit98: kv.placeDeposit('98,98'),
  };

  return {
    meta: {
      name,
      seed,
      daySeconds: k.daySeconds(),
      peopleCount: initialPeople.people.length,
      reserveCount: initialPeople.reserve?.length ?? 0,
      garmentCount: garments.length,
      jobPrograms: programs.map((p) => ({ id: p.id, names: [...p.names].sort() })).sort((a, b) => a.id.localeCompare(b.id)),
      loadedChunks: loadedKeys,
    },
    calendar: {
      agedCount: agedEvents.length,
      lifeDay: life?.day ?? -1,
      events: (life?.events ?? []).map(({ tale: _t, ...e }) => e),
      since: sinceSorted,
      peopleAfter,
    },
    outfits,
    forks,
    forkOptions,
    ventures: {
      rebuilding,
      naturalRuleVentures,
      seededHarvest,
      seededHouse,
      away,
    },
  };
}

/**
 * Probes the three places where the day was hardcoded to 600 s (`forks.ts`, `away.ts`, `ventures.ts`) on a copy whose day is 900 s:
 * before the fix they still divide/multiply by 600 s; after the fix they follow `daySeconds() = 900`.
 */
async function recordRealDayProbe(dir: string) {
  const { files, chunks } = prepareOffline(dir, 900);
  const cfg = JSON.parse(files['universe.json']);
  cfg.ai.coefficients.lives = 1;
  files['universe.json'] = JSON.stringify(cfg, null, 2);
  const ai = Object.assign(new MockAiModels(), {
    name: 'probe',
    world: undefined,
    async text() {
      return JSON.stringify({ choice: 'wait', say: '' });
    },
  });
  const k = await Kernel.boot({ files, store: memoryStore(), ai, chunks });
  const S = k.config.chunkSize;
  const prog = k.npc.jobPrograms()[0];
  const workerJob = prog?.names[0] ?? 'contadino';
  const cur = readPeople(k.files);
  const people = [
    ...cur.people,
    { name: 'GiornoLavoratore', kind: 'npc.villager', species: 'person' as const, gender: 'male' as const, job: workerJob, family: [], routine: [], origin: '99,99#gd0' },
  ];
  const src = JSON.stringify({ ...cur, people }, null, 2) + '\n';
  (k as unknown as { repo: { write(p: string, s: string): void } }).repo.write('world/people.json', src);
  (k as unknown as { files: FileMap }).files = { ...k.files, 'world/people.json': src };
  k.stores.set('sys.work', 'deposit:99:99', { 'item.ciocco': 20, 'item.chiodi': 10 });
  k.npc.buildingFell('99,99#s0', { concept: 'una casa', class: 'structure', size: 'large' }, undefined, { x: 99 * S + 9, y: 99 * S + 9 });
  k.time = (1 + 0.42 - 0.12) * k.daySeconds() + 1;
  tickNpcOnly(k, 65, 1 / 20);
  const v = k.ventures().find((x) => x.chunk === '99,99')!;
  // Read worksite panel's missing text on an unworked venture next to the wanderer (isolates `missingWords` hour division from `awayWorked`).
  const pc = k.wandererCarpet();
  const vNear: Venture = { ...v, id: 'i-panel-probe', spot: { x: pc.x + 1, y: pc.y + 1 }, brought: { 'item.ciocco': 4 }, worked: 0 };
  (k.npc as unknown as { worksites: { ventureList: Venture[] } }).worksites.ventureList.push(vNear);
  tickNpcOnly(k, 65, 1 / 20);
  k.openPanel('worksite');
  const panelMissing = k.panelFields()['worksite.missing'] ?? '';

  // Probe 3: fork cooldown at lives=1 (600/4 = 150s vs 900/4 = 225s). Two forks 180s apart near the wanderer.
  let forkSecondBy: 'model' | 'seed' | 'none' = 'none';
  if (prog) {
    const npcId = k.ecs.spawn({
      pos: { x: pc.x + 1, y: pc.y },
      identity: { name: 'ProvaBivio', persona: '', look: '', carrying: [], wearing: [], job: workerJob },
      job: { id: prog.id, day: 0, phase: 'morning', tasks: [{ does: 'wait', duration: 10 }], forked: 0, forks: [{ when: 'blocked', options: ['wait', 'continue'] }] },
      work: { phase: 'morning', day: 0, step: 1, fork: { reason: 'blocked', step: 1, at: 1 } },
    });
    const forksObj = (k.npc as unknown as { forks: { tick(): void; counts: { seed: number; model: number; decision: number } } }).forks;
    k.time = 100;
    forksObj.tick();
    tickNpcOnly(k, 2, 0);
    await new Promise((r) => setTimeout(r, 20));
    const afterFirst = { ...forksObj.counts };
    k.ecs.set(npcId, 'work', { phase: 'morning', day: 0, step: 1, fork: { reason: 'blocked', step: 1, at: 2 } });
    k.time = 280; // 180s later: >= 150s (old 600s day), < 225s (true 900s day)
    forksObj.tick();
    tickNpcOnly(k, 2, 0);
    await new Promise((r) => setTimeout(r, 20));
    const afterSecond = { ...forksObj.counts };
    forkSecondBy = afterSecond.model > afterFirst.model ? 'model' : afterSecond.seed > afterFirst.seed ? 'seed' : 'none';
  }
  return {
    daySeconds: k.daySeconds(),
    awayWorked: Math.round(v.worked * 1000) / 1000,
    panelMissing,
    forkSecondBy,
  };
}

function diffValues(a: unknown, b: unknown, at: string, out: string[], limit = 80): void {
  if (out.length >= limit) return;
  if (a === b || (Number.isNaN(a) && Number.isNaN(b))) return;
  if (typeof a !== typeof b || a === null || b === null || typeof a !== 'object') {
    out.push(`${at}: prima=${JSON.stringify(a)} dopo=${JSON.stringify(b)}`);
    return;
  }
  if (Array.isArray(a) !== Array.isArray(b)) {
    out.push(`${at}: forma diversa`);
    return;
  }
  if (Array.isArray(a) && Array.isArray(b)) {
    if (a.length !== b.length) out.push(`${at}.length: prima=${a.length} dopo=${b.length}`);
    for (let i = 0; i < Math.min(a.length, b.length) && out.length < limit; i++) diffValues(a[i], b[i], `${at}[${i}]`, out, limit);
    return;
  }
  const oa = a as Record<string, unknown>;
  const ob = b as Record<string, unknown>;
  const keys = [...new Set([...Object.keys(oa), ...Object.keys(ob)])].sort();
  for (const key of keys) {
    if (out.length >= limit) break;
    diffValues(oa[key], ob[key], at ? `${at}.${key}` : key, out, limit);
  }
}

async function main(): Promise<void> {
  // Never rewrite full commit histories in memory during 90-day runs; reuse the disk cache for 3D forms as the test suite does.
  (Repo.prototype as unknown as { persist: () => void }).persist = () => undefined;
  sharedForms.backing = diskForms(path.join(process.cwd(), 'node_modules/.cache/quine-forms', engineVersion()));

  const argv = process.argv.slice(2).filter((a) => a !== '--');
  const opt = (n: string) => (argv.includes(`--${n}`) ? argv[argv.indexOf(`--${n}`) + 1] : undefined);
  const root = path.resolve(opt('universi') ?? 'lab/out/societa/universi');
  const saveTo = opt('salva');
  const compareTo = opt('confronta');
  const only = opt('solo');
  const list = only ? [only] : [...UNIVERSES];

  const recorded: Record<string, unknown> = {};
  for (const u of list) {
    const dir = path.join(root, u);
    if (!fs.existsSync(path.join(dir, 'universe.json'))) throw new Error(`copia mancante: ${dir}`);
    const r = await recordUniverse(dir);
    recorded[u] = r;
    console.log(
      `${u}: ${r.meta.peopleCount} persone, ${r.calendar.events.length} eventi in 90g, ${r.outfits.length} abiti, ${r.forks.length} individui ai bivi, ricostruzione=${r.ventures.rebuilding ? 'sì' : 'no'}, casa=${r.ventures.seededHouse ? 'sì' : 'no'}, raccolto=${r.ventures.seededHarvest ? 'sì' : 'no'}, fuoriVista=${r.ventures.away.venture?.worked ?? 0}`,
    );
  }
  const realDayProbe = await recordRealDayProbe(path.join(root, 'aurora'));
  console.log(`prova giornata 900s (aurora): awayWorked=${realDayProbe.awayWorked}, panelMissing="${realDayProbe.panelMissing}", forkSecondBy=${realDayProbe.forkSecondBy}`);

  const snapshot = { universes: recorded, realDayProbe };

  if (saveTo) {
    const abs = path.resolve(saveTo);
    fs.mkdirSync(path.dirname(abs), { recursive: true });
    fs.writeFileSync(abs, JSON.stringify(snapshot, null, 2) + '\n');
    console.log(`registrazione salvata in ${abs}`);
  }

  if (compareTo) {
    const before = JSON.parse(fs.readFileSync(path.resolve(compareTo), 'utf8')) as typeof snapshot;
    const unexpected: string[] = [];
    diffValues(before.universes, snapshot.universes, 'universes', unexpected, 120);
    const dayDiffs: string[] = [];
    diffValues(before.realDayProbe, snapshot.realDayProbe, 'realDayProbe', dayDiffs, 40);
    console.log(`\nConfronto con ${compareTo}:`);
    console.log(`- Differenze sulle sei copie: ${unexpected.length}`);
    for (const d of unexpected) console.log(`  ! ${d}`);
    console.log(`- Differenze sulla prova giornata vera (900s): ${dayDiffs.length}`);
    for (const d of dayDiffs) console.log(`  ~ ${d}`);
    if (unexpected.length) process.exit(1);
  }
  process.exit(0);
}

main().catch((e) => {
  console.error((e as Error).stack ?? (e as Error).message);
  process.exit(1);
});
