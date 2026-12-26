// T829: before entering alone (title screen, lobby, Genesis in progress, up to `lockSettings`),
// the world stands still (needs, clock, play time, people, hazards, death) via a single kernel state (`worldHeld`),
// while what prepares the background (loading chunks around the wanderer, forms, rendering) continues.

import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { Kernel } from '../src/kernel/kernel';
import { bundledFiles } from '../src/kernel/bundle';
import { memoryStore } from '../src/kernel/repo';
import { MockAiModels } from '../src/kernel/ai/mock';
import type { TextCall } from '../src/kernel/ai/models';
import { dayPhase } from '../src/kernel/npc/model';
import { fakeLink } from '../src/session/protocol';
import { SessionServer } from '../src/session/server';
import { SessionClient } from '../src/session/client';
import { ThinClient } from '../src/session/thin';

const DT = 1 / 60;
const TEN_MINUTES_TICKS = 600 * 60;

class SpyAiModels extends MockAiModels {
  calls: string[] = [];
  async text(call: TextCall): Promise<string> {
    this.calls.push(call.task);
    return super.text(call);
  }
}

async function bootSolo(ai: MockAiModels = new MockAiModels()): Promise<Kernel> {
  return Kernel.boot({ files: { ...bundledFiles }, store: memoryStore(), ai });
}

