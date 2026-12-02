// The cove of the tests of the dive (T481): a place of the true relief (the Pirates' archipelago) with land on its west and the sea east of
// it five tiles over its bed (the records of its water, as the flow writes them), a chest lying on the bed; the wanderer put in it, alone or
// in a multiplayer game with a thin client (Anna) and another wanderer (Bruno). No call to the models.

import { expect } from 'vitest';
import { Kernel, type Chunk } from '../src/kernel/kernel';
import { bundledFiles } from '../src/kernel/bundle';
import { memoryStore } from '../src/kernel/repo';
import { MockAiModels } from '../src/kernel/ai/mock';
import { SessionServer } from '../src/session/server';
import { SessionClient } from '../src/session/client';
import { ThinClient } from '../src/session/thin';
import { fakeLink, type ClientMsg } from '../src/session/protocol';

/** The seed's files in a true-relief archipelago (the Pirates' nature), alone or in a multiplayer game. */
export function trueRelief(many = false): Record<string, string> {
  const files = { ...bundledFiles };
  const cfg = JSON.parse(files['universe.json']!);
  cfg.nature = { ...(cfg.nature ?? {}), geography: 'archipelago', relief: 'true' };
  if (many) cfg.game = { mode: 'multiplayer', death: 3 };
  files['universe.json'] = JSON.stringify(cfg, null, 2);
  return files;
}

/** How deep (levels) the cove's sea is over its bed. */
export const COVE_DEPTH = 20;

/**
 * A cove in a place: land on its west eight columns, the sea east of it `COVE_DEPTH` levels over its bed (the records of its water, as the
 * flow writes them), and a chest lying on the bed (`where: 'underwater'`, T480). The chest's id.
 */
export function cove(k: Kernel, ch: Chunk): number {
  const S = k.config.chunkSize;
  ch.draft = Array.from({ length: S * S }, (_, i) => (i % S < 8 ? 'g' : 'o')).join('');
  const sea = k.seaLevel;
  const water: Record<string, [number, number]> = {};
  for (let i = 0; i < S * S; i++) if (i % S >= 8) water[i] = [sea - COVE_DEPTH, COVE_DEPTH];
  const plan = {
    place: { name: 'Cala del Relitto', description: 'acqua chiara su un vecchio fondo' },
    layout: 'village',
    objects: [{ module: 'obj.chest', where: 'underwater' as const }],
    ground: [],
    fresh: [],
    runes: [],
    structures: [],
    swim: true,
    water,
  };
  (k as unknown as { applyPlan: (c: Chunk, p: typeof plan) => void }).applyPlan(ch, plan);
  (k as unknown as { groundVersion: number }).groundVersion++;
  k.tick(1 / 60);
  const inCove = (id: number) => {
    const p = k.ecs.get(id, 'pos');
    return Math.floor(p.x / S) === ch.cx && Math.floor(p.y / S) === ch.cy && Math.floor(p.x) - ch.cx * S >= 9;
  };
  const chest = k.ecs.query('module', 'pos').find((id) => k.ecs.get(id, 'module').id === 'obj.chest' && k.ecs.has(id, 'below') && inCove(id));
  expect(chest, 'a chest on the bed of the cove').toBeDefined();
  return chest!;
}

/** Puts the wanderer acting at a point of the carpet, on the ground there. */
export function standAt(k: Kernel, x: number, y: number) {
  const p = k.wandererPos();
  Object.assign(k.carpet()!, { ox: x - p.x, oy: y - p.y });
  delete p.z;
}

export const run = (k: Kernel, s: number) => {
  for (let i = 0; i < s * 60; i++) k.tick(1 / 60);
};

/** Where beside a thing the wanderer swims: a tile of the sea a tile or two west or east of it, its row. */
export function besideOf(k: Kernel, id: number): { x: number; y: number } {
  const p = k.ecs.get(id, 'pos');
  for (const dx of [-1, 1, -2, 2]) {
    const x = Math.floor(p.x) + dx + 0.5, y = Math.floor(p.y) + 0.5;
    if (k.isClearWater(k.tileAt(Math.floor(x), Math.floor(y)))) return { x, y };
  }
  throw new Error('no sea beside the chest');
}

