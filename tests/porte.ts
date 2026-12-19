// The real doors in a multiplayer game (T726, ADR-0393): a complex of aurora far from the start on a session server, two wanderers each with a
// client of their own near its shop. Used by `porte-molti.test.ts` and by the suite of the vulnerabilities (`sicurezza/porte.test.ts`, V-059).

import { expect } from 'vitest';
import { bundledFiles } from '../src/kernel/bundle';
import { Kernel } from '../src/kernel/kernel';
import { MemoryChunks } from '../src/kernel/chunks';
import { memoryStore } from '../src/kernel/repo';
import { BODY_R } from '../src/kernel/forms';
import { SessionServer } from '../src/session/server';
import type { ThinClient } from '../src/session/thin';
import type { FileMap } from '../src/kernel/types';
import { run, thin } from './fleet';
import { asVillage, bootComposing, DT } from './world';

export const withComplexes = (): FileMap => {
  const cfg = JSON.parse(bundledFiles['universe.json']);
  return { ...bundledFiles, 'universe.json': JSON.stringify({ ...cfg, complexes: true, ai: { ...cfg.ai, maxModels: 0 }, game: { mode: 'multiplayer', death: 3 } }, null, 2) + '\n' };
};

export type Spot = { key: string; open: boolean; x: number; y: number; nx: number; ny: number; floor: number };
export const spotsOf = (k: Kernel, sid: number): Spot[] => {
  const kk = k as unknown as { solidOwners: Map<number, unknown>; doorSpotsOf(s: unknown): Spot[] };
  return kk.doorSpotsOf(kk.solidOwners.get(sid));
};

/** A complex of aurora far from the start on the server, two wanderers each with a client near its shop, the complex's form in every mirror. */
export async function doorsCrowd() {
  Kernel.COMPLEX_CHANCE = 1;
  Kernel.COMPLEX_BLOCKS = 0;
  const key = '20,24';
  const k = await bootComposing({ files: withComplexes(), store: memoryStore(), chunks: new MemoryChunks() }, [key], asVillage);
  expect(await k.planAhead(20, 24)).toBe('nuovo');
  const sid = k.ecs.query('structure', 'form').find((id) => k.ecs.get(id, 'chunk').key === key)!;
  const fc = k.ecs.get(sid, 'form');
  const f = await k.forms.settled(fc.model, fc.seed, fc.tint, 600_000);
  expect(f?.result?.doors?.length).toBeGreaterThan(2);
  k.tick(DT);
  const index = f!.result!.doors!.findIndex((d) => d.type === 'shop');
  const sp = spotsOf(k, sid)[index];
  const server = new SessionServer(k);
  const anna = await thin(server, 'anna', 'Anna');
  const bruno = await thin(server, 'bruno', 'Bruno');
  const all: ThinClient[] = [anna, bruno];
  /** Where a body stands a little away from the door, on one side of it (the free one, as the server sees it). */
  const side = (d: number) => [1, -1].map((s) => ({ s, x: sp.x + sp.nx * s * d, y: sp.y + sp.ny * s * d })).filter((q) => k.free(q.x, q.y, BODY_R, k.floorAt(q.x, q.y, sp.floor)));
  const put = (id: string, x: number, y: number) => {
    k.as(id, () => {
      const p = k.wandererPos();
      delete p.z;
      Object.assign(k.carpet()!, { ox: x - p.x, oy: y - p.y, active: false });
    });
    k.tick(DT);
    k.bus.emit('wanderer:pushed', { id });
  };
  /** A client's own wanderer faces the door (their mirror's facing, as their keys would turn them). */
  const face = (c: ThinClient, from: { x: number; y: number }) => {
    const fx = sp.x - from.x, fy = sp.y - from.y;
    c.k.wandererComp().facing = Math.abs(fx) > Math.abs(fy) ? (fx > 0 ? 'right' : 'left') : fy > 0 ? 'down' : 'up';
  };
  // A finished building has no `structure` in a mirror (the server sends it only for one under way): its form says which it is.
  const complexIn = (c: ThinClient) => c.k.ecs.query('form', 'pos').find((e) => c.k.ecs.get(e, 'form').model === fc.model)!;
  const ends = side(0.9);
  expect(ends.length).toBeGreaterThan(0);
  put('anna', ends[0].x, ends[0].y);
  // Bruno a few steps back, out of the way.
  const far = side(3)[0] ?? side(1.6)[0] ?? ends[0];
  put('bruno', far.x + 0.01, far.y + 0.01);
  run(server, all, 20);
  for (const c of all) {
    const e = complexIn(c);
    expect(e, c.k.wanderer().id).toBeDefined();
    const ff = c.k.ecs.get(e, 'form');
    await c.k.forms.settled(ff.model, ff.seed, ff.tint, 600_000);
  }
  run(server, all, 4);
  return { k, server, anna, bruno, all, sid, sp, index, ends, put, face, complexIn };
}

