// The world of orichalcum «jumps back in time» (T656): a program of a form held the world's process 1 to 14 s; the client walked on meanwhile,
// its steps waited in the inbox, and the server, which catches up only a few ticks after a pause, had the budget of those ticks for a walk of
// seconds: it cut the steps and corrected the wanderer back where it had them, and set the clients' clock back by the silence. The silence the
// host does not simulate is now given back (`SessionServer.stalled`): the walk of those seconds at the wanderer's pace, and the world's clock.
// The steps of a complex's dressing are turns of their own (`buildComplexSteps`), and the host says the silences and why the Council does nothing
// on the console (`Slices`, `councilRoute`, `Kernel.councilHeld`). Offline.

import { describe, expect, it } from 'vitest';
import { Kernel } from '../src/kernel/kernel';
import { bundledFiles } from '../src/kernel/bundle';
import { memoryStore } from '../src/kernel/repo';
import { MockAiModels } from '../src/kernel/ai/mock';
import { fakeLink } from '../src/session/protocol';
import { SessionServer } from '../src/session/server';
import { SessionClient } from '../src/session/client';
import { councilRoute, Slices } from '../src/session/host';
import { buildComplexSteps, complexModules, moduleFiles } from '../src/kernel/complex';
import type { Steps } from '../src/kernel/steps';

const DT = 1 / 60;

async function bootMany(): Promise<Kernel> {
  const cfg = JSON.parse(bundledFiles['universe.json']);
  const files = { ...bundledFiles, 'universe.json': JSON.stringify({ ...cfg, game: { mode: 'multiplayer', death: 3 } }, null, 2) };
  return Kernel.boot({ files, store: memoryStore(), ai: new MockAiModels() });
}

