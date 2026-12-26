// The bench of the Sala sistemi (T27): a case of a system runs in a kernel in miniature — only `core.*`,
// the content and that system, on a scene of 5 × 5 tiles — so what the visitor sees is what the code does.
// The Engineer writes the cases of the systems he forges; the kernel runs them before accepting them.

import type { Kernel, KernelOptions } from './kernel';
import type { BenchCase, BenchItem, BenchStep, BenchWay, FileMap, ItemDef, Manifest, UiElement, UiPanel } from './types';
import { ITEM_CATEGORIES } from './types';
import { internalComponents, internalFieldPath, internalFields, internalName } from './internalNames';
import { memoryStore } from './repo';
import { MockAiModels } from './ai/mock';
import { PANEL_KEYS, type InputAction } from './contract';
import { lineWritten, panelsOf, type PanelUse } from './modulepanel';

/** Side of the scene of a case, in tiles (the wanderer in the middle). */
export const BENCH = 5;
/** Ticks per second of the bench: coarser than the game, the systems get the same dt. */
const HZ = 20;
const MAX_SECONDS = 30;
const MAX_CASES = 3;
/**
 * How long the work of a case may hold the turn before it gives it back (T788, rule 8g): in the process of a world the ticks of the world go on
 * between two slices, so a silence is one tick of the miniature, never a case. And the most a case may work in all: a module that takes a second
 * a tick would hold a bench for ten minutes.
 */
export const BENCH_SLICE_MS = 8;
export const BENCH_WORK_MS = 12_000;
/** Ticks of the miniature in a row this slow, in milliseconds, and what is on the bench holds the world still: it is stopped there. */
export const BENCH_STILL = { tick: 150, ticks: 3 } as const;
/** The keys a walk of a case holds: the ways are the keys' own names (T307a). */
const WAYS: Record<BenchWay, 'up' | 'down' | 'left' | 'right'> = { up: 'up', down: 'down', left: 'left', right: 'right' };

/** One moment of a case: the watched values and where the wanderer and the entities are (carpet tiles). */
export interface BenchFrame {
  t: number;
  /** The step just done (index in `passi`), if this frame follows one. */
  passo?: number;
  valori: Record<string, unknown>;
  pos: Array<[number, number] | null>;
}

export interface BenchRun {
  prima: Record<string, unknown>;
  dopo: Record<string, unknown>;
  /** The watched fields that changed. */
  cambiati: string[];
  frames: BenchFrame[];
  /** What the system said to the wanderer during the case. */
  messaggi: string[];
  /** Why the case does not show the system working (faults, steps that fail, nothing changes). */
  errori: string[];
}

/** A case on the bench of the Systems Room (T27b): which system, which of its cases, where its code is. */
export interface BenchEntry {
  /** `<system>#<n>`. */
  id: string;
  system: string;
  name: string;
  description?: string;
  path: string;
  /** Its place among the cases of its system, and how many it has. */
  of: number;
  cases: number;
  case: BenchCase;
}

/** What the glass case sets out: the 5 × 5 tiles (row by row, from the top) and the entities of the case, in its order. */
export interface BenchScene {
  tiles: Array<{ color: string; layer?: string; solid: boolean }>;
  /** `fire`: it burns (a `fuoco` component in the case): drawn as a flame. */
  entities: Array<{ name: string; color: string; radius: number; individual: boolean; fire: boolean }>;
}

/** The bench now: the case, its place among all, its scene and code, and its run once the kernel in miniature has done it. */
export interface BenchShown {
  entry: BenchEntry;
  index: number;
  count: number;
  /** The case and the code it ran with: a new key when the player rewrites the system. */
  key: string;
  scene: BenchScene;
  code: string[];
  run?: BenchRun;
}

/** A short fingerprint of a text (FNV-1a): the runs of the bench are kept by case and code. */
export function textKey(s: string): string {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 0x01000193);
  return (h >>> 0).toString(36);
}

