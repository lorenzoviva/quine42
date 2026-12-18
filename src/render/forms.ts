// The browser's FormRunner: a small pool of Web Workers that run the models' programs and make their
// meshes (src/render/worker.ts). The kernel keeps the grid for collision and actions; the renderer draws
// the meshes that came with it.
//
// T64: Form variants and animation frames cache (in-memory Map and persistent IndexedDB) so heavy models
// (e.g. circuito-3D with 32 animation frames) run once and reload instantly across sessions and seeds.

import { formKey, runForm, type FormRequest, type FormResult, type FormRunner } from '../kernel/forms';
import type { DressAnswer, DressedMeshes, DressRequest, FormJob, FormMeshes, MeshAnswer, MeshRead, WorkerAnswer } from './worker';
import { dressMeshes, facesFused } from './formmeshes';
import type { MeshData } from '../mj/mesh';

/**
 * Version of the persistent cache: raising it throws away everything saved before. 2 (T163): the entries of version 1 may be
 * half models, and nothing in them says so. 3 (T164): the keys changed, the old ones would only take room. 4 (T175): every entry says when it
 * was last used and how much it weighs, and those saved before do not. 5 (T212): grids and meshes in two stores; moving 1.8 GB across while the page
 * waits would cost more than making them again, once. 6 (T89b): the meshes carry their parts, and without them a model has no ink inside.
 * 7 (T523): the faces fused, the grain in a `voxel` attribute; the meshes of before would still look right, but with all their triangles.
 */
export const FORMS_DB_VERSION = 7;

/**
 * The most the page keeps ready beyond what it has drawn, and the most the persistent cache keeps, in bytes of arrays (ADR-0108, measures there).
 * The second one must hold a whole world: least recently used out first, a world bigger than the cache would push out at every load what the next load asks for.
 */
export const FORM_MEMORY_BYTES = 128 * 1024 * 1024;
/**
 * The most the dressed figures kept here may take (T290, ADR-0180), in bytes of arrays: a figure in what it wears is 0.4-1 MB, a dressed
 * figure is cheap to make again (10-40 ms in a worker), and none goes to disk.
 */
export const DRESSED_MEMORY_BYTES = 32 * 1024 * 1024;
export const FORM_DISK_BYTES = 4 * 1024 * 1024 * 1024;
export const FORM_ENTRIES = 4096;

/**
 * How long a worker has to answer a job (T296): a program stops itself at `MAX_FORM_TIME` (30 s) and its meshes take a few seconds more, so a
 * worker silent this long is stuck (a program that hangs it, a crash that said nothing). What it was doing fails, another worker takes its place.
 */
export const FORM_WATCHDOG_MS = 120_000;
/**
 * How many times as long a worker has for a complex with its interior (T724): the furniture of a block of a dozen buildings is placed piece
 * by piece, each a walk of the guard (counted, never timed: the same furniture on every machine), a minute or two on a fast machine (the
 * block of neapolis with its three cellars: 15 s woven, 104 s furnished). At `FORM_WATCHDOG_MS` the worker was stopped and the block stayed
 * bare for the whole visit.
 */
export const COMPLEX_WATCH = 3;
/** Workers that may take the place of one that stopped, in the life of a page: a worker that cannot even start does not loop. */
export const RESPAWNS = 8;

/** The ports of this machine that stay the same from one day to the next: `npm run dev` and `vite preview` when not told otherwise. */
const LASTING_PORTS = ['5173', '4173'];

/**
 * Whether the forms of this page may stay on disk (T177, ADR-0108). IndexedDB belongs to an origin, and an origin has its port: every
 * browser check on a free port left about 0.5 GB in the Chrome profile, on C:, for good (15 GB in four days), and no page can clean up
 * another origin. So on this machine only the lasting ports keep them; elsewhere the site's origin is one. `?formecache` is for who is checking the cache itself.
 */
export function keepsFormsOnDisk(place: { hostname: string; port: string; search: string }): boolean {
  if (!['localhost', '127.0.0.1', '[::1]'].includes(place.hostname)) return true;
  return LASTING_PORTS.includes(place.port) || new URLSearchParams(place.search).has('formecache');
}