async function settle(server: SessionServer) {
  for (let i = 0; i < 80; i++) {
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
      for (let col = Math.floor(at.x) - 30; col < Math.floor(at.x) + 10; col++) {
        let ok = true;
        for (let i = 0; i <= length && ok; i++) ok = k.free(col + i + 0.5, row + 0.5, 0.35) && k.tileAt(col + i, row) !== undefined;
        if (ok) return { x: col + 0.5, y: row + 0.5 };
      }
  throw new Error('nessun tratto libero');
}

/** A wanderer walking east for `seconds` at 90 % of their pace, 20 steps a second as the thin client sends them, while the world stands still; then what the host does after it. */
async function walkThroughSilence(stalled: boolean) {
  const k = await bootMany();
  const server = new SessionServer(k);
  const { server: s, client: c } = fakeLink();
  server.connect(s);
  const anna = new SessionClient(c, { id: 'anna' });
  await anna.ready;
  await settle(server);
  const start = freeRun(k, 'anna', 16);
  k.as('anna', () => {
    const p = k.wandererPos();
    Object.assign(k.carpet()!, { ox: start.x - p.x, oy: start.y - p.y });
  });
  for (let i = 0; i < 40; i++) server.tick(DT);
  const seconds = 2.5;
  const v = k.paceOf('anna') * 0.9;
  const time = k.time;
  // The host after the silence, in the order of the world's process: the timer finds it first (the time it will not simulate, then the 5 ticks
  // it catches up), then the channel hands over the steps the client sent meanwhile, read at the next ticks.
  if (stalled) server.stalled(seconds - 5 * DT);
  for (let i = 0; i < 5; i++) server.tick(DT);
  const steps = Math.round(seconds * 20);
  for (let i = 1; i <= steps; i++) anna.move(start.x + (v * i) / 20, start.y);
  for (let i = 0; i < 2; i++) server.tick(DT);
  return { k, anna, start, walked: (v * steps) / 20, time };
}

describe('il mondo fermo un momento (T656)', () => {
  it('chi cammina durante il fermo non è rimesso indietro, e l’ora del mondo resta quella dei client', async () => {
    const { k, anna, start, walked, time } = await walkThroughSilence(true);
    expect(anna.corrections).toBe(0);
    expect(k.wandererAt('anna')!.x).toBeCloseTo(start.x + walked, 1);
    expect(k.time - time).toBeCloseTo(2.5 + 2 * DT, 1);
  });

  it('senza: i passi del fermo sono tagliati e il viandante torna indietro (lo scatto che l’autore vedeva)', async () => {
    const { k, anna, start, walked } = await walkThroughSilence(false);
    expect(anna.corrections).toBeGreaterThan(0);
    expect(k.wandererAt('anna')!.x).toBeLessThan(start.x + walked - 1);
  });

  it('il fermo non dà più del cammino di quei secondi: chi corre è corretto lo stesso; NaN e negativi non cambiano nulla', async () => {
    const k = await bootMany();
    const server = new SessionServer(k);
    const { server: s, client: c } = fakeLink();
    server.connect(s);
    const anna = new SessionClient(c, { id: 'anna' });
    await anna.ready;
    await settle(server);
    const start = freeRun(k, 'anna', 16);
    k.as('anna', () => {
      const p = k.wandererPos();
      Object.assign(k.carpet()!, { ox: start.x - p.x, oy: start.y - p.y });
    });
    for (let i = 0; i < 40; i++) server.tick(DT);
    const time = k.time;
    server.stalled(NaN);
    server.stalled(-3);
    server.stalled(Infinity);
    expect(k.time).toBe(time);
    // A second of silence, and a client that claims 14 tiles in it, a step at a time: what the pace allows passes, then a correction.
    for (let i = 1; i <= 60; i++) anna.move(start.x + (14 * i) / 60, start.y);
    server.stalled(1);
    server.tick(DT);
    expect(anna.corrections).toBeGreaterThan(0);
    expect(k.wandererAt('anna')!.x - start.x).toBeLessThan(k.paceOf('anna') * (0.5 + 1) * 1.15 + 0.5);
    // A silence nobody walked through is not kept for later: half a second after it, a dash of 10 tiles is cut to the usual burst.
    for (let i = 0; i < 40; i++) server.tick(DT);
    const from = k.wandererAt('anna')!;
    const was = anna.corrections;
    server.stalled(5);
    for (let i = 0; i < 40; i++) server.tick(DT);
    for (let i = 1; i <= 10; i++) anna.move(from.x - i, from.y);
    server.tick(DT);
    expect(anna.corrections).toBeGreaterThan(was);
    expect(from.x - k.wandererAt('anna')!.x).toBeLessThan(k.paceOf('anna') * 0.5 * 1.15 + 0.5 + k.paceOf('anna') * DT * 1.15 * 41);
  });

  it('la vestizione di un blocco cede il turno fra le facciate, i tetti e la prova', () => {
    const m = complexModules(bundledFiles).find((x) => x.setting === 'steampunk')!;
    const steps: Steps<unknown> = buildComplexSteps(m, moduleFiles(bundledFiles, m.dir), 'block', 1);
    let yields = 0;
    for (let r = steps.next(); !r.done; r = steps.next(0)) yields++;
    // Before T656: one before the seed and one before the dressing; now also before the facades, the roofs and the proof.
    expect(yields).toBeGreaterThanOrEqual(4);
  }, 120_000);

  it('il più lungo dei turni, per la riga del fermo; la via del Concilio senza chiavi dice dove metterle', () => {
    const s = new Slices();
    s.note('un tick del mondo', 3);
    s.note('la forma «x»', 2500);
    s.note('la forma «y»', 40);
    expect(s.take()).toEqual({ what: 'la forma «x»', ms: 2500 });
    expect(s.take()).toBeUndefined();
    expect(councilRoute({}, false, false)).toMatch(/modelli locali.*nessuna chiave.*Google.*OpenRouter.*Anthropic.*.env/);
    expect(councilRoute({ offline: true }, false, false)).toMatch(/offline/);
    expect(councilRoute({ gemini: true }, true, false)).toMatch(/^Gemini/);
    expect(councilRoute({ openrouter: { policy: { players: true, server: false } } }, true, false)).toMatch(/OpenRouter \(le chiavi dei giocatori\)/);
  });

  it('il kernel dice perché il Concilio è fermo: i modelli locali, il ritmo del master; niente con i modelli del mondo', async () => {
    const k = await bootMany();
    expect(k.councilHeld()).toMatch(/^i modelli sono locali/);
    class Remote extends MockAiModels {
      readonly name = 'remoti' as 'offline';
    }
    const r = await Kernel.boot({ files: k.files, store: memoryStore(), ai: new Remote() });
    expect(r.councilHeld()).toBeUndefined();
    r.applyPace({ mode: 'hold' }, true);
    expect(r.councilHeld()).toMatch(/ritmo del mondo/);
  });
});
