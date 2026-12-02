// After a silence of the world the wanderer walked on by themselves (T658): the author stopped once put back, and the wanderer went on teleporting
// «as if the commands came late». Three causes, each with its test, offline: the steps still under way when the server corrected the client were
// walked from where the correction took them back (now a step says the last correction its client heard, `heard`, and one sent before the latest
// is not walked); silences in a row (the steps of a form) each gave a credit that capped the one before, so the steps of the first, read after
// the second, were cut (now the credit adds up); and the client compared where the server had them with where it was *now*, so a server some
// seconds behind put it back and then forward (now with the step the server had read, `ack`).

import { describe, expect, it } from 'vitest';
import { Kernel } from '../src/kernel/kernel';
import { bundledFiles } from '../src/kernel/bundle';
import { memoryStore } from '../src/kernel/repo';
import { MockAiModels } from '../src/kernel/ai/mock';
import type { ClientLink, ClientMsg, ServerLink, ServerMsg } from '../src/session/protocol';
import { SessionServer } from '../src/session/server';
import { SessionClient } from '../src/session/client';
import { ThinClient } from '../src/session/thin';

const DT = 1 / 60;

async function bootMany(): Promise<Kernel> {
  const cfg = JSON.parse(bundledFiles['universe.json']);
  const files = { ...bundledFiles, 'universe.json': JSON.stringify({ ...cfg, game: { mode: 'multiplayer', death: 3 } }, null, 2) };
  return Kernel.boot({ files, store: memoryStore(), ai: new MockAiModels() });
}

/**
 * A link whose client's messages wait until `deliver` (the channel of a world that is not listening), the server's arriving at once. What
 * crossed is JSON, as on the wire.
 */
function slowLink() {
  const toServer: Array<(m: unknown) => void> = [];
  const toClient: Array<(m: unknown) => void> = [];
  const held: unknown[] = [];
  const server: ServerLink = { send: (m: ServerMsg) => toClient.forEach((f) => f(JSON.parse(JSON.stringify(m)))), onMessage: (fn) => void toServer.push(fn as (m: unknown) => void), onClose: () => undefined, close: () => undefined };
  const client: ClientLink = { send: (m: ClientMsg) => void held.push(JSON.parse(JSON.stringify(m))), onMessage: (fn) => void toClient.push(fn as (m: unknown) => void), onClose: () => undefined, close: () => undefined };
  /** The first `n` messages waiting (all, if not said) reach the server. */
  const deliver = (n = held.length) => held.splice(0, n).forEach((m) => toServer.forEach((f) => f(m)));
  return { server, client, deliver, held };
}

async function settle(server: SessionServer, deliver: () => void) {
  for (let i = 0; i < 80; i++) {
    deliver();
    server.tick(DT);
    await new Promise((r) => setTimeout(r, 25));
    if ([...server.kernel.chunks.values()].every((c) => c.stage !== 'draft')) break;
  }
  for (let i = 0; i < 12; i++) server.tick(DT);
}

/** A run of free tiles toward east near the wanderer. */
function freeRun(k: Kernel, id: string, length: number): { x: number; y: number } {
  const at = k.wandererAt(id)!;
  for (let d = 0; d < 30; d++)
    for (const row of [Math.floor(at.y) + d, Math.floor(at.y) - d])
      for (let col = Math.floor(at.x) - 40; col < Math.floor(at.x) + 10; col++) {
        let ok = true;
        for (let i = 0; i <= length && ok; i++) ok = k.free(col + i + 0.5, row + 0.5, 0.35) && k.tileAt(col + i, row) !== undefined;
        if (ok) return { x: col + 0.5, y: row + 0.5 };
      }
  throw new Error('nessun tratto libero');
}

/** Anna on the server, at the start of a free run, her client's messages held until delivered. */
async function anna(length = 16) {
  const k = await bootMany();
  const server = new SessionServer(k);
  const link = slowLink();
  server.connect(link.server);
  const session = new SessionClient(link.client, { id: 'anna' });
  link.deliver();
  await session.ready;
  await settle(server, () => link.deliver());
  const start = freeRun(k, 'anna', length);
  k.as('anna', () => {
    const p = k.wandererPos();
    Object.assign(k.carpet()!, { ox: start.x - p.x, oy: start.y - p.y });
  });
  for (let i = 0; i < 40; i++) server.tick(DT);
  return { k, server, link, session, start };
}

