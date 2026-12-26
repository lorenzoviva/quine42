// The trial of a mechanic of the Engineer's bench (T787) in a whole world, where the cases it wrote for itself do not look: every button is pressed
// by a clumsy player, the days go by, the world closes and opens again, a second wanderer comes. Nothing of the module is known beforehand (each
// model names its components as it likes): what is looked at is what every module has, its faults, the fields its panel shows, the words it says.
// The same trial for every module, with the kernel's own pieces and no call to a model.

import { MockAiModels } from '../../../src/kernel/ai/mock';
import { bundledFiles } from '../../../src/kernel/bundle';
import { MemoryChunks } from '../../../src/kernel/chunks';
import { Kernel } from '../../../src/kernel/kernel';
import { memoryStore } from '../../../src/kernel/repo';
import type { FileMap, Manifest } from '../../../src/kernel/types';

const DT = 1 / 20;
const pause = (ms: number) => new Promise((r) => setTimeout(r, ms));
/** Ticks in a row this slow, in milliseconds, and the world stands still: a call that never ends is cut by the kernel, but at every tick anew. */
const CRAWL = { tick: 500, ticks: 5 } as const;

/** Plays `seconds` of a world, and gives up when it crawls. */
function playOn(k: Kernel, seconds: number): void {
  let slow = 0;
  for (let t = 0; t < seconds; t += DT) {
    const at = performance.now();
    k.tick(DT);
    slow = performance.now() - at > CRAWL.tick ? slow + 1 : 0;
    if (slow >= CRAWL.ticks) throw new Error(`the world stands still: every tick takes ${Math.round(performance.now() - at)} ms`);
  }
}

/** What a wanderer of the trial has in the bag: what the ten requests spend, the same for every module. */
export const KIT: ReadonlyArray<[string, number]> = [
  ['item.moneta', 60],
  ['item.asse', 12],
  ['item.chiodi', 12],
  ['item.grano', 4],
];

export interface TrialModule {
  manifest: Manifest;
  logic: string;
  components?: Record<string, unknown>;
  /** The other modules of its bundle (T788), as files of the universe: its things, its tools, its pack. */
  extra?: FileMap;
}

export interface Step {
  did: string;
  said: string[];
  panel: Record<string, unknown>;
}

export interface WorldTrial {
  steps: Step[];
  /** The faults of the module alone in the world, after it opened again, and with a second wanderer: each once. */
  faults: { alone: string[]; reopened: string[]; many: string[] };
  /** The fields of its own the panel shows that the play had changed, and of those the ones that came back as if nothing had been. */
  changed: string[];
  forgotten: string[];
  /** The fields of its own the panel of the second wanderer shows as nothing at all. */
  blank: string[];
  /** A tick of the world with the module and without, in milliseconds (the median of a hundred). */
  tickMs: { with: number; without: number };
  error?: string;
}

/** The components of the kernel a panel may show: they last by themselves and are not the module's work. */
const KERNEL_FIELDS = /^(?:needs|states|hand|player|pos|inventory)\./;

const filesWith = (m: TrialModule, many = false): FileMap => {
  const cfg = JSON.parse(bundledFiles['universe.json']);
  return {
    ...bundledFiles,
    ...(many ? { 'universe.json': JSON.stringify({ ...cfg, game: { ...cfg.game, mode: 'multiplayer', master: 'me' } }, null, 2) } : {}),
    [`modules/${m.manifest.id}/manifest.json`]: JSON.stringify(m.manifest),
    [`modules/${m.manifest.id}/logic.lua`]: m.logic,
    ...(m.extra ?? {}),
  };
};

function localModels(): MockAiModels {
  const ai = new MockAiModels();
  ai.corruptRate = 0;
  return ai;
}

/** A world as a restart opens it, its places laid. */
async function open(files: FileMap, chunks: MemoryChunks): Promise<Kernel> {
  const k = await Kernel.boot({ files, store: memoryStore(), ai: localModels(), chunks });
  for (let i = 0; i < 80; i++) {
    k.tick(DT);
    await pause(20);
    if ([...k.chunks.values()].every((c) => c.stage !== 'draft')) break;
  }
  k.tick(DT);
  return k;
}