const PATH_RE =/^(?:(\d+):)?([a-z_][a-z0-9_]*)\.([a-z_][a-z0-9_]*)$/i;
/** A tile of the scene a case watches (T788): `tile:x,y`, in tiles from where the wanderer starts; what is read is the code of its terrain. */
const TILE_RE = /^tile:(-?[0-2]),(-?[0-2])$/;

const slugOf = (s: string) =>
  s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 24) || 'cosa';

const num = (v: unknown, lo: number, hi: number, d: number) => (typeof v === 'number' && Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : d);

function parseJson(v: unknown): Record<string, Record<string, unknown>> | undefined {
  let o = v;
  if (typeof v === 'string') {
    try {
      o = JSON.parse(v);
    } catch {
      return undefined;
    }
  }
  if (!o || typeof o !== 'object' || Array.isArray(o)) return undefined;
  const out: Record<string, Record<string, unknown>> = {};
  for (const [k, c] of Object.entries(o)) if (/^[a-z_][a-z0-9_]*$/i.test(k) && c && typeof c === 'object' && !Array.isArray(c)) out[k] = c as Record<string, unknown>;
  return Object.keys(out).length ? out : undefined;
}

/** The element a step of a case is about, and the panel it is in: the first of the module's panels that has one of that kind with that id (a key: any that hears the keys). */
function elementFor(panels: readonly UiPanel[], type: UiElement['type'], id: string | undefined): { panel: UiPanel; element: UiElement } | undefined {
  for (const panel of panels) {
    const element = panel.elements.find((e) => e.type === type && (id === undefined ? !!e.keys : e.id === id));
    if (element) return { panel, element };
  }
  return undefined;
}

/**
 * The cases as the kernel can run them: known steps, on the elements of the module's own panels (`ui` of its manifest), watched
 * fields as paths, at most 30 seconds. What can be mended is mended; a case without anything to watch is dropped. `most`: how many cases are
 * read (three; five for a bundle, T788), and `ui` the panels its steps may act on (those of every module of a bundle).
 */
