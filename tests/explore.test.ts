import { describe, expect, it } from 'vitest';
import { Kernel } from '../src/kernel/kernel';
import { bundledFiles } from '../src/kernel/bundle';
import { memoryStore } from '../src/kernel/repo';
import { MockAiModels } from '../src/kernel/ai/mock';
import type { TextCall } from '../src/kernel/ai/models';
import { INTERIOR_X } from '../src/kernel/corona';
import { fakeLink } from '../src/session/protocol';
import { SessionServer } from '../src/session/server';
import { SessionClient } from '../src/session/client';

const DT = 1 / 60;

/** The local models, writing down every plan of a place they are asked for: where, and who pays. */
class Recording extends MockAiModels {
  plans: Array<{ key: string; chi?: string }> = [];
  async text(call: TextCall): Promise<string> {
    if (call.task === 'chunk.plan') {
      const d = call.data as { cx: number; cy: number };
      this.plans.push({ key: `${d.cx},${d.cy}`, chi: call.chi });
    }
    return super.text(call);
  }
}

async function bootMany(ai: Record<string, unknown> = {}): Promise<{ k: Kernel; models: Recording }> {
  const cfg = JSON.parse(bundledFiles['universe.json']);
  const files = { ...bundledFiles, 'universe.json': JSON.stringify({ ...cfg, ai: { ...cfg.ai, ...ai }, game: { mode: 'multiplayer', death: 3 } }, null, 2) };
  const models = new Recording();
  const k = await Kernel.boot({ files, store: memoryStore(), ai: models });
  // Who plans pays (ADR-0081): without credits the requests would go to the kernel's own local models.
  k.giveCredits('me', 100);
  return { k, models };
}

async function run(server: SessionServer, rounds: number) {
  for (let i = 0; i < rounds; i++) {
    server.tick(DT);
    await new Promise((r) => setTimeout(r, 15));
  }
}

/** Ticks until no place near anyone is a draft (or `rounds` run out). */
async function settle(server: SessionServer, rounds = 80) {
  for (let i = 0; i < rounds; i++) {
    await run(server, 1);
    if ([...server.kernel.chunks.values()].every((c) => c.stage !== 'draft')) break;
  }
  await run(server, 12);
}

function join(server: SessionServer, id: string): SessionClient {
  const { server: s, client: c } = fakeLink();
  server.connect(s);
  server.kernel.giveCredits(id, 100);
  return new SessionClient(c, { id });
}

/** Puts a wanderer of the session somewhere in the world (their carpet under them). */
function put(k: Kernel, id: string, to: { x: number; y: number }) {
  k.as(id, () => {
    const p = k.wandererPos();
    Object.assign(k.carpet()!, { ox: to.x - p.x, oy: to.y - p.y });
  });
}

const S = 18;
const middleOf = (cx: number, cy: number) => ({ x: cx * S + S / 2, y: cy * S + S / 2 });

describe('new places in a game of many (T40; since T668 composed by the kernel, at nobody’s expense)', () => {
  it('two clients entering the same new place together: composed once, without a call nor a card; the other gets it ready', async () => {
    const { k, models } = await bootMany();
    const server = new SessionServer(k);
    const anna = join(server, 'anna');
    const bruno = join(server, 'bruno');
    await Promise.all([anna.ready, bruno.ready]);
    await settle(server);
    // Far from everything planned so far: anna arrives first, bruno a tick later.
    const far = middleOf(12, 9);
    put(k, 'anna', far);
    server.tick(DT);
    put(k, 'bruno', { x: far.x + 1, y: far.y });
    await settle(server);
    // No place is a call (ADR-0352), whoever saw it first.
    expect(models.plans).toEqual([]);
    const ch = k.chunks.get('12,9')!;
    expect(ch.stage).toBe('planned');
    // Nobody wrote it, nobody paid it: no card.
    expect(ch.plan!.card).toBeUndefined();
    // Bruno has it, planned, with its name.
    const seen = bruno.chunks.get(ch.key)!;
    expect(seen.stage).toBe('planned');
    expect(seen.name).toBe(ch.place!.name);
  }, 30_000);

  it('no quota of a minute holds the new places any more: the lobby’s `placesPerMinute` rules nothing', async () => {
    const { k, models } = await bootMany({ placesPerMinute: 2 });
    const server = new SessionServer(k);
    const anna = join(server, 'anna');
    await anna.ready;
    await settle(server);
    put(k, 'anna', middleOf(-11, 7));
    await settle(server);
    // Every place around her is composed, in the same minute of the world.
    expect([...k.chunks.values()].filter((c) => c.stage === 'draft').map((c) => c.key)).toEqual([]);
    expect([...k.chunks.values()].some((c) => c.held)).toBe(false);
    expect(k.chunks.get('-11,7')?.stage).toBe('planned');
    expect(models.plans).toEqual([]);
  }, 30_000);

  it('the world goes on composing for the players while the master is in the studio, or not connected', async () => {
    const { k, models } = await bootMany();
    const server = new SessionServer(k);
    const anna = join(server, 'anna');
    await anna.ready;
    await settle(server);
    // The master (`io`, no client) goes to the Council's hall with their rune: inside the studio, nothing to load.
    expect(k.as('me', () => k.councilRune())).toBe(true);
    await run(server, 5);
    expect(k.as('me', () => k.wandererPos().x)).toBeGreaterThanOrEqual(INTERIOR_X - 10);
    put(k, 'anna', middleOf(-8, -10));
    await settle(server);
    expect(k.chunks.get('-8,-10')?.stage).toBe('planned');
    expect(models.plans).toEqual([]);
  }, 30_000);
});
