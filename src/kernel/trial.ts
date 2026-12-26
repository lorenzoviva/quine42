// The trial of a bundle (T788, ADR-0447): what the cases the Engineer wrote for itself do not look at. A clumsy player presses every button of
// its panels and uses every thing of it, the days go by, the world closes and opens again, a second wanderer comes. In the kernel in miniature
// of the bench (`bench.ts`: only `core.*`, the content and the bundle), with no call to a model and in slices, as a case. Nothing of the bundle
// is known beforehand (each Engineer names its components as it likes): what is looked at is what every module has, its faults, the fields
// its panels show, what it says, how long its ticks take. Born in the Engineer's bench (lab/banco/ingegnere/prove.ts, T787), where it told
// the judge what the cases hid: of the modules that had to last, 25 in 62 found their numbers again when the world opened again.

import type { Kernel, KernelOptions } from './kernel';
import { BENCH_STILL, BENCH_WORK_MS, BenchWork, benchFiles } from './bench';
import { MockAiModels } from './ai/mock';
import { MemoryChunks } from './chunks';
import { panelsOf } from './modulepanel';
import { memoryStore } from './repo';
import type { FileMap, Manifest, UiPanel } from './types';

const DT = 1 / 20;
/**
 * The most a tick of the miniature may cost with the bundle, in milliseconds (the median of the play alone): a world has sixteen for all it
 * does. A function that never ends is cut by the kernel in a few milliseconds, but at every tick anew: nothing stops, and nobody can play.
 */
export const TRIAL_TICK_MS = 8;
/** The most a trial may work, in milliseconds: three miniatures and about a minute of their world. */
export const TRIAL_WORK_MS = BENCH_WORK_MS * 2;

/** A module of the bundle on trial. */
export interface TrialModule {
  manifest: Manifest;
  logic?: string;
}

export interface TrialStep {
  did: string;
  said: string[];
  panel: Record<string, unknown>;
}

export interface Trial {
  steps: TrialStep[];
  /** The faults of its code alone in the world, after the world opened again, and with a second wanderer: each once. */
  faults: { alone: string[]; reopened: string[]; many: string[] };
  /** The fields of its own its panels show that the play had changed, and of those the ones that came back as if nothing had been. */
  changed: string[];
  forgotten: string[];
  /** The fields of its own the panel of the second wanderer shows as nothing at all. */
  blank: string[];
  /** The world stood still with it: every tick took about this many milliseconds. */
  still?: number;
  /** What a tick of the miniature cost with it, in milliseconds: the median of the play alone. */
  tickMs: number;
  /** Why the trial ended before its end. */
  error?: string;
}

export interface TrialOptions {
  wasmUri?: string;
  boot: (o: KernelOptions) => Promise<Kernel>;
  /** As for a case (`CaseRunOptions.turn`): the turn given back between two slices of work. */
  turn?: () => Promise<void>;
  workMs?: number;
}

/** The components of the kernel a panel may show: they last by themselves and are not the module's work. */
const KERNEL_COMPONENTS: ReadonlySet<string> = new Set(['needs', 'states', 'hand', 'player', 'pos', 'inventory']);
const ofKernel = (field: string): boolean => KERNEL_COMPONENTS.has(field.split('.')[0]);

class Still extends Error {
  constructor(readonly ms: number) {
    super(`il mondo sta fermo: ogni tick dura ${Math.round(ms)} ms`);
  }
}