export function cleanCases(raw: unknown, ui: Manifest['ui'], lines: number, most = MAX_CASES): { cases: BenchCase[]; errors: string[] } {
  const errors: string[] = [];
  const cases: BenchCase[] = [];
  const panels = panelsOf({ ui });
  const id = (s: unknown) => String(s ?? '').toLowerCase().normalize('NFD').replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '').slice(0, 24);
  for (const r0 of (Array.isArray(raw) ? raw : []).slice(0, most) as Array<Record<string, any>>) {
    if (!r0 || typeof r0 !== 'object') continue;
    // A case as the Engineer writes it (English fields since T310b; one of before reads with those of 0.4, T308a), or as a manifest keeps it.
    const r = internalFields('bench', r0) as Record<string, any>;
    const titolo = String(r.title ?? '').trim().slice(0, 60) || 'Caso';
    const v = r.wanderer && typeof r.wanderer === 'object' ? r.wanderer : {};
    // The items of the wanderer, also as the Engineer lists them beside the case (`items`; `oggetti` before T310b): with the fields of 0.4.
    const listed = (Array.isArray(r.items) ? r.items : Array.isArray(r.oggetti) ? r.oggetti : Array.isArray(v.items) ? v.items : []).map((o: any) => (typeof o === 'string' ? { name: o } : o));
    const oggetti: BenchItem[] = ((internalFields('bench', { viandante: { oggetti: listed } }) as { wanderer?: { items?: any[] } }).wanderer?.items ?? [])
      .slice(0, 6)
      .filter((o: any) => o && typeof o.name === 'string' && o.name.trim())
      .map((o: any) => {
        // The bonuses by their internal names (T310b): `{"difesa":3}` of before is `{"defense":3}`.
        const raw = typeof o.bonus_json === 'string' ? parseFlat(o.bonus_json) : o.bonus && typeof o.bonus === 'object' ? parseFlat(JSON.stringify(o.bonus)) : undefined;
        const bonus = raw ? Object.fromEntries(Object.entries(raw).map(([k, x]) => [internalName('bonus', k), x])) : undefined;
        return { name: o.name.trim().slice(0, 40), ...(o.slot ? { slot: internalName('posti', String(o.slot).toLowerCase().trim()) } : {}), ...(o.category ? { category: internalName('categorie', String(o.category).toLowerCase().trim()) } : {}), ...(bonus ? { bonus } : {}) };
      });
    const passi: BenchStep[] = [];
    for (const p of (Array.isArray(r.steps) ? r.steps : []).slice(0, 8) as Array<Record<string, any>>) {
      // The Engineer still writes the Italian steps of the contract 0.1 (T307a, until T310): `togli` is `remove`.
      const tipo = typeof p?.type === 'string' ? internalName('passi-banco', p.type) : undefined;
      if (tipo === 'slot' || tipo === 'remove') {
        const slot = id(p.slot);
        if (!elementFor(panels, 'slot', slot)) {
          errors.push(`«${titolo}»: lo slot «${p.slot}» non è nel pannello`);
          continue;
        }
        if (tipo === 'remove') passi.push({ type: tipo, slot });
        else if (typeof p.item === 'string' && p.item.trim()) passi.push({ type: tipo, slot, item: p.item.trim() });
        else errors.push(`«${titolo}»: il passo slot non dice quale oggetto`);
      } else if (tipo === 'button') {
        const azione = id(p.action ?? p.id);
        if (elementFor(panels, 'button', azione)) passi.push({ type: tipo, action: azione });
        else errors.push(`«${titolo}»: il pulsante «${p.action}» non è nel pannello`);
      } else if (tipo === 'select' || tipo === 'write' || tipo === 'cell') {
        // On a list, an input, a grid (T782, ADR-0430), by the id of the element.
        const action = id(p.action ?? p.id);
        const on = elementFor(panels, tipo === 'select' ? 'list' : tipo === 'write' ? 'input' : 'grid', action)?.element;
        if (!on) errors.push(`«${titolo}»: ${tipo === 'select' ? 'l\'elenco' : tipo === 'write' ? 'la riga' : 'la griglia'} «${p.action}» non è nel pannello`);
        else if (tipo === 'select') passi.push({ type: tipo, action, row: Math.round(num(p.row, 1, 32, 1)) });
        else if (tipo === 'write') passi.push({ type: tipo, action, text: lineWritten(p.text, on.max) ?? '' });
        else passi.push({ type: tipo, action, row: Math.round(num(p.row, 1, on.rows!, 1)), col: Math.round(num(p.col, 1, on.cols!, 1)) });
      } else if (tipo === 'key') {
        const key = PANEL_KEYS.find((k) => k === String(p.key ?? '').toLowerCase().trim());
        if (key && elementFor(panels, 'grid', undefined)) passi.push({ type: tipo, key });
        else errors.push(`«${titolo}»: ${key ? 'nessuna griglia del pannello sente i tasti' : `«${p.key}» non è un tasto (${PANEL_KEYS.join(', ')})`}`);
      } else if (tipo === 'press') {
        // What Lua reads of whoever plays (T783, ADR-0433): the use held (F) or the other (B), and where they point, from the middle of the scene.
        const key = String(p.key ?? 'use').toLowerCase().trim();
        if (key === 'use' || key === 'alt') passi.push({ type: tipo, key, seconds: num(p.seconds, 0.1, MAX_SECONDS, 0.1) });
        else errors.push(`«${titolo}»: «${p.key}» non è un tasto che si preme fuori da un pannello (use, alt)`);
      } else if (tipo === 'aim') passi.push({ type: tipo, x: num(p.x, -BENCH, BENCH, 1), y: num(p.y, -BENCH, BENCH, 0) });
      // The wanderer uses a thing of the scene (T788): an action of its menu by its id, as the manifest keeps it, or its one interaction.
      else if (tipo === 'act') passi.push({ type: tipo, entity: Math.round(num(p.entity, 0, 5, 0)), ...(typeof p.action === 'string' && p.action.trim() ? { action: slugOf(p.action) } : {}) });
      else if (tipo === 'wait') passi.push({ type: tipo, seconds: num(p.seconds, 0.1, MAX_SECONDS, 1) });
      else if (tipo === 'walk') {
        const verso = internalName('passi-banco', id(p.toward).replace(/^sotto$/, 'giu').replace(/^sopra$/, 'su'));
        if (verso in WAYS) passi.push({ type: tipo, toward: verso as BenchWay, seconds: num(p.seconds, 0.1, MAX_SECONDS, 1) });
        else errors.push(`«${titolo}»: «${p.toward}» non è una direzione (su, giu, sinistra, destra)`);
      }
    }
    const guarda = [...new Set((Array.isArray(r.watch) ? r.watch : []).map((g: unknown) => (TILE_RE.test(String(g).trim()) ? String(g).trim() : internalFieldPath(String(g).trim()))).filter((g: string) => PATH_RE.test(g) || TILE_RE.test(g)))].slice(0, 6) as string[];
    if (!guarda.length) {
      errors.push(`«${titolo}»: "guarda" non ha campi del tipo componente.campo né caselle del tipo tile:x,y`);
      continue;
    }
    const terreno = Array.isArray(r.terrain) && r.terrain.length === BENCH && r.terrain.every((row: unknown) => typeof row === 'string' && [...row].length === BENCH) ? (r.terrain as string[]) : undefined;
    if (!terreno && Array.isArray(r.terrain) && r.terrain.length) errors.push(`«${titolo}»: il terreno della scena è di ${BENCH} righe di ${BENCH} codici`);
    const cose = (Array.isArray(r.entities) ? r.entities : [])
      .slice(0, 6)
      .filter((c: any) => c && typeof c.module === 'string')
      .map((c: any) => ({ module: c.module, x: Math.round(num(c.x, -2, 2, 1)), y: Math.round(num(c.y, -2, 2, 0)), ...(parseJson(c.components ?? c.components_json ?? c.componenti_json) ? { components: internalComponents(parseJson(c.components ?? c.components_json ?? c.componenti_json)) as Record<string, Record<string, unknown>> } : {}) }));
    // The components and the watched fields of 0.4 (`meta.x`) the Engineer may still write (T308b): those of 0.5 (`goal.x`).
    const componenti = internalComponents(parseJson(v.components ?? r.wanderer_json ?? r.viandante_json)) as ReturnType<typeof parseJson>;
    const righe = [...new Set((Array.isArray(r.lines) ? r.lines : []).filter((n: unknown) => Number.isInteger(n) && (n as number) >= 1 && (n as number) <= lines))].slice(0, 12) as number[];
    cases.push({
      title: titolo,
      story: String(r.story ?? '').trim().slice(0, 300),
      ...(terreno ? { terrain: terreno } : {}),
      ...(componenti || oggetti.length ? { wanderer: { ...(componenti ? { components: componenti } : {}), ...(oggetti.length ? { items: oggetti } : {}) } } : {}),
      ...(cose.length ? { entities: cose } : {}),
      ...(passi.length ? { steps: passi } : {}),
      duration: num(r.duration, 0, MAX_SECONDS, 3),
      watch: guarda,
      ...(righe.length ? { lines: righe } : {}),
    });
  }
  return { cases, errors };
}