/** Whether the forms of this page may stay on disk, also with what it shows: never the meshes of before the faces were fused (`?nonfuse`, T523). */
export function keepsFormsHere(place: { hostname: string; port: string; search: string }): boolean {
  return keepsFormsOnDisk(place) && facesFused(place.search);
}

/** The bytes of the arrays of a mesh. */
const meshBytes = (m: MeshData): number => [m.positions, m.normals, m.colors, m.indices, m.sway, m.glow, m.alpha, m.part, m.voxel].reduce((n, a) => n + (a?.byteLength ?? 0), 0);

/** The bytes of the meshes of a figure (its body, its limbs, its frames). */
export const meshesBytes = (m: FormMeshes): number => meshBytes(m.body) + m.limbs.reduce((n, l) => n + meshBytes(l.mesh), 0) + m.frames.reduce((n, f) => n + meshBytes(f), 0);

/** About how much a form takes: its arrays. Everything else in it is small, and the key is the program's text, already in memory. */
export function formBytes(res: FormResult): number {
  const m = res.meshes as FormMeshes | undefined;
  const meshes = m ? meshBytes(m.body) + m.limbs.reduce((n, l) => n + meshBytes(l.mesh), 0) + m.frames.reduce((n, f) => n + meshBytes(f), 0) : 0;
  return res.grid.cells.length + meshes;
}

export interface FormStore {
  get(key: string): Promise<FormResult | undefined>;
  set(key: string, res: FormResult): Promise<void>;
  clear(): Promise<void>;
  /** The form without reading its meshes, for a store that keeps them apart: it says `meshesGone`, and `get` gives them. */
  withoutMeshes?(key: string): Promise<FormResult | undefined>;
}

/**
 * Everything a form with its meshes depends on, and nothing else (ADR-0108): the kernel's `formKey` (the whole text of the program, so two
 * programs are never taken for one, the seed, the box, the tint) and what only the meshes look at. Not the model's name: two universes may
 * give it to different programs, and one program under two names is one result. Not `tempo`: what did not finish is not kept.
 */
export function formCacheKey(req: FormRequest): string {
  return JSON.stringify([req.vpt, !!req.rig, !!req.sway]) + formKey(req);
}

function restoreMesh(m: MeshData): MeshData {
  if (m.positions && !(m.positions instanceof Float32Array)) m.positions = new Float32Array(m.positions);
  if (m.normals && !(m.normals instanceof Float32Array)) m.normals = new Float32Array(m.normals);
  if (m.colors && !(m.colors instanceof Float32Array)) m.colors = new Float32Array(m.colors);
  if (m.indices && !(m.indices instanceof Uint32Array)) m.indices = new Uint32Array(m.indices);
  if (m.part && !(m.part instanceof Uint8Array)) m.part = new Uint8Array(m.part);
  if (m.sway && !(m.sway instanceof Float32Array)) m.sway = new Float32Array(m.sway);
  if (m.glow && !(m.glow instanceof Float32Array)) m.glow = new Float32Array(m.glow);
  if (m.alpha && !(m.alpha instanceof Float32Array)) m.alpha = new Float32Array(m.alpha);
  if (m.voxel && !(m.voxel instanceof Uint16Array)) m.voxel = new Uint16Array(m.voxel);
  return m;
}

export function restoreFormResult(res: FormResult): FormResult {
  if (res.grid?.cells && !(res.grid.cells instanceof Uint8Array)) {
    res.grid.cells = new Uint8Array(res.grid.cells);
  }
  const meshes = res.meshes as FormMeshes | undefined;
  if (meshes) {
    if (meshes.body) restoreMesh(meshes.body);
    if (meshes.limbs) {
      for (const l of meshes.limbs) if (l.mesh) restoreMesh(l.mesh);
    }
    if (meshes.frames) {
      for (const f of meshes.frames) restoreMesh(f);
    }
  }
  return res;
}

export class MemoryFormStore implements FormStore {
  private m = new Map<string, FormResult>();
  async get(key: string): Promise<FormResult | undefined> {
    return this.m.get(key);
  }
  async set(key: string, res: FormResult): Promise<void> {
    this.m.set(key, res);
  }
  async clear(): Promise<void> {
    this.m.clear();
  }
}