describe('dopo un fermo il viandante fermo resta fermo (T658)', () => {
  it('i passi partiti prima che il client sentisse la correzione non si camminano: niente moto da solo', async () => {
    const { k, server, link, session, start } = await anna();
    const v = k.paceOf('anna') * 0.9;
    // Two seconds of walking east that the server reads all at once, without the credit of a silence: the burst lets half a second through.
    for (let i = 1; i <= 40; i++) session.move(start.x + (v * i) / 20, start.y);
    link.deliver();
    server.tick(DT);
    expect(session.corrections).toBe(1);
    const put = k.wandererAt('anna')!.x;
    expect(put).toBeLessThan(start.x + v * 2 - 1);
    // The player stops there. The world goes on for two seconds: nobody walks them anywhere.
    for (let i = 0; i < 120; i++) server.tick(DT);
    expect(k.wandererAt('anna')!.x).toBe(put);
    // Their next step, from where the correction put them, is walked.
    session.move(put + 0.2, start.y);
    link.deliver();
    server.tick(DT);
    expect(k.wandererAt('anna')!.x).toBeCloseTo(put + 0.2, 5);
    expect(session.corrections).toBe(1);
  });

  it('un client che non dice cosa ha sentito è letto come prima: i passi dopo la correzione si camminano da dove li ha messi', async () => {
    const { k, server, link, session, start } = await anna();
    const v = k.paceOf('anna') * 0.9;
    for (let i = 1; i <= 40; i++) link.client.send({ t: 'step', seq: i, x: start.x + (v * i) / 20, y: start.y });
    link.deliver();
    server.tick(DT);
    const first = k.wandererAt('anna')!.x;
    for (let i = 0; i < 60; i++) server.tick(DT);
    // What T658 found: the steps under way went on from the corrected place, cut by the burst at every tick (the old way, kept for such a client).
    expect(session.corrections).toBeGreaterThan(1);
    expect(first).toBeLessThan(start.x + v * 2);
  });

  it('due fermi di fila: i passi del primo, letti dopo il secondo, passano tutti', async () => {
    const { k, server, link, session, start } = await anna();
    const v = k.paceOf('anna') * 0.9;
    // The first silence (2 s): the host catches up five ticks, the client's steps of those seconds are still on their way.
    server.stalled(2 - 5 * DT);
    for (let i = 0; i < 5; i++) server.tick(DT);
    for (let i = 1; i <= 40; i++) session.move(start.x + (v * i) / 20, start.y);
    // The next step of the form holds the world again before a tick reads them: a short silence, whose credit capped the first one's.
    server.stalled(0.3);
    link.deliver();
    server.tick(DT);
    expect(session.corrections).toBe(0);
    expect(k.wandererAt('anna')!.x).toBeCloseTo(start.x + v * 2, 1);
    // Half a second later the walk of the silences is gone: a dash is cut to the usual burst.
    for (let i = 0; i < 40; i++) server.tick(DT);
    const from = k.wandererAt('anna')!.x;
    for (let i = 1; i <= 10; i++) session.move(from - i, start.y);
    link.deliver();
    server.tick(DT);
    expect(session.corrections).toBe(1);
    expect(from - k.wandererAt('anna')!.x).toBeLessThan(k.paceOf('anna') * 0.5 * 1.15 + 0.5);
  });

  it('il client sottile non torna indietro quando il server è indietro di qualche secondo, e torna dove il mondo lo ha portato', async () => {
    const { k, server, link, session, start } = await anna(24);
    const mirror = await Kernel.boot({ files: session.files, store: memoryStore(), ai: new MockAiModels(), mirror: true });
    const thin = new ThinClient(mirror, session);
    const put = (x: number, y: number) => {
      const c = mirror.carpet()!, p = mirror.wandererPos();
      Object.assign(c, { ox: x - p.x, oy: y - p.y });
    };
    const here = () => mirror.wandererCarpet();
    put(start.x, start.y);
    thin.frame(DT);
    link.deliver();
    server.tick(DT);
    const v = k.paceOf('anna') * 0.9;
    // Five seconds of walking while the world is still: the steps wait.
    for (let f = 1; f <= 300; f++) {
      put(start.x + (v * f) / 60, start.y);
      thin.frame(DT);
    }
    const end = here().x;
    expect(end - start.x).toBeGreaterThan(2 * 8);
    // The world reads only the first second of them (the rest is still on its way) and tells where it has her: far behind where she is now.
    server.stalled(5);
    link.deliver(20);
    // Ticks enough for an update (they go at `hz`), with where the server has her.
    let told = 0;
    const was = session.onMessage!;
    session.onMessage = (m) => {
      if (m.t === 'update' && m.me) told++;
      was(m);
    };
    for (let i = 0; i < 12; i++) server.tick(DT);
    expect(told).toBeGreaterThan(0);
    expect(end - k.wandererAt('anna')!.x).toBeGreaterThan(8);
    expect(here().x).toBe(end);
    // Then the rest: where the server has her is where she was.
    link.deliver();
    for (let i = 0; i < 12; i++) server.tick(DT);
    expect(here().x).toBe(end);
    expect(session.corrections).toBe(0);
    // Carried by the world (a door, a rune): the client goes where the world put her.
    k.as('anna', () => {
      const p = k.wandererPos();
      Object.assign(k.carpet()!, { ox: start.x - p.x, oy: start.y - p.y });
    });
    for (let i = 0; i < 12; i++) server.tick(DT);
    expect(here().x).toBeCloseTo(start.x, 3);
  }, 60_000);
});