describe('mondo fermo prima di entrare (T829)', () => {
  it('dieci minuti di fotogrammi a lobby aperta: bisogni, ora, tempo e gente fermi, luoghi attorno pronti; all’ingresso ripartono', async () => {
    const ai = new SpyAiModels();
    const k = await bootSolo(ai);
    const pc = k.wandererCarpet();
    const npcMod = k.modules.get('npc.villager')!;
    const npc = k.spawnModuleEntity(npcMod, pc.x + 2, pc.y, undefined, 'test-npc');
    const npcStart = { ...k.ecs.get(npc, 'pos') };
    const needsBefore = { ...k.needs()! };
    const timeBefore = k.time;
    const phaseBefore = dayPhase(k.time, k.daySeconds());
    const playedBefore = k.usage.played;

    // Solo lobby open: both generation and the world are held until `lockSettings()`.
    k.generationHeld = true;
    k.worldHeld = true;
    ai.calls = [];

    for (let i = 0; i < TEN_MINUTES_TICKS; i++) k.tick(DT);

    expect(k.needs()).toEqual(needsBefore);
    expect(k.dead).toBe(false);
    expect(k.time).toBe(timeBefore);
    expect(k.ticks).toBe(0);
    expect(k.usage.played).toBe(playedBefore);
    expect(dayPhase(k.time, k.daySeconds())).toBe(phaseBefore);
    expect(k.ecs.get(npc, 'pos').x).toBe(npcStart.x);
    expect(k.ecs.get(npc, 'pos').y).toBe(npcStart.y);
    // Surrounding places loaded for the background while held.
    expect(k.chunks.size).toBeGreaterThan(1);
    expect(k.chunkAt(pc.x, pc.y)).toBeDefined();
    // Nothing saved and no AI call while held.
    expect(k.saveState()).toBe(false);
    expect(ai.calls).toEqual([]);

    // Entering the world: `lockSettings()` releases `worldHeld`.
    k.lockSettings();
    k.generationHeld = false;
    expect(k.worldHeld).toBe(false);
    expect(k.settingsLocked).toBe(true);

    // Run 15 seconds: time, needs and NPCs resume.
    for (let i = 0; i < 15 * 60; i++) k.tick(DT);

    expect(k.time).toBeCloseTo(15, 3);
    expect(k.ticks).toBe(15 * 60);
    expect(k.usage.played).toBeCloseTo(15, 3);
    expect(k.needs()!.hunger).toBeLessThan(needsBefore.hunger);
    expect(k.needs()!.thirst).toBeLessThan(needsBefore.thirst);
    expect(k.needs()!.energy).toBeLessThan(needsBefore.energy);
    const npcNow = k.ecs.get(npc, 'pos');
    expect(Math.hypot(npcNow.x - npcStart.x, npcNow.y - npcStart.y)).toBeGreaterThan(0);
  }, 30_000);

  it('pericoli e morte restano fermi finché worldHeld è attivo, e ripartono entrando', async () => {
    const k = await bootSolo();
    const n = k.needs()!;
    n.hunger = 0;
    n.thirst = 0;
    n.health = 1;

    k.worldHeld = true;
    for (let i = 0; i < TEN_MINUTES_TICKS; i++) k.tick(DT);

    expect(k.dead).toBe(false);
    expect(k.needs()!.health).toBe(1);

    k.lockSettings();
    for (let i = 0; i < 5 * 60; i++) k.tick(DT);

    expect(k.dead).toBe(true);
    expect(k.needs()!.health).toBe(0);
  }, 30_000);

  it('dietro il titolo offline (worldHeld senza generationHeld) i luoghi si sviluppano per lo sfondo senza avanzare il mondo né chiamare il Concilio', async () => {
    const ai = new SpyAiModels();
    const k = await bootSolo(ai);
    const pc = k.wandererCarpet();
    const needsBefore = { ...k.needs()! };

    k.worldHeld = true;
    ai.calls = [];
    for (let i = 0; i < 30; i++) k.tick(DT);
    await new Promise((r) => setTimeout(r, 30));
    for (let i = 0; i < 10; i++) k.tick(DT);

    expect(k.chunkAt(pc.x, pc.y)?.stage).toBe('planned');
    expect(k.time).toBe(0);
    expect(k.ticks).toBe(0);
    expect(k.needs()).toEqual(needsBefore);
    expect(k.dead).toBe(false);
    expect(ai.calls).toEqual([]);
  });

  it('con ?skip parte subito e in partita di molti il mondo gira normalmente', async () => {
    // ?skip: worldHeld is never set and lockSettings() runs immediately.
    const solo = await bootSolo();
    solo.lockSettings();
    expect(solo.worldHeld).toBe(false);
    const before = { ...solo.needs()! };
    for (let i = 0; i < 120; i++) solo.tick(DT);
    expect(solo.time).toBeCloseTo(2, 3);
    expect(solo.needs()!.hunger).toBeLessThan(before.hunger);
    expect(solo.needs()!.thirst).toBeLessThan(before.thirst);

    // Multiplayer: server world never sets worldHeld; joining as a player locks settings and ticks normally.
    const cfg = JSON.parse(bundledFiles['universe.json']);
    const files = { ...bundledFiles, 'universe.json': JSON.stringify({ ...cfg, game: { mode: 'multiplayer', death: 3 } }, null, 2) };
    const world = await Kernel.boot({ files, store: memoryStore(), ai: new MockAiModels() });
    expect(world.worldHeld).toBe(false);
    const server = new SessionServer(world);
    const { server: sLink, client: cLink } = fakeLink();
    server.connect(sLink);
    const session = new SessionClient(cLink, { id: 'anna' });
    await session.ready;
    const mirror = await Kernel.boot({ files: session.files, store: memoryStore(), ai: new MockAiModels(), mirror: true });
    const client = new ThinClient(mirror, session);
    expect(world.worldHeld).toBe(false);
    expect(world.settingsLocked).toBe(true);
    const mpBefore = world.as('anna', () => ({ ...world.needs()! }));
    for (let i = 0; i < 120; i++) {
      client.k.tick(DT);
      client.frame(DT);
      server.tick(DT);
    }
    expect(world.time).toBeCloseTo(2, 3);
    expect(world.as('anna', () => world.needs()!.thirst)).toBeLessThan(mpBefore.thirst);
  });

  it('una Genesi offline finisce con worldHeld attivo, tiene fermo il mondo fino a lockSettings, poi riparte', async () => {
    const k = await bootSolo();
    k.generationHeld = true;
    k.worldHeld = true;
    const needsBefore = { ...k.needs()! };

    // Ticks before Genesis starts (title / Genesis screen).
    for (let i = 0; i < 60; i++) k.tick(DT);
    expect(k.time).toBe(0);
    expect(k.needs()).toEqual(needsBefore);

    const ok = await k.runGenesis('un borgo di pescatori sul mare');
    expect(ok).toBe(true);
    // Genesis released generationHeld, while worldHeld stays true until `lockSettings()`.
    expect(k.generationHeld).toBe(false);
    expect(k.worldHeld).toBe(true);

    // Ticks right after Genesis (e.g. during the 1.5s closing delay before lockSettings).
    for (let i = 0; i < 120; i++) k.tick(DT);
    expect(k.time).toBe(0);
    expect(k.ticks).toBe(0);
    expect(k.needs()).toEqual(needsBefore);
    expect(k.dead).toBe(false);

    k.lockSettings();
    expect(k.worldHeld).toBe(false);
    for (let i = 0; i < 120; i++) k.tick(DT);
    expect(k.time).toBeCloseTo(2, 3);
    expect(k.needs()!.hunger).toBeLessThan(needsBefore.hunger);
    expect(k.needs()!.thirst).toBeLessThan(needsBefore.thirst);
  }, 60_000);

  it('chi chiude la lobby di una partita di molti entra subito: il titolo non resta sopra un mondo che va avanti (T830); da soli resta', () => {
    const src = readFileSync('src/main.ts', 'utf8');
    expect(src).toMatch(/else if \(thin && lobbyChoice\) startGame\(\);/);
    // At once, not after the fade: a tick of the server is a tick of hunger.
    expect(src).toMatch(/if \(thin && lobbyChoice\) intro\.hidden = true;/);
    expect(src).toMatch(/window\.addEventListener\('keydown', startGame\);/);
  });

  it('src/main.ts usa il solo stato kernel.worldHeld senza condizioni sparse nel ciclo frame', () => {
    const src = readFileSync('src/main.ts', 'utf8');
    expect(src).toContain('kernel.worldHeld = true');
    expect(src).not.toMatch(/if\s*\([^)]*(?:intro|soloLobby|genesis)[^)]*\)\s*kernel\.tick/);
  });
});