/**
 * The meshes of a form, apart from the rest: the kernel wants the grid of every form it knows (1 % of the bytes) as soon as it loads, and the meshes
 * are only of what is drawn (ADR-0108, T212).
 */
const MESHES = 'meshes';
/** When an entry of the persistent cache was last used and how much it weighs: apart from the entry, so that neither means reading a form. */
const USES = 'uses';
interface FormUse {
  at: number;
  bytes: number;
}

export class IdbFormStore implements FormStore {
  private dbPromise?: Promise<IDBDatabase | undefined>;
  private clock = 0;
  /** The bytes of arrays read so far: what a load costs, for who measures it. */
  bytesRead = 0;
  /** Reads the meshes off the page's thread (T215); without it, or when it finds nothing, the store reads them itself. */
  meshReader?: (read: MeshRead) => Promise<FormMeshes | undefined>;

  constructor(
    private dbName = 'rune-forms',
    private storeName = 'forms',
    private maxBytes = FORM_DISK_BYTES,
    private maxEntries = FORM_ENTRIES,
  ) {}

  private db(): Promise<IDBDatabase | undefined> {
    if (this.dbPromise) return this.dbPromise;
    if (typeof indexedDB === 'undefined') return Promise.resolve(undefined);
    return (this.dbPromise = new Promise((resolve) => {
      try {
        const req = indexedDB.open(this.dbName, FORMS_DB_VERSION);
        req.onupgradeneeded = () => {
          const db = req.result;
          for (const name of [this.storeName, MESHES, USES]) {
            if (db.objectStoreNames.contains(name)) db.deleteObjectStore(name);
            db.createObjectStore(name);
          }
        };
        // Another tab holds the old version: this one goes on without the persistent cache rather than waiting for it.
        req.onblocked = () => resolve(undefined);
        req.onsuccess = () => {
          // And it does not hold back the tab of a later version (a closed database reads as a miss).
          req.result.onversionchange = () => req.result.close();
          resolve(req.result);
        };
        req.onerror = () => resolve(undefined);
      } catch {
        resolve(undefined);
      }
    }));
  }

  /** Later than every use so far, also within a millisecond: the order is what the limit goes by. */
  private now(): number {
    return (this.clock = Math.max(Date.now(), this.clock + 1));
  }

  /** Either way it counts as a use: an entry whose grid every load asks for is not one to push out, whether or not its meshes are drawn. */
  private async read(key: string, withMeshes: boolean): Promise<FormResult | undefined> {
    const db = await this.db();
    if (!db) return undefined;
    return new Promise((resolve) => {
      try {
        const tx = db.transaction(withMeshes ? [this.storeName, MESHES, USES] : [this.storeName, USES], 'readwrite');
        tx.onabort = () => resolve(undefined);
        const entry = tx.objectStore(this.storeName).get(key);
        const meshes = withMeshes ? tx.objectStore(MESHES).get(key) : undefined;
        const use = tx.objectStore(USES).get(key);
        // Requests answer in the order they were made: this is the last.
        use.onsuccess = () => {
          const res = entry.result as FormResult | undefined;
          if (!res) return resolve(undefined);
          const { meshesGone, ...rest } = res;
          // An entry that says it has meshes and has none is a miss: the workers make them again.
          if (meshes && meshesGone && !meshes.result) return resolve(undefined);
          const whole: FormResult = meshes && meshesGone ? { ...rest, meshes: meshes.result as unknown } : res;
          const bytes = (use.result as FormUse | undefined)?.bytes ?? formBytes(whole);
          tx.objectStore(USES).put({ at: this.now(), bytes } satisfies FormUse, key);
          this.bytesRead += formBytes(whole);
          resolve(restoreFormResult(whole));
        };
        entry.onerror = use.onerror = () => resolve(undefined);
        if (meshes) meshes.onerror = () => resolve(undefined);
      } catch {
        resolve(undefined);
      }
    });
  }