/** The faults of a module, each time one is raised: a fault may be cleared by the next call that goes well. */
function listen(k: Kernel, id: string): string[] {
  const out: string[] = [];
  const add = (key: string, message: string) => {
    if (!key.startsWith(`module:${id}:`) && !key.startsWith(`manifest:modules/${id}/`)) return;
    const line = `${key.replace(`module:${id}:`, '')}: ${message}`;
    if (!out.includes(line) && out.length < 12) out.push(line);
  };
  for (const f of k.faults.list()) add(f.key, f.message);
  const prev = k.faults.onRaise;
  k.faults.onRaise = (f, isNew) => {
    add(f.key, f.message);
    prev?.(f, isNew);
  };
  return out;
}

/** The starting components of the wanderer, as `Kernel.forgeMechanic` gives them. */
function begin(k: Kernel, m: TrialModule): void {
  for (const [name, data] of Object.entries(m.components ?? {})) if (data && typeof data === 'object' && !k.ecs.has(k.wandererEntity, name)) k.ecs.set(k.wandererEntity, name, structuredClone(data));
}

const equip = (k: Kernel): void => {
  for (const [item, n] of KIT) k.give(item, n);
};

const median = (xs: number[]): number => [...xs].sort((a, b) => a - b)[Math.floor(xs.length / 2)] ?? 0;

function tickCost(k: Kernel): number {
  const ms: number[] = [];
  for (let i = 0; i < 100; i++) {
    const t = performance.now();
    k.tick(DT);
    ms.push(performance.now() - t);
  }
  return Math.round(median(ms) * 100) / 100;
}