function parseFlat(src: string): Record<string, number> | undefined {
  try {
    const o = JSON.parse(src);
    if (!o || typeof o !== 'object') return undefined;
    const out = Object.fromEntries(Object.entries(o).filter(([, v]) => typeof v === 'number' && Number.isFinite(v))) as Record<string, number>;
    return Object.keys(out).length ? out : undefined;
  } catch {
    return undefined;
  }
}

/** Id of the trial object of a case that the universe does not have. */
export const trialId = (nome: string) => `item.prova-${slugOf(nome)}`;

/**
 * The files of the kernel in miniature: the configuration, `core.*`, the content (data, items, entities, the
 * player, the terrain's palette) and the system of the case; no other system, no models, no world files.
 * Objects of the case the universe lacks become trial objects of a pack of the bench. `extra` (T788): the other modules of the system's
 * bundle, its things, its tools and its pack, as files.
 */
export function benchFiles(files: FileMap, manifest: Manifest, logic: string, c: BenchCase, known: (name: string) => string | undefined, extra: FileMap = {}): FileMap {
  const out: FileMap = {};
  const kinds = new Map<string, string>();
  for (const [path, text] of Object.entries(files)) {
    const m = /^modules\/([^/]+)\/manifest\.json$/.exec(path);
    if (!m) continue;
    try {
      kinds.set(m[1], JSON.parse(text).kind);
    } catch {
      /* an invalid manifest stays out */
    }
  }
  for (const [path, text] of Object.entries(files)) {
    if (path === 'universe.json') out[path] = text;
    const m = /^modules\/([^/]+)\//.exec(path);
    if (!m || m[1] === manifest.id) continue;
    const kind = kinds.get(m[1]);
    if (m[1].startsWith('core.') || (kind && kind !== 'system')) out[path] = text;
  }
  out[`modules/${manifest.id}/manifest.json`] = JSON.stringify(manifest);
  out[`modules/${manifest.id}/logic.lua`] = logic;
  Object.assign(out, extra);
  const trial: ItemDef[] = (c.wanderer?.items ?? [])
    .filter((o) => !known(o.name))
    .map((o) => ({
      id: trialId(o.name),
      name: o.name,
      description: `oggetto di prova: ${o.name}`,
      category: (ITEM_CATEGORIES as readonly string[]).includes(internalName('categorie', o.category ?? '')) ? (internalName('categorie', o.category!) as ItemDef['category']) : o.slot ? 'clothing' : 'misc',
      weight: 1,
      stack: 1,
      tags: [],
      glyph: [...o.name][0].toUpperCase(),
      color: '#cccccc',
      ...(o.slot ? { slot: o.slot, equippable: true } : {}),
      ...(o.bonus ? { bonus: o.bonus } : {}),
    }));
  if (trial.length) out['modules/bench.prova/manifest.json'] = JSON.stringify({ id: 'bench.prova', name: 'Oggetti di prova', kind: 'data', items: trial });
  return out;
}