  async get(key: string): Promise<FormResult | undefined> {
    if (!this.meshReader) return this.read(key, true);
    const light = await this.read(key, false);
    if (!light?.meshesGone) return light;
    const meshes = await this.meshReader({ db: this.dbName, version: FORMS_DB_VERSION, store: MESHES, key });
    if (!meshes) return this.read(key, true);
    const { meshesGone: _gone, ...rest } = light;
    const whole: FormResult = { ...rest, meshes };
    this.bytesRead += formBytes(whole) - rest.grid.cells.length;
    return whole;
  }

  withoutMeshes(key: string): Promise<FormResult | undefined> {
    return this.read(key, false);
  }

  async set(key: string, res: FormResult): Promise<void> {
    // Now, not after the wait for the database: by then the page may have let go of the meshes.
    const { meshes: drawn, meshesGone: _gone, ...rest } = res;
    const bytes = formBytes(res);
    // Bigger than the whole cache: it would only push out everything else.
    if (bytes > this.maxBytes) return;
    const db = await this.db();
    if (!db) return;
    return new Promise((resolve) => {
      try {
        const tx = db.transaction([this.storeName, MESHES, USES], 'readwrite');
        tx.oncomplete = tx.onabort = tx.onerror = () => resolve();
        const forms = tx.objectStore(this.storeName);
        const meshes = tx.objectStore(MESHES);
        const uses = tx.objectStore(USES);
        forms.put(drawn ? { ...rest, meshesGone: true } : rest, key);
        if (drawn) meshes.put(drawn, key);
        else meshes.delete(key);
        uses.put({ at: this.now(), bytes } satisfies FormUse, key);
        // In this transaction: another tab may be writing, and what it wrote counts.
        const keys = uses.getAllKeys();
        const all = uses.getAll();
        all.onsuccess = () => {
          const entries = (all.result as FormUse[]).map((use, i) => ({ key: keys.result[i] as string, ...use })).sort((a, b) => a.at - b.at);
          let total = entries.reduce((n, e) => n + e.bytes, 0);
          let left = entries.length;
          for (const e of entries) {
            if (total <= this.maxBytes && left <= this.maxEntries) break;
            if (e.key === key) continue;
            forms.delete(e.key);
            meshes.delete(e.key);
            uses.delete(e.key);
            total -= e.bytes;
            left--;
          }
        };
      } catch {
        resolve();
      }
    });
  }

  async clear(): Promise<void> {
    const db = await this.db();
    if (!db) return;
    return new Promise((resolve) => {
      try {
        const tx = db.transaction([this.storeName, MESHES, USES], 'readwrite');
        tx.oncomplete = tx.onabort = tx.onerror = () => resolve();
        tx.objectStore(this.storeName).clear();
        tx.objectStore(MESHES).clear();
        tx.objectStore(USES).clear();
      } catch {
        resolve();
      }
    });
  }
}

export class WorkerRunner implements FormRunner {
  private idle: Worker[] = [];
  private queue: Array<{ id: number; req: FormRequest; key: string }> = [];
  private waiting = new Map<number, { ok: (r: FormResult) => void; fail: (e: Error) => void; key: string }>();
  private next = 1;
  /** Least recently used first. */
  private memory = new Map<string, { result: FormResult; bytes: number }>();
  /** How much `memory` holds. */
  bytes = 0;
  private inflight = new Map<string, Promise<FormResult>>();
  /** Reads of meshes: they go before any program, which may take seconds while someone is looking at a stand-in. */
  private reads: Array<{ id: number; read: MeshRead }> = [];
  private reading = new Map<number, (meshes: FormMeshes | undefined) => void>();
  /** Figures to dress (T290): after the reads, before the programs, so that a change of clothes is seen at once. */
  private dresses: Array<{ id: number; dress: DressRequest }> = [];
  private dressing = new Map<number, { ok: (m: DressedMeshes) => void; fail: (e: Error) => void }>();
  private dressedInflight = new Map<string, Promise<DressedMeshes>>();
  /** Dressed figures, least recently used first, and how much they hold. */
  private dressed = new Map<string, { meshes: DressedMeshes; bytes: number }>();
  dressedBytes = 0;
  readonly store: FormStore;
  /** The workers alive, and what each is doing now with its watchdog (T296: a worker that stops fails only what it was doing). */
  private workers = new Map<Worker, { job?: number; watchdog?: ReturnType<typeof setTimeout> }>();
  private makeWorker?: () => Worker;
  /** Workers made so far, the first ones and those that took the place of one that stopped: past `maxWorkers` none is made again. */
  private made = 0;
  private maxWorkers = 0;
  /** One quad a face as before the faces were fused (T523): only with `?nonfuse` in the page's address, to compare. */
  private flat = typeof location !== 'undefined' && typeof document !== 'undefined' && !facesFused(location.search);

