// The runes on the ground in a match of many (T604): a rune has no `pos`, its tile is where it is; the server sends those in sight with the
// middle of their tile and, of the component, only what a client draws and picks up (token, tile, source: never its origin nor who wrote it,
// rule 8f, ADR-0109); the thin client mirrors them as alone, without `pos`, so its renderer draws them and E picks them up.

import { describe, expect, it } from 'vitest';
import { Kernel } from '../src/kernel/kernel';
import { bundledFiles } from '../src/kernel/bundle';
import { memoryStore } from '../src/kernel/repo';
import { MockAiModels } from '../src/kernel/ai/mock';
import { fakeLink, readRune } from '../src/session/protocol';
import { SessionServer } from '../src/session/server';
import { SessionClient } from '../src/session/client';
import { ThinClient } from '../src/session/thin';
import type { FileMap } from '../src/kernel/types';
import type { RuneComp } from '../src/kernel/runes';

const DT = 1 / 60;

function files(): FileMap {
  const cfg = JSON.parse(bundledFiles['universe.json']!);
  return { ...bundledFiles, 'universe.json': JSON.stringify({ ...cfg, game: { mode: 'multiplayer', death: 3 } }, null, 2) + '\n' };
}

async function boot(): Promise<Kernel> {
  const k = await Kernel.boot({ files: files(), store: memoryStore(), ai: new MockAiModels() });
  for (let i = 0; i < 120 && k.chunks.get('0,0')?.stage !== 'planned'; i++) {
    k.tick(DT);
    await new Promise((r) => setTimeout(r, 15));
  }
  k.tick(DT);
  return k;
}

/** The runes of a kernel within `r` of a point, as `token@col,row:source`. */
function runesNear(k: Kernel, at: { x: number; y: number }, r: number): string[] {
  return k.ecs
    .query('rune')
    .map((id) => k.ecs.get(id, 'rune') as RuneComp)
    .filter((u) => Math.hypot(u.col + 0.5 - at.x, u.row + 0.5 - at.y) <= r)
    .map((u) => `${u.token}@${u.col},${u.row}:${u.source}`)
    .sort();
}

describe('le rune per terra in molti (T604)', () => {
  it('readRune legge solo una runa: token, casella intera, sorgente nota; il resto resta fuori', () => {
    expect(readRune({ token: 'x', col: 3, row: -2, source: 'gen', origin: '0,0#r1', by: 'anna' })).toEqual({ token: 'x', col: 3, row: -2, source: 'gen' });
    expect(readRune({ token: 'x', col: 1.5, row: 0, source: 'gen' })).toBeUndefined();
    expect(readRune({ token: '', col: 1, row: 0, source: 'gen' })).toBeUndefined();
    expect(readRune({ token: 'x', col: 1, row: 0, source: 'altro' })).toBeUndefined();
    expect(readRune({ token: 'x'.repeat(65), col: 1, row: 0, source: 'player' })).toBeUndefined();
    expect(readRune(null)).toBeUndefined();
    expect(readRune('x')).toBeUndefined();
  });

  it('il client sottile riceve e vede le rune per terra del server, generate e scritte, e le raccoglie', async () => {
    const k = await boot();
    const server = new SessionServer(k);
    const { server: s, client: c } = fakeLink();
    server.connect(s);
    const session = new SessionClient(c, { id: 'anna' });
    await session.ready;
    const mirror = await Kernel.boot({ files: session.files, store: memoryStore(), ai: new MockAiModels(), mirror: true });
    const thin = new ThinClient(mirror, session);
    const at = k.wandererAt('anna')!;
    const step = async (n: number) => {
      for (let i = 0; i < n; i++) {
        thin.k.tick(DT);
        thin.frame(DT);
        server.tick(DT);
        if (i % 10 === 0) await new Promise((r) => setTimeout(r, 5));
      }
    };
    // A rune the world wrote, beside the wanderer, and one the wanderer writes in front of them (both, whatever the place has).
    const col = Math.floor(at.x) + 1, row = Math.floor(at.y);
    k.ecs.spawn({ rune: { token: 'local', col, row, source: 'gen', origin: '0,0#rprova' } satisfies RuneComp });
    const written = k.as('anna', () => {
      k.give('rune:x', 1);
      return k.inscribe(['x']);
    });
    expect(written).toBe(true);
    await step(60);
    const seen = server.near - 2;
    const there = runesNear(k, at, seen);
    expect(there).toContain(`local@${col},${row}:gen`);
    expect(there.some((r) => r.startsWith('x@') && r.endsWith(':player'))).toBe(true);
    // The same runes, where the server has them; none of them has a `pos` in the mirror, as alone.
    expect(runesNear(mirror, at, seen)).toEqual(there);
    for (const id of mirror.ecs.query('rune')) expect(mirror.ecs.has(id, 'pos')).toBe(false);
    // The renderer and the cover read their tiles.
    expect(mirror.runeTiles.has(`${col},${row}`)).toBe(true);
    // What went on the wire of a rune: the token, the tile and the source; never its origin nor who wrote it.
    const wire = [...session.entities.values()].filter((e) => e.c && 'rune' in e.c);
    expect(wire.length).toBe(runesNear(k, at, server.near).length);
    for (const e of wire) {
      expect(Object.keys(e.c!.rune as object).sort()).toEqual(['col', 'row', 'source', 'token']);
      const r = e.c!.rune as { col: number; row: number };
      expect([e.x, e.y]).toEqual([r.col + 0.5, r.row + 0.5]);
    }
    // Picked up from the client, as with E: gone on the server and in the mirror, in the wanderer's hand.
    const local = mirror.ecs.query('rune').find((id) => mirror.ecs.get(id, 'rune').token === 'local')!;
    const picked = (thin as unknown as { perform(id: number, action: string): Promise<void> }).perform(local, 'raccogli');
    await step(30);
    await picked;
    expect(runesNear(k, at, seen)).not.toContain(`local@${col},${row}:gen`);
    expect(runesNear(mirror, at, seen)).not.toContain(`local@${col},${row}:gen`);
    expect(k.as('anna', () => k.phrase().tokens)).toContain('local');
  }, 180_000);
});