/**
 * The work of a bench in slices (T788, rule 8g): what it has worked so far, and when the slice under way began. Who works calls `breathe`
 * between two ticks of the miniature: past `BENCH_SLICE_MS` the turn goes back to who hosts the bench, and the time away is not counted.
 */
export class BenchWork {
  private worked = 0;
  private slice = performance.now();

  constructor(
    private readonly most: number,
    private readonly turn?: () => Promise<void>,
  ) {}

  /** Whether the work is over its ceiling. */
  late(): boolean {
    return this.worked + (performance.now() - this.slice) > this.most;
  }

  async breathe(): Promise<void> {
    const now = performance.now();
    if (now - this.slice < BENCH_SLICE_MS) return;
    this.worked += now - this.slice;
    if (this.turn) await this.turn();
    this.slice = performance.now();
  }

  /** After waiting for something that is not the bench's work (a miniature that boots): the slice begins again. */
  resume(): void {
    this.worked += Math.min(BENCH_SLICE_MS, performance.now() - this.slice);
    this.slice = performance.now();
  }
}

/** What a run of a case is given: the kernel that boots its miniature, the items the universe knows by name, and (T788) what a bundle adds. */
export interface CaseRunOptions {
  wasmUri?: string;
  boot: (o: KernelOptions) => Promise<Kernel>;
  known: (name: string) => string | undefined;
  /** The other modules of the system's bundle, as files of the miniature. */
  extra?: FileMap;
  /** The panels the steps may act on, when they are more than the system's own: those of every module of its bundle. */
  panels?: readonly UiPanel[];
  /** Gives the turn back to who hosts the bench (the event loop of a world's process, rule 8g), every `BENCH_SLICE_MS` of work; without, at once. */
  turn?: () => Promise<void>;
  /** The most a case may work, in milliseconds (`BENCH_WORK_MS`). */
  workMs?: number;
}