  constructor(
    n = Math.max(1, Math.min(4, (typeof navigator !== 'undefined' ? navigator.hardwareConcurrency || 4 : 4) - 1)),
    store?: FormStore,
    workerFactory?: () => Worker,
    private maxBytes = FORM_MEMORY_BYTES,
    private maxEntries = FORM_ENTRIES,
    private watchdogMs = FORM_WATCHDOG_MS,
  ) {
    const onDisk = typeof indexedDB !== 'undefined' && (typeof location === 'undefined' || keepsFormsHere(location));
    this.store = store ?? (onDisk ? new IdbFormStore() : new MemoryFormStore());
    if (typeof Worker !== 'undefined' || workerFactory) {
      if (n > 0 && this.store instanceof IdbFormStore) this.store.meshReader = (read) => this.readInWorker(read);
      this.makeWorker = workerFactory ?? (() => new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' }));
      this.maxWorkers = n + RESPAWNS;
      for (let i = 0; i < n; i++) this.addWorker();
    }
  }

  /** Workers that took the place of one that stopped, at most (T296): a worker that cannot even start does not loop. */
  get respawned(): number {
    return Math.max(0, this.made - (this.maxWorkers - RESPAWNS));
  }

  /** One worker more in the pool, listening: one of the first, or one in the place of a worker that stopped. */
  private addWorker(): void {
    if (!this.makeWorker || this.made >= this.maxWorkers) return;
    let w: Worker;
    try {
      w = this.makeWorker();
    } catch {
      this.made = this.maxWorkers;
      return;
    }
    this.made++;
    this.workers.set(w, {});
    w.onmessage = (ev: MessageEvent<WorkerAnswer | MeshAnswer | DressAnswer>) => {
      const state = this.workers.get(w);
      // A worker given up (it did not answer in time) says nothing any more.
      if (!state) return;
      clearTimeout(state.watchdog);
      this.workers.set(w, {});
      const a = ev.data;
      const p = this.waiting.get(a.id);
      this.waiting.delete(a.id);
      if ('dressed' in a) {
        const d = this.dressing.get(a.id);
        this.dressing.delete(a.id);
        if (d && a.ok) d.ok(a.meshes);
        else if (d && !a.ok) d.fail(new Error(a.error));
      } else if ('read' in a) {
        this.reading.get(a.id)?.(a.meshes);
        this.reading.delete(a.id);
      } else if (p) {
        if (a.ok) {
          if (a.finished) this.keep(p.key, a.result);
          p.ok(a.result);
        } else {
          p.fail(new Error(a.error));
        }
      }
      this.idle.push(w);
      this.pump();
    };
    w.onerror = (err: ErrorEvent) => this.lose(w, `il worker si è fermato${err?.message ? `: ${err.message}` : ''}`);
    this.idle.push(w);
  }

  /**
   * A worker that stopped (an error out of its program: out of memory, a stack) or did not answer in time (T296): only what it was doing fails,
   * the jobs of the others and those in the queue go on, and another worker takes its place. With none left, what waits fails.
   */
  private lose(w: Worker, why: string): void {
    const state = this.workers.get(w);
    if (!state) return;
    clearTimeout(state.watchdog);
    this.workers.delete(w);
    this.idle = this.idle.filter((x) => x !== w);
    try {
      w.terminate();
    } catch {
      /* it is gone anyway */
    }
    if (state.job !== undefined) {
      const p = this.waiting.get(state.job);
      this.waiting.delete(state.job);
      p?.fail(new Error(why));
      const r = this.reading.get(state.job);
      this.reading.delete(state.job);
      r?.(undefined);
      const d = this.dressing.get(state.job);
      this.dressing.delete(state.job);
      d?.fail(new Error(why));
    }
    this.addWorker();
    if (!this.workers.size) {
      for (const p of this.waiting.values()) p.fail(new Error(`${why}; nessun worker rimasto`));
      this.waiting.clear();
      this.queue = [];
      for (const r of this.reading.values()) r(undefined);
      this.reading.clear();
      this.reads = [];
      for (const d of this.dressing.values()) d.fail(new Error(why + '; nessun worker rimasto'));
      this.dressing.clear();
      this.dresses = [];
    }
    this.pump();
  }

  /** Jobs waiting or running (the HUD may show it). */
  get busy(): number {
    return this.queue.length + this.waiting.size + this.reading.size + this.dressing.size;
  }

  /**
   * A figure in what it wears (T290, ADR-0180), under `key` (the caller's: the bare form and the things): from memory if it is there,
   * else made by a worker (here, without workers). The request's grid is copied for the worker, never taken from whoever holds it.
   */
  dress(key: string, req: DressRequest): Promise<DressedMeshes> {
    const hit = this.dressed.get(key);
    if (hit) {
      this.dressed.delete(key);
      this.dressed.set(key, hit);
      return Promise.resolve(hit.meshes);
    }
    const existing = this.dressedInflight.get(key);
    if (existing) return existing;
    const made = (async () => {
      if (!this.makeWorker) return dressMeshes(req);
      if (!this.workers.size) throw new Error('nessun worker rimasto');
      const grid = { X: req.grid.X, Y: req.grid.Y, Z: req.grid.Z, cells: new Uint8Array(req.grid.cells), alphabet: [...req.grid.alphabet] };
      return new Promise<DressedMeshes>((ok, fail) => {
        const id = this.next++;
        this.dressing.set(id, { ok, fail });
        this.dresses.push({ id, dress: { ...req, grid } });
        this.pump();
      });
    })()
      .then((meshes) => {
        this.keepDressed(key, meshes);
        return meshes;
      })
      .finally(() => this.dressedInflight.delete(key));
    this.dressedInflight.set(key, made);
    return made;
  }

  /** Within its limit, least recently used out first (the geometries already made have their own hold on the arrays). */
  private keepDressed(key: string, meshes: DressedMeshes): void {
    const bytes = meshesBytes(meshes);
    const old = this.dressed.get(key);
    if (old) this.dressedBytes -= old.bytes;
    this.dressed.delete(key);
    this.dressed.set(key, { meshes, bytes });
    this.dressedBytes += bytes;
    for (const [k, e] of this.dressed) {
      if (this.dressed.size <= 1 || this.dressedBytes <= DRESSED_MEMORY_BYTES) break;
      this.dressed.delete(k);
      this.dressedBytes -= e.bytes;
    }
  }

  private readInWorker(read: MeshRead): Promise<FormMeshes | undefined> {
    // No worker left (T296): the store reads them itself.
    if (this.makeWorker && !this.workers.size) return Promise.resolve(undefined);
    return new Promise((done) => {
      const id = this.next++;
      this.reading.set(id, done);
      this.reads.push({ id, read });
      this.pump();
    });
  }

  /** Number of forms in the in-memory cache. */
  get cachedCount(): number {
    return this.memory.size;
  }

  has(key: string): boolean {
    return this.memory.has(key);
  }

  getCached(key: string): FormResult | undefined {
    return this.memory.get(key)?.result;
  }

  async clear(): Promise<void> {
    this.memory.clear();
    this.bytes = 0;
    await this.store.clear();
  }

  run(req: FormRequest): Promise<FormResult> {
    const key = formCacheKey(req);

    // 1. In-memory cache hit (synchronously resolved)
    const memHit = this.memory.get(key);
    if (memHit) {
      this.memory.delete(key);
      this.memory.set(key, memHit);
      return Promise.resolve(memHit.result);
    }

    // 2. In-flight deduplication: return existing job if already calculating
    const existing = this.inflight.get(key);
    if (existing) return existing;

    const promise = (async () => {
      // 3. Persistent store (IndexedDB) hit
      const dbHit = await this.store.get(key);
      // A store that holds the very objects of this page (MemoryFormStore) may have one whose meshes are gone: that is a miss.
      if (dbHit && !dbHit.meshesGone) {
        this.remember(key, dbHit);
        return dbHit;
      }

      // 4. Headless fallback if no workers were constructed
      if (this.idle.length === 0 && typeof Worker === 'undefined') {
        const { model: _compiled, finished, ...res } = runForm(req);
        if (finished) this.keep(key, res);
        return res;
      }

      // 5. Worker execution; with every worker stopped (T296), nothing would ever answer.
      if (this.makeWorker && !this.workers.size) throw new Error('nessun worker rimasto');
      return new Promise<FormResult>((ok, fail) => {
        const id = this.next++;
        this.waiting.set(id, { ok, fail, key });
        this.queue.push({ id, req, key });
        this.pump();
      });
    })().finally(() => {
      this.inflight.delete(key);
    });

    this.inflight.set(key, promise);
    return promise;
  }

  /**
   * What the kernel wants of a form, and the meshes only if they are here already: `Form.remake` asks for them when something draws it (ADR-0108, T212).
   * Not kept in `memory`, which is the limit on meshes: the `Form` holds it.
   */
  withoutMeshes(req: FormRequest): Promise<FormResult> {
    const key = formCacheKey(req);
    if (!this.store.withoutMeshes || this.memory.has(key) || this.inflight.has(key)) return this.run(req);
    return this.store.withoutMeshes(key).then((hit) => hit ?? this.run(req));
  }

  /** Only what has finished: a half model goes to who asked and stops there, as in InlineRunner (ADR-0108). */
  private keep(key: string, result: FormResult): void {
    this.remember(key, result);
    void this.store.set(key, result);
  }

  /**
   * Within the limit, least recently used out first, the last one always in: who asked is about to draw it. What goes out must really go, and a `Form`
   * of the kernel holds this same object: so it loses its meshes here, and the grid, which the kernel needs and which weighs little, stays
   * (`geoOf` asks for them again). The geometries already made have their own hold on the arrays.
   */
  private remember(key: string, result: FormResult): void {
    const old = this.memory.get(key);
    if (old) this.bytes -= old.bytes;
    this.memory.delete(key);
    const bytes = formBytes(result);
    this.memory.set(key, { result, bytes });
    this.bytes += bytes;
    for (const [k, e] of this.memory) {
      if (this.memory.size <= 1 || (this.bytes <= this.maxBytes && this.memory.size <= this.maxEntries)) break;
      this.memory.delete(k);
      this.bytes -= e.bytes;
      if (e.result.meshes) {
        e.result.meshes = undefined;
        e.result.meshesGone = true;
      }
    }
  }

  private pump(): void {
    while (this.idle.length && this.reads.length) this.post(this.idle.pop()!, this.reads.shift()!);
    while (this.idle.length && this.dresses.length) {
      const job = this.dresses.shift()!;
      this.post(this.idle.pop()!, job, [job.dress.grid.cells.buffer]);
    }
    while (this.idle.length && this.queue.length) {
      const job = this.queue.shift()!;
      this.post(this.idle.pop()!, { id: job.id, req: job.req, ...(this.flat ? { flat: true } : {}) });
    }
  }

  /** A job (or a read) to a worker, which has `watchdogMs` to answer: a program stops itself well before (`MAX_FORM_TIME`), a worker that hangs does not. */
  private post(w: Worker, msg: FormJob | { id: number; read: MeshRead } | { id: number; dress: DressRequest }, transfer: Transferable[] = []): void {
    // A complex with its interior has longer (`COMPLEX_WATCH`): it is the one job that takes minutes without being stuck.
    const long = 'req' in msg && !!msg.req.complex && !!msg.req.interior;
    const watchdog = setTimeout(() => this.lose(w, 'il worker non risponde'), this.watchdogMs * (long ? COMPLEX_WATCH : 1));
    (watchdog as { unref?: () => void }).unref?.();
    this.workers.set(w, { job: msg.id, watchdog });
    w.postMessage(msg, transfer);
  }
}