/** A world alone with the cove in its first place, the carpet still. */
export async function alone(): Promise<{ k: Kernel; chest: number }> {
  const k = await Kernel.boot({ files: trueRelief(), store: memoryStore(), ai: new MockAiModels() });
  k.tick(1 / 60);
  k.carpet()!.active = false;
  const chest = cove(k, [...k.chunks.values()][0]!);
  return { k, chest };
}

/**
 * A multiplayer world with the cove in the place of the start: Anna on a thin client, swimming beside the chest on the server and in the mirror;
 * Bruno at the shore beside her, on the server only. `ask` sends a message of Anna's and runs the frames that carry it and its answer.
 */
export async function many() {
  const k = await Kernel.boot({ files: trueRelief(true), store: memoryStore(), ai: new MockAiModels() });
  const server = new SessionServer(k);
  const sent: ClientMsg[] = [];
  const link = (id: string, name: string, log = false) => {
    const { server: s, client: c } = fakeLink();
    if (log) {
      const send = c.send.bind(c);
      c.send = (m) => {
        sent.push(m as ClientMsg);
        send(m);
      };
    }
    server.connect(s);
    return { session: new SessionClient(c, { id, name }), c };
  };
  const { session: anna, c } = link('anna', 'Anna', true);
  await anna.ready;
  const { session: bruno } = link('bruno', 'Bruno');
  await bruno.ready;
  const mirror = await Kernel.boot({ files: anna.files, store: memoryStore(), ai: new MockAiModels(), mirror: true });
  const thin = new ThinClient(mirror, anna);
  const frames = (n: number) => {
    for (let i = 0; i < n; i++) {
      mirror.tick(1 / 60);
      thin.frame(1 / 60);
      server.tick(1 / 60);
    }
  };
  const ask = (m: Parameters<SessionClient['act']>[0]) => {
    const p = anna.act(m);
    frames(3);
    return p;
  };
  // The places around the start planned on the server first: a plan that came later would make the cove again as the Council said.
  const planned = () => [...k.chunks.values()].filter((ch) => ch.stage === 'planned' && ch.plan && Math.abs(ch.cx) <= 1 && Math.abs(ch.cy) <= 1);
  for (let i = 0; i < 300 && planned().length < 9; i++) {
    frames(1);
    await new Promise((r) => setTimeout(r, 20));
  }
  const chest = cove(k, k.chunks.get('0,0')!);
  const at = besideOf(k, chest);
  k.as('anna', () => {
    const p = k.wandererPos();
    Object.assign(k.carpet()!, { ox: at.x - p.x, oy: at.y - p.y });
  });
  k.as('bruno', () => {
    const p = k.wandererPos();
    Object.assign(k.carpet()!, { ox: at.x - 2 - p.x, oy: at.y - p.y });
  });
  mirror.carpet()!.active = false;
  for (let i = 0; i < 40 && !mirror.isClearWater(mirror.tileAt(Math.floor(at.x), Math.floor(at.y))); i++) {
    frames(3);
    await new Promise((r) => setTimeout(r, 10));
  }
  standAt(mirror, at.x, at.y);
  frames(6);
  /** What the server last told Bruno of Anna, as the wire carries it. */
  const toldBruno = () => {
    const clients = (server as unknown as { clients: Map<string, { id: string; others: Map<string, string> }> }).clients;
    const told = [...clients.values()].find((x) => x.id === 'bruno')?.others.get('anna');
    return told ? JSON.parse(told) : undefined;
  };
  return { k, server, anna, bruno, mirror, thin, c, sent, frames, ask, chest, at, col: Math.floor(at.x), row: Math.floor(at.y), toldBruno };
}