/**
 * Runs a case in a kernel in miniature: before, the steps, after; what changed and what went wrong. Its scene is a place planned (T788), so
 * what a module does to the ground is done. It stops when it holds the world still (`BENCH_STILL`: a function the kernel cuts at every tick
 * would hold the bench for minutes) and when its work is over the ceiling; between two slices it gives the turn back.
 */
export async function runCase(files: FileMap, manifest: Manifest, logic: string, c: BenchCase, opts: CaseRunOptions): Promise<BenchRun> {
  const extra = opts.extra ?? {};
  const k = await opts.boot({ files: benchFiles(files, manifest, logic, c, opts.known, extra), store: memoryStore(), ai: new MockAiModels(), wasmUri: opts.wasmUri, bench: { terreno: c.terrain } });
  const errori: string[] = [];
  const messaggi: string[] = [];
  const faults = new Map<string, string>();
  // The modules the case is about: the system and, of a bundle, the others.
  const own = [manifest.id, ...Object.keys(extra).map((p) => /^modules\/([^/]+)\/manifest\.json$/.exec(p)?.[1]).filter((x): x is string => !!x)];
  const mine = (key: string): string | undefined => own.map((id) => `module:${id}:`).find((p) => key.startsWith(p));
  const prev = k.faults.onRaise;
  k.faults.onRaise = (f, isNew) => {
    if (mine(f.key)) faults.set(f.key, f.message);
    prev?.(f, isNew);
  };
  k.bus.on('ui:message', (m: { text: string }) => messaggi.push(m.text));
  const load = [...k.faults.list()].find((f) => mine(f.key) || own.some((id) => f.key.startsWith(`manifest:modules/${id}/`)));
  if (load) {
    k.sandbox.close();
    return { prima: {}, dopo: {}, cambiati: [], frames: [], messaggi, errori: [`il modulo non si carica: ${load.message}`] };
  }

  const player = k.wandererEntity;
  Object.assign(k.wandererPos(), { x: 0.5, y: 0.5 });
  k.layScene();
  for (const [name, data] of Object.entries(c.wanderer?.components ?? {})) {
    if (['pos', 'module', 'player', 'inventory', 'hand', 'slots'].includes(name)) continue;
    const cur = k.ecs.get(player, name);
    if (cur && typeof cur === 'object') Object.assign(cur, structuredClone(data));
    else k.ecs.set(player, name, structuredClone(data));
  }
  const item = (nome: string) => opts.known(nome) ?? (k.content.get(trialId(nome)) ? trialId(nome) : undefined);
  for (const o of c.wanderer?.items ?? []) {
    const it = item(o.name);
    if (!it || !k.give(it, 1)) errori.push(`il viandante non riesce a portare «${o.name}»`);
  }
  const things = (c.entities ?? []).map((t) => {
    const m = k.modules.get(t.module);
    if (!m || (m.manifest.kind !== 'entity' && m.manifest.kind !== 'item')) {
      errori.push(`«${t.module}» non è una cosa che si possa mettere nella scena`);
      return 0;
    }
    const id = k.spawnModuleEntity(m, t.x + 0.5, t.y + 0.5);
    for (const [name, data] of Object.entries(t.components ?? {})) k.ecs.set(id, name, structuredClone(data));
    return id;
  });

  const read = (path: string): unknown => {
    // A tile of the scene (T788): the code of its terrain, from where the wanderer started.
    const tile = TILE_RE.exec(path);
    if (tile) return k.tileAt(Number(tile[1]), Number(tile[2])) ?? null;
    const [, n, comp, field] = PATH_RE.exec(path)!;
    const id = n === undefined ? player : things[Number(n)];
    if (!id || !k.ecs.alive.has(id)) return 'assente';
    const v = k.ecs.get(id, comp)?.[field];
    return typeof v === 'number' ? Math.round(v * 1000) / 1000 : v === undefined || v === null ? null : structuredClone(v);
  };
  const where = (id: number): [number, number] | null => {
    if (!id || !k.ecs.alive.has(id)) return null;
    const p = id === player ? k.wandererCarpet() : k.ecs.get(id, 'pos');
    return [Math.round(p.x * 100) / 100, Math.round(p.y * 100) / 100];
  };
  const frames: BenchFrame[] = [];
  let t = 0;
  const snap = (passo?: number) => {
    const valori = Object.fromEntries(c.watch.map((g) => [g, read(g)]));
    frames.push({ t: Math.round(t * 100) / 100, ...(passo === undefined ? {} : { passo }), valori, pos: [where(player), ...things.map(where)] });
    return valori;
  };
  const most = opts.workMs ?? BENCH_WORK_MS;
  const work = new BenchWork(most, opts.turn);
  const late = () => work.late();
  // Ticks in a row this slow and the case holds the world still: a function that never ends is cut by the kernel, but at every tick anew.
  let slow = 0;
  let still: number | undefined;
  /** Whether the case goes no further: it holds the world still, or its work is over the ceiling. */
  const over = () => still !== undefined || late();
  const breathe = () => work.breathe();
  const tick = () => {
    const at = performance.now();
    k.tick(1 / HZ);
    t += 1 / HZ;
    const ms = performance.now() - at;
    slow = ms > BENCH_STILL.tick ? slow + 1 : 0;
    if (slow >= BENCH_STILL.ticks) still = ms;
  };
  const run = async (seconds: number) => {
    const ticks = Math.round(seconds * HZ);
    for (let i = 1; i <= ticks && !over(); i++) {
      tick();
      if (i % (HZ / 2) === 0 || i === ticks) snap();
      await breathe();
    }
  };

  const prima = snap();
  const panels = opts.panels ?? panelsOf(manifest);
  /** The panel that has the element of a step, before the wanderer as when they open it (T782). */
  const before = (type: UiElement['type'], id?: string): UiPanel | undefined => {
    const panel = elementFor(panels, type, id)?.panel;
    if (panel && k.panelOpen()?.panel !== panel.id) k.openPanel(panel.id);
    return panel;
  };
  const use = (i: number, panel: UiPanel | undefined, what: PanelUse) => {
    const done = panel ? k.usePanel(panel.id, what) : 'non è nel pannello';
    if (done !== true) errori.push(`passo ${i + 1}: ${done}`);
  };
  // The cursor of the scene (T783): where the last `aim` put it, so many tiles from the wanderer wherever they are.
  let cursor: { x: number; y: number } | undefined;
  k.pointer = () => cursor && { x: k.wandererPos().x + cursor.x, y: k.wandererPos().y + cursor.y };
  for (const [i, p] of (c.steps ?? []).entries()) {
    if (over()) break;
    let ok = true;
    if (p.type === 'aim') cursor = { x: p.x, y: p.y };
    if (p.type === 'slot') {
      const it = item(p.item);
      const at = it ? k.inventory().slots.findIndex((s) => s?.item === it) : -1;
      const panel = before('slot', p.slot);
      ok = !!panel && at >= 0 && k.equip(panel.id, p.slot, at);
      if (!ok) errori.push(`passo ${i + 1}: «${p.item}» non va nello slot «${p.slot}»${at < 0 ? ' (il viandante non lo porta)' : ''}`);
    } else if (p.type === 'remove') {
      const panel = before('slot', p.slot);
      ok = !!panel && k.unequip(panel.id, p.slot);
      if (!ok) errori.push(`passo ${i + 1}: lo slot «${p.slot}» è vuoto`);
    } else if (p.type === 'button') use(i, before('button', p.action), { op: 'button', id: p.action });
    else if (p.type === 'select') use(i, before('list', p.action), { op: 'select', id: p.action, index: p.row });
    else if (p.type === 'write') use(i, before('input', p.action), { op: 'text', id: p.action, text: p.text });
    else if (p.type === 'cell') {
      const cols = elementFor(panels, 'grid', p.action)?.element.cols ?? 1;
      use(i, before('grid', p.action), { op: 'cell', id: p.action, index: (p.row - 1) * cols + p.col });
    } else if (p.type === 'key') use(i, before('grid'), { op: 'key', key: p.key });
    else if (p.type === 'act') {
      // A thing of the scene used as from its menu (T788): one of its actions, or its one interaction.
      const id = things[p.entity];
      const acts = id ? (k.modules.get(k.ecs.get(id, 'module')?.id)?.manifest.actions ?? []) : [];
      if (!id || !k.ecs.alive.has(id)) errori.push(`passo ${i + 1}: nella scena non c'è la cosa ${p.entity}`);
      else if (p.action && !acts.some((a) => a.id === p.action)) errori.push(`passo ${i + 1}: «${p.action}» non è un'azione di quella cosa (${acts.map((a) => a.id).join(', ') || 'non ne ha'})`);
      else await k.perform(id, p.action ? `act:${p.action}` : 'usa');
    }
    if (p.type === 'wait') await run(p.seconds);
    else if (p.type === 'walk') {
      k.input.setHeld(WAYS[p.toward], true);
      await run(p.seconds);
      k.input.releaseAll();
    } else if (p.type === 'press') {
      k.input.setHeld(p.key as InputAction, true);
      await run(p.seconds);
      k.input.releaseAll();
    } else {
      tick();
      snap(i);
      await breathe();
    }
  }
  await run(c.duration);
  const dopo = frames[frames.length - 1].valori;
  const cambiati = c.watch.filter((g) => JSON.stringify(prima[g]) !== JSON.stringify(dopo[g]));
  for (const [key, message] of faults) {
    // Of the system as ever (`update: …`); of another module of its bundle, with its name.
    const from = mine(key)!;
    errori.push(`${from === `module:${manifest.id}:` ? '' : `${from.slice('module:'.length, -1)}.`}${key.slice(from.length)}: ${message}`);
  }
  if (still !== undefined) errori.push(`il caso tiene fermo il mondo: ogni tick dura ${Math.round(still)} ms (una funzione che non finisce, tagliata a ogni tick)`);
  else if (late()) errori.push(`il caso costa troppo: oltre ${Math.round(most / 1000)} secondi di lavoro per ${Math.round(t)} secondi simulati`);
  if (!cambiati.length && !faults.size && still === undefined && !late()) errori.push(`non cambia nulla di ciò che guarda (${c.watch.join(', ')})`);
  k.sandbox.close();
  return { prima, dopo, cambiati, frames, messaggi, errori };
}