export async function tryInWorld(m: TrialModule): Promise<WorldTrial> {
  const out: WorldTrial = { steps: [], faults: { alone: [], reopened: [], many: [] }, changed: [], forgotten: [], blank: [], tickMs: { with: 0, without: 0 } };
  const [panel] = [m.manifest.ui ?? []].flat();
  const buttons = (panel?.elements ?? []).filter((e) => e.type === 'button').map((e) => e.id!);
  const fields = [...new Set((panel?.elements ?? []).map((e) => e.field).filter((f): f is string => !!f))];
  const own = fields.filter((f) => !KERNEL_FIELDS.test(f));
  const id = m.manifest.id;
  const read = (k: Kernel): Record<string, unknown> => Object.fromEntries(fields.map((f) => [f, structuredClone(k.uiValue(f)) ?? null]));
  try {
    // --- alone
    const chunks = new MemoryChunks();
    const k = await open(filesWith(m), chunks);
    out.faults.alone = listen(k, id);
    const said: string[] = [];
    k.bus.on('ui:message', (x: { text: string }) => said.push(x.text));
    begin(k, m);
    equip(k);
    const play = (seconds: number) => playOn(k, seconds);
    const step = (did: string, act: () => void, seconds: number) => {
      said.length = 0;
      act();
      play(seconds);
      out.steps.push({ did, said: [...new Set(said)].slice(0, 4), panel: read(k) });
    };
    const day = k.daySeconds();
    step('the world opens', () => undefined, 1);
    const start = read(k);
    for (const b of buttons) step(`button ${b}`, () => k.uiAction(panel!.id, b), 1);
    step('ten seconds go by', () => undefined, 10);
    step('walks to the right for two seconds', () => k.input.setHeld('right', true), 2);
    k.input.releaseAll();
    for (const b of buttons) step(`button ${b}, twice in a row`, () => (k.uiAction(panel!.id, b), k.uiAction(panel!.id, b)), 6);
    // A thing of the place breaks by the hand of who plays: an event of the world for who listens.
    const breaks = () => {
      const at = k.wandererCarpet();
      const near = k.ecs.query('module', 'pos').filter((e) => e !== k.wandererEntity && !k.ecs.get(e, 'wander') && Math.hypot(k.ecs.get(e, 'pos').x - at.x, k.ecs.get(e, 'pos').y - at.y) < 30);
      if (near.length) (k as unknown as { breakEntity(id: number, by?: string): void }).breakEntity(near[0], k.wanderer().id);
    };
    step('breaks a thing nearby', breaks, 2);
    for (let q = 1; q <= 4; q++) step(`a quarter of a day goes by (${q})`, () => (k.time += day / 4), 2);
    for (const b of buttons) step(`button ${b}, the day after`, () => k.uiAction(panel!.id, b), 3);
    // The world closes on something to remember: if the panel is again as at the start (a debt just paid), the play goes on until it is not.
    const asStart = () => own.every((f) => JSON.stringify(read(k)[f]) === JSON.stringify(start[f]));
    if (own.length && asStart()) step('breaks another thing', breaks, 2);
    for (const b of buttons) if (own.length && asStart()) step(`button ${b}, before leaving`, () => k.uiAction(panel!.id, b), 0.2);
    out.tickMs.with = tickCost(k);
    const before = read(k);

    // --- closed and opened again
    out.changed = own.filter((f) => JSON.stringify(start[f]) !== JSON.stringify(before[f]));
    k.saveState();
    await pause(700);
    const files = { ...k.files };
    k.sandbox.close();
    const again = await open(files, chunks);
    out.faults.reopened = listen(again, id);
    playOn(again, 2);
    const after = read(again);
    // Forgotten: what the play had changed is nothing at all, or is again what it was at the very start.
    out.forgotten = out.changed.filter((f) => after[f] === null || JSON.stringify(after[f]) === JSON.stringify(start[f]));
    out.steps.push({ did: 'the world is closed and opened again', said: [], panel: after });
    for (const b of buttons) {
      again.uiAction(panel!.id, b);
      playOn(again, 1);
    }
    out.steps.push({ did: 'every button once more', said: [], panel: read(again) });
    again.sandbox.close();

    // --- two wanderers
    const two = await open(filesWith(m, true), new MemoryChunks());
    out.faults.many = listen(two, id);
    for (const who of ['bea', 'ugo']) two.addWanderer(who, who === 'bea' ? 'Bea' : 'Ugo');
    for (const who of ['bea', 'ugo']) two.as(who, () => equip(two));
    playOn(two, 1);
    for (const b of buttons)
      for (const who of ['bea', 'ugo']) {
        two.as(who, () => two.uiAction(panel!.id, b));
        playOn(two, 1);
      }
    out.blank = own.filter((f) => two.as('ugo', () => two.uiValue(f)) === undefined);
    two.sandbox.close();
  } catch (e) {
    out.error = (e as Error).message;
  }
  return out;
}

const cut = (s: string, n: number) => (s.length > n ? `${s.slice(0, n)}…` : s);

/** What a wanderer of the trial has and where they stand: said to whoever reads one. */
export const TRIAL_SAYS = `In that trial the wanderer has ${KIT.map(([item, n]) => `${n} of \`${item}\``).join(', ')} at the start, and stands in a village on open ground, with no water nearby.`;

/** A trial in words, as the judge and an Engineer who revises read it: step by step the panel and what was said, the faults, what was forgotten. */
export function trialText(t: WorldTrial): string {
  const faults = [...t.faults.alone, ...t.faults.reopened.map((x) => `(after the reopening) ${x}`), ...t.faults.many.map((x) => `(with more wanderers) ${x}`)];
  return [
    ...t.steps.map((s) => `- ${s.did}: panel ${cut(JSON.stringify(s.panel), 260)}${s.said.length ? `; reads ${s.said.map((x) => `«${cut(x, 120)}»`).join(' ')}` : ''}`),
    `Faults of the code in the trial: ${faults.join('; ') || 'none'}`,
    ...(t.error ? [`The trial ended there: ${t.error}`] : []),
  ].join('\n');
}

let bare: number | undefined;
/** A tick of the seed's world without any mechanic, measured once a process, on the same machine. */
export async function bareTick(): Promise<number> {
  if (bare === undefined) {
    const k = await open({ ...bundledFiles }, new MemoryChunks());
    bare = tickCost(k);
    k.sandbox.close();
  }
  return bare;
}