/** The ids of items a code names between quotes: what a wanderer of the trial is given to pay and to build with. */
function namedItems(logic: string): string[] {
  const out = new Set<string>();
  for (const m of logic.replace(/--\[\[[\s\S]*?\]\]|--[^\n]*/g, '').matchAll(/(["'])(item\.[a-z0-9][a-z0-9_-]*)\1/g)) out.add(m[2]);
  return [...out];
}

/**
 * Tries a bundle in the miniature: alone, after the world closed and opened again, with two wanderers. `system` is its system, `others` its
 * things, its tools and its pack; `components` what the wanderer begins with. It never throws: what stopped it is in `error`.
 */
export async function tryBundle(files: FileMap, system: Required<TrialModule>, others: readonly TrialModule[], components: Record<string, unknown> | undefined, opts: TrialOptions): Promise<Trial> {
  const out: Trial = { steps: [], faults: { alone: [], reopened: [], many: [] }, changed: [], forgotten: [], blank: [], tickMs: 0 };
  const cost: number[] = [];
  const all = [system, ...others];
  const ids = all.map((m) => m.manifest.id);
  const panels: UiPanel[] = all.flatMap((m) => [...panelsOf(m.manifest)]);
  const tabs = [...panelsOf(system.manifest)];
  const buttons = tabs.flatMap((p) => p.elements.filter((e) => e.type === 'button' && e.id).map((e) => ({ panel: p.id, id: e.id! })));
  const fields = [...new Set(panels.flatMap((p) => p.elements.map((e) => e.field).filter((f): f is string => !!f)))];
  const own = fields.filter((f) => !ofKernel(f));
  const things = others.filter((m) => m.manifest.kind === 'entity');
  const gives = [...new Set([...all.flatMap((m) => (m.logic ? namedItems(m.logic) : [])), ...others.flatMap((m) => (m.manifest.items ?? []).map((it) => it.id)), ...others.filter((m) => m.manifest.kind === 'item').map((m) => m.manifest.id)])];
  const extra: FileMap = {};
  for (const m of others) {
    extra[`modules/${m.manifest.id}/manifest.json`] = JSON.stringify(m.manifest);
    if (m.logic !== undefined) extra[`modules/${m.manifest.id}/logic.lua`] = m.logic;
  }
  const base = benchFiles(files, system.manifest, system.logic, { title: '', story: '', duration: 0, watch: [] }, () => undefined, extra);
  const work = new BenchWork(opts.workMs ?? TRIAL_WORK_MS, opts.turn);
  // The world that opens again is the one that closed: the same store, the same places. The one of the two wanderers is another.
  const first = { store: memoryStore(), chunks: new MemoryChunks() };
  const open = async (f: FileMap, world = first): Promise<Kernel> => {
    const ai = new MockAiModels();
    ai.corruptRate = 0;
    const k = await opts.boot({ files: f, ...world, ai, wasmUri: opts.wasmUri, bench: {} });
    work.resume();
    return k;
  };
  /** The faults of the bundle's code, each time one is raised: a fault may be cleared by the next call that goes well. */
  const listen = (k: Kernel): string[] => {
    const seen: string[] = [];
    const add = (key: string, message: string) => {
      const id = ids.find((x) => key.startsWith(`module:${x}:`) || key.startsWith(`manifest:modules/${x}/`));
      if (!id) return;
      const line = `${id === system.manifest.id ? '' : `${id}.`}${key.replace(`module:${id}:`, '')}: ${message}`;
      if (!seen.includes(line) && seen.length < 12) seen.push(line);
    };
    for (const f of k.faults.list()) add(f.key, f.message);
    const prev = k.faults.onRaise;
    k.faults.onRaise = (f, isNew) => {
      add(f.key, f.message);
      prev?.(f, isNew);
    };
    return seen;
  };
  const play = async (k: Kernel, seconds: number): Promise<void> => {
    let slow = 0;
    for (let t = 0; t < seconds; t += DT) {
      const at = performance.now();
      k.tick(DT);
      const ms = performance.now() - at;
      cost.push(ms);
      slow = ms > BENCH_STILL.tick ? slow + 1 : 0;
      if (slow >= BENCH_STILL.ticks) throw new Still(ms);
      if (work.late()) throw new Error('la prova costa troppo: il suo lavoro è oltre il tetto');
      await work.breathe();
    }
  };
  /** What a wanderer of the trial begins with: the starting components, and some of every item the bundle names or brings. */
  const begin = (k: Kernel): void => {
    for (const [name, data] of Object.entries(components ?? {})) if (data && typeof data === 'object' && !k.ecs.has(k.wandererEntity, name)) k.ecs.set(k.wandererEntity, name, structuredClone(data));
    for (const id of gives) if (k.content.get(id)) k.give(id, 20);
  };
  const read = (k: Kernel): Record<string, unknown> => Object.fromEntries(fields.map((f) => [f, structuredClone(k.uiValue(f)) ?? null]));
  const press = (k: Kernel, b: { panel: string; id: string }): void => k.uiAction(b.panel, b.id);
  let k: Kernel | undefined;
  try {
    // --- alone
    k = await open(base);
    const live = k;
    Object.assign(live.wandererPos(), { x: 0.5, y: 0.5 });
    live.layScene();
    out.faults.alone = listen(live);
    const said: string[] = [];
    live.bus.on('ui:message', (x: { text: string }) => said.push(x.text));
    begin(live);
    // Its things stand beside the wanderer, where they can be used.
    const spots: Array<[number, number]> = [[1, 0], [0, 1], [-1, 0]];
    const stood = things.map((t, i) => {
      const m = live.modules.get(t.manifest.id);
      return m ? { m: t.manifest, id: live.spawnModuleEntity(m, spots[i % spots.length][0] + 0.5, spots[i % spots.length][1] + 0.5) } : undefined;
    });
    const step = async (did: string, act: () => void | Promise<void>, seconds: number): Promise<void> => {
      said.length = 0;
      await act();
      await play(live, seconds);
      out.steps.push({ did, said: [...new Set(said)].slice(0, 4), panel: read(live) });
    };
    await step('the world opens', () => undefined, 1);
    const start = read(live);
    for (const b of buttons) await step(`button ${b.id}`, () => press(live, b), 1);
    for (const t of stood) {
      if (!t || !live.ecs.alive.has(t.id)) continue;
      const acts = t.m.actions?.length ? t.m.actions.map((a) => `act:${a.id}`) : t.m.interaction?.type === 'lua' ? ['usa'] : [];
      for (const a of acts) {
        await step(`uses «${t.m.name}»${a === 'usa' ? '' : ` (${a.slice(4)})`}`, () => live.perform(t.id, a), 1);
        // What it opened is used as a tab is: every button of it once.
        const opened = panels.find((p) => p.id === live.panelOpen()?.panel && !tabs.includes(p));
        for (const e of opened?.elements.filter((x) => x.type === 'button' && x.id) ?? []) await step(`button ${e.id} of its panel`, () => void live.usePanel(opened!.id, { op: 'button', id: e.id! }), 1);
      }
    }
    await step('ten seconds go by', () => undefined, 10);
    await step('walks to the right for two seconds', () => live.input.setHeld('right', true), 2);
    live.input.releaseAll();
    for (const b of buttons) await step(`button ${b.id}, twice in a row`, () => (press(live, b), press(live, b)), 2);
    const day = live.daySeconds();
    for (let q = 1; q <= 4; q++) await step(`a quarter of a day goes by (${q})`, () => void (live.time += day / 4), 2);
    for (const b of buttons) await step(`button ${b.id}, the day after`, () => press(live, b), 1);
    const before = read(live);
    out.tickMs = Math.round(([...cost].sort((a, b) => a - b)[Math.floor(cost.length / 2)] ?? 0) * 100) / 100;
    out.changed = own.filter((f) => JSON.stringify(start[f]) !== JSON.stringify(before[f]));

    // --- closed and opened again
    live.saveState();
    const kept = { ...live.files };
    live.sandbox.close();
    k = await open(kept);
    const again = k;
    Object.assign(again.wandererPos(), { x: 0.5, y: 0.5 });
    again.layScene();
    out.faults.reopened = listen(again);
    await play(again, 2);
    const after = read(again);
    // Forgotten: what the play had changed is nothing at all, or is again what it was at the very start.
    out.forgotten = out.changed.filter((f) => after[f] === null || JSON.stringify(after[f]) === JSON.stringify(start[f]));
    out.steps.push({ did: 'the world is closed and opened again', said: [], panel: after });
    for (const b of buttons) {
      press(again, b);
      await play(again, 1);
    }
    out.steps.push({ did: 'every button once more', said: [], panel: read(again) });
    again.sandbox.close();

    // --- two wanderers
    let many: FileMap = base;
    try {
      const cfg = JSON.parse(base['universe.json'] ?? '{}');
      many = { ...base, 'universe.json': JSON.stringify({ ...cfg, game: { ...cfg.game, mode: 'multiplayer', master: 'bea' } }) };
    } catch {
      /* a universe whose configuration does not read is tried alone */
    }
    k = await open(many, { store: memoryStore(), chunks: new MemoryChunks() });
    const two = k;
    two.layScene();
    out.faults.many = listen(two);
    for (const who of ['bea', 'ugo']) two.addWanderer(who, who === 'bea' ? 'Bea' : 'Ugo');
    for (const who of ['bea', 'ugo'])
      two.as(who, () => {
        Object.assign(two.wandererPos(), { x: 0.5, y: 0.5 });
        begin(two);
      });
    await play(two, 1);
    for (const b of buttons)
      for (const who of ['bea', 'ugo']) {
        two.as(who, () => press(two, b));
        await play(two, 1);
      }
    out.blank = own.filter((f) => two.as('ugo', () => two.uiValue(f)) === undefined);
  } catch (e) {
    if (e instanceof Still) out.still = e.ms;
    out.error = (e as Error)?.message ?? String(e);
  } finally {
    try {
      k?.sandbox.close();
    } catch {
      /* closed already */
    }
  }
  return out;
}

const cut = (s: string, n: number) => (s.length > n ? `${s.slice(0, n)}…` : s);

/** Why a bundle that came through its trial like this does not enter, whatever its cases say: it holds the world still, or it could not be tried. */
export function trialRefusal(t: Trial): string | undefined {
  if (t.still !== undefined) return `nella prova il mondo sta fermo: ogni tick dura ${Math.round(t.still)} ms (una funzione che non finisce, tagliata a ogni tick)`;
  if (t.tickMs > TRIAL_TICK_MS) return `nella prova ogni tick del mondo costa ${String(t.tickMs).replace('.', ',')} ms (al più ${TRIAL_TICK_MS}: un mondo ne ha sedici per tutto ciò che fa): una funzione chiamata a ogni tick lavora troppo, o non finisce e viene tagliata ogni volta`;
  return undefined;
}

/** The faults of the code a trial saw, each said with when: what goes back to the Engineer as a reason. */
export function trialFaults(t: Trial): string[] {
  return [...t.faults.alone, ...t.faults.reopened.map((x) => `(dopo la riapertura del mondo) ${x}`), ...t.faults.many.map((x) => `(con due viandanti) ${x}`)];
}

/** A trial in words, as the Engineer reads it: step by step the panel and what was said, the faults, what was forgotten. */
export function trialText(t: Trial): string {
  const faults = [...t.faults.alone, ...t.faults.reopened.map((x) => `(after the reopening) ${x}`), ...t.faults.many.map((x) => `(with two wanderers) ${x}`)];
  return [
    ...t.steps.map((s) => `- ${s.did}: panel ${cut(JSON.stringify(s.panel), 220)}${s.said.length ? `; reads ${s.said.map((x) => `«${cut(x, 100)}»`).join(' ')}` : ''}`),
    `Faults of the code in the trial: ${faults.join('; ') || 'none'}`,
    ...(t.forgotten.length ? [`After the world closed and opened again these fields were as at the very start, or nothing: ${t.forgotten.join(', ')}. What must last goes in world.store_set, and is given back to every wanderer who has none.`] : []),
    ...(t.blank.length ? [`To the second wanderer these fields show nothing: ${t.blank.join(', ')}.`] : []),
    ...(t.tickMs > TRIAL_TICK_MS ? [`A tick of the world cost ${t.tickMs} ms with it (at most ${TRIAL_TICK_MS}): what runs at every tick works too much, or never ends and is cut each time.`] : []),
    ...(t.error ? [`The trial ended there: ${t.error}`] : []),
  ].join('\n');
}