/** The fields the systems of the seed watch, in words; the others keep their name. */
const FIELD_NAME: Record<string, string> = {
  'needs.health': 'salute',
  'needs.hunger': 'fame',
  'needs.thirst': 'sete',
  'needs.energy': 'energia',
  'needs.mana': 'mana',
  'body.solid': 'c’è',
  'shield.expires': 'scudo fino a',
  'ephemeral.expires': 'dura fino a',
  'pos.x': 'x',
  'pos.y': 'y',
  'vel.x': 'velocità x',
  'vel.y': 'velocità y',
};

/** «salute», «Rovo: c’è», «Abitante: x»: what a watched field is, with the name of its entity. */
export function fieldLabel(path: string, scene?: BenchScene): string {
  const tile = TILE_RE.exec(path);
  if (tile) return `terreno (${tile[1]}, ${tile[2]})`;
  const m = PATH_RE.exec(path);
  if (!m) return path;
  const name = FIELD_NAME[`${m[2]}.${m[3]}`] ?? `${m[2]}.${m[3]}`;
  if (m[1] === undefined) return name;
  return `${scene?.entities[Number(m[1])]?.name ?? `cosa ${m[1]}`}: ${name}`;
}

/** A watched value as the screen says it: a number to one decimal, yes/no, «sparita» for an entity that is gone. */
export function valueText(v: unknown): string {
  if (v === 'assente') return 'sparita';
  if (v === null || v === undefined) return '—';
  if (v === true) return 'sì';
  if (v === false) return 'no';
  if (typeof v === 'number') return String(Math.round(v * 10) / 10).replace('.', ',');
  return typeof v === 'string' ? v : JSON.stringify(v);
}
