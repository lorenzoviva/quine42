// Place records live outside the text snapshot of the universe: the Cartographer's plan of every place,
// so a place is generated once and revisited for free (maps/ in the universe repository, or IndexedDB).

import type { ChunkPlan } from './agents/cartography';

export interface ChunkRecord {
  plan: ChunkPlan;
}

export interface ChunkStore {
  load(key: string): Promise<ChunkRecord | undefined>;
  save(key: string, record: ChunkRecord): Promise<void>;
  clear(): Promise<void>;
  /** Every key with a record, where the store can say it (T704: the land a universe of before has seen); undefined where it cannot. */
  keys?(): Promise<string[] | undefined>;
}

export class MemoryChunks implements ChunkStore {
  private m = new Map<string, ChunkRecord>();
  async load(key: string): Promise<ChunkRecord | undefined> {
    return this.m.get(key);
  }
  async save(key: string, record: ChunkRecord): Promise<void> {
    this.m.set(key, record);
  }
  async clear(): Promise<void> {
    this.m.clear();
  }
  async keys(): Promise<string[]> {
    return [...this.m.keys()];
  }
}

/**
 * The plans of a universe that may be read-only (T312): while `sealed` says so, a new plan stays in memory, for this session,
 * and never reaches the store; what the store has is read as always.
 */
export class SealedChunks implements ChunkStore {
  // A map, not a store: no await more than the store's own, so the planning of the places keeps its rhythm.
  private kept = new Map<string, ChunkRecord>();
  constructor(
    private store: ChunkStore,
    private sealed: () => boolean,
    /** Told of every plan kept, here or in the store (T785: the places written, for `world.places`). */
    private onSave?: (key: string, record: ChunkRecord) => void,
  ) {}
  load(key: string): Promise<ChunkRecord | undefined> {
    const r = this.kept.get(key);
    return r ? Promise.resolve(r) : this.store.load(key);
  }
  save(key: string, record: ChunkRecord): Promise<void> {
    this.onSave?.(key, record);
    if (!this.sealed()) return this.store.save(key, record);
    this.kept.set(key, record);
    return Promise.resolve();
  }
  clear(): Promise<void> {
    this.kept.clear();
    return this.store.clear();
  }
  async keys(): Promise<string[] | undefined> {
    const own = this.store.keys ? await this.store.keys() : undefined;
    return own && [...new Set([...own, ...this.kept.keys()])];
  }
}

// --- IndexedDB (browser, without the universe server) ---------------------------------------------

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open('rune', 1);
    req.onupgradeneeded = () => {
      req.result.createObjectStore('chunks');
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

function tx<T>(db: IDBDatabase, store: string, mode: IDBTransactionMode, fn: (s: IDBObjectStore) => IDBRequest): Promise<T> {
  return new Promise((resolve, reject) => {
    const req = fn(db.transaction(store, mode).objectStore(store));
    req.onsuccess = () => resolve(req.result as T);
    req.onerror = () => reject(req.error);
  });
}

export class IdbChunks implements ChunkStore {
  private db = openDb();
  async load(key: string): Promise<ChunkRecord | undefined> {
    return tx<ChunkRecord | undefined>(await this.db, 'chunks', 'readonly', (s) => s.get(key)).catch(() => undefined);
  }
  async save(key: string, record: ChunkRecord): Promise<void> {
    await tx(await this.db, 'chunks', 'readwrite', (s) => s.put(record, key)).catch(() => undefined);
  }
  async clear(): Promise<void> {
    await tx(await this.db, 'chunks', 'readwrite', (s) => s.clear()).catch(() => undefined);
  }
  async keys(): Promise<string[] | undefined> {
    const got = await tx<IDBValidKey[]>(await this.db, 'chunks', 'readonly', (s) => s.getAllKeys()).catch(() => undefined);
    return got?.map(String);
  }
}
