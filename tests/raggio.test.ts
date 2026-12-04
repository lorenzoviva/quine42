// The reach (T488, ADR-0245): what the Council makes for a place it makes only when a wanderer can reach it soon. Since T668 (ADR-0352) the
// places themselves are composed by the kernel at no cost, in reach or not; the reach stays for what costs: the things named on the ground of a
// place planned before are defined when it comes in reach, the Sculptor of the structures works only for a place in reach.
// This file does not import tests/world.ts: it runs with the reach of the game (`REACH`), which the other tests of the kernel widen.
import { describe, expect, it } from 'vitest';
import { Kernel } from '../src/kernel/kernel';
import { bundledFiles } from '../src/kernel/bundle';
import { memoryStore } from '../src/kernel/repo';
import { MockAiModels } from '../src/kernel/ai/mock';
import { MemoryChunks } from '../src/kernel/chunks';
import type { TextCall } from '../src/kernel/ai/models';
import { inReach, inReachOf, JUMP_PACE, nearestCentre, nextPace, REACH, squareDistance } from '../src/kernel/reach';
import { HOUR, hourlyEstimate } from '../src/kernel/coefficients';
import { readConfig } from '../src/kernel/universe';
import { readFileSync } from 'node:fs';

const DT = 1 / 60;
const S = 18;
const middleOf = (cx: number, cy: number) => ({ x: cx * S + S / 2, y: cy * S + S / 2 });
const flush = () => new Promise<void>((r) => setTimeout(r, 1));

/** The local models, writing down every call and where each plan was asked. */
class Recording extends MockAiModels {
  calls: string[] = [];
  plans: string[] = [];
  defined: string[] = [];
  /** Names put on the ground of the plans asked for these places (a thing no one knows). */
  ground = new Map<string, string[]>();
  async text(call: TextCall): Promise<string> {
    this.calls.push(call.task ?? '?');
    const d = call.data as { cx?: number; cy?: number; names?: string[] } | undefined;
    if (call.task === 'chunk.plan') this.plans.push(`${d?.cx},${d?.cy}`);
    if (call.task === 'content.define') this.defined.push(...((call.data as { names?: string[] })?.names ?? []));
    const answer = await super.text(call);
    const extra = call.task === 'chunk.plan' ? this.ground.get(`${d?.cx},${d?.cy}`) : undefined;
    if (!extra) return answer;
    const plan = JSON.parse(answer);
    return JSON.stringify({ ...plan, ground: [...(plan.ground ?? []), ...extra] });
  }
}

async function boot(opts: { many?: boolean; chunks?: MemoryChunks; ai?: Record<string, unknown> } = {}) {
  Kernel.REACH = REACH;
  const cfg = JSON.parse(bundledFiles['universe.json']);
  const game = opts.many ? { mode: 'multiplayer', death: 3 } : cfg.game;
  const files = { ...bundledFiles, 'universe.json': JSON.stringify({ ...cfg, ai: { ...cfg.ai, ...opts.ai }, game }, null, 2) };
  const models = new Recording();
  const k = await Kernel.boot({ files, store: memoryStore(), ai: models, chunks: opts.chunks ?? new MemoryChunks() });
  k.view = { w: 64, h: 33 };
  return { k, models };
}

/** The wanderer acting (or `id`) at a point of the world, the carpet moved under them. */
function put(k: Kernel, to: { x: number; y: number }, id?: string) {
  const go = () => {
    const p = k.wandererPos();
    Object.assign(k.carpet()!, { ox: to.x - p.x, oy: to.y - p.y });
  };
  if (id) k.as(id, go);
  else go();
}

async function ticks(k: Kernel, n: number, each?: (i: number) => void) {
  for (let i = 0; i < n; i++) {
    each?.(i);
    k.tick(DT);
    await flush();
  }
}

/** Ticks until no place in reach is a draft or being planned (at most `n` ticks). */
async function settle(k: Kernel, n = 600) {
  for (let i = 0; i < n; i++) {
    k.tick(DT);
    await flush();
    const open = [...k.chunks.values()].some((c) => (c.stage === 'draft' && k.placeInReach(c.cx, c.cy)) || c.developing);
    if (!open && i > 5) return;
  }
}

describe('il raggio, funzioni pure (T488)', () => {
  it('la distanza da un punto al quadrato di un luogo: zero dentro, al bordo più vicino fuori', () => {
    expect(squareDistance(9, 9, 0, 0, S)).toBe(0);
    expect(squareDistance(20, 9, 0, 0, S)).toBe(2);
    expect(squareDistance(-3, -4, 0, 0, S)).toBe(5);
    expect(squareDistance(NaN, 0, 0, 0, S)).toBe(Infinity);
  });

  it('fermo: solo i luoghi entro «near» caselle; dal mezzo di un luogo solo quello', () => {
    const still = { ...middleOf(0, 0), vx: 0, vy: 0 };
    expect(inReachOf(still, 0, 0, S)).toBe(true);
    for (const [cx, cy] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1]]) expect(inReachOf(still, cx, cy, S)).toBe(false);
    // Near the edge, the place beside too.
    const edge = { x: 16, y: 9, vx: 0, vy: 0 };
    expect(inReachOf(edge, 1, 0, S)).toBe(true);
    expect(inReachOf(edge, -1, 0, S)).toBe(false);
  });

  it('in cammino: i luoghi sulla via davanti, per «ahead» secondi del suo passo, non quelli dietro né lontani di lato', () => {
    const walking = { ...middleOf(0, 0), vx: 6, vy: 0 };
    // 60 tiles ahead from the middle of (0, 0), to x = 69, and 4 beside: (1, 0) to (3, 0) and the edge of (4, 0), which starts at 72.
    for (const cx of [1, 2, 3, 4]) expect(inReachOf(walking, cx, 0, S)).toBe(true);
    expect(inReachOf(walking, 5, 0, S)).toBe(false);
    expect(inReachOf(walking, -1, 0, S)).toBe(false);
    expect(inReachOf(walking, 2, 1, S)).toBe(false);
    expect(inReachOf(walking, 2, -1, S)).toBe(false);
    // Slower, less of the way: at 2 tiles a second, 20 tiles, to x = 29.
    const slow = { ...middleOf(0, 0), vx: 2, vy: 0 };
    expect(inReachOf(slow, 1, 0, S)).toBe(true);
    expect(inReachOf(slow, 2, 0, S)).toBe(false);
    // A vehicle that goes fast: never more than `aheadMax` tiles.
    const fast = { ...middleOf(0, 0), vx: 20, vy: 0 };
    expect(inReachOf(fast, 4, 0, S)).toBe(true);
    expect(inReachOf(fast, 5, 0, S)).toBe(false);
    // Of more wanderers, any.
    expect(inReach([walking, { ...middleOf(10, 10), vx: 0, vy: 0 }], 10, 10, S)).toBe(true);
    expect(inReach([walking, { ...middleOf(10, 10), vx: 0, vy: 0 }], 10, 12, S)).toBe(false);
    expect(inReach([], 0, 0, S)).toBe(false);
  });

  it("l'ordine: fermo, dal centro più vicino (come prima); in cammino, i luoghi davanti prima di quelli alle spalle", () => {
    const still = { x: 20, y: 9, vx: 0, vy: 0 };
    // Standing near the edge between (0, 0) and (1, 0): (1, 0) is nearer by its centre.
    expect(nearestCentre([still], 1, 0, S)).toBeLessThan(nearestCentre([still], 0, 0, S));
    // Walking west from there: (0, 0), ahead, comes before (1, 0), behind.
    const west = { ...still, vx: -6 };
    expect(nearestCentre([west], 0, 0, S)).toBeLessThan(nearestCentre([west], 1, 0, S));
  });

  it('il passo è una media del cammino; un salto (un teletrasporto, una rinascita) non è un passo', () => {
    let v = { vx: 0, vy: 0 };
    let at = { x: 0, y: 0 };
    // Three seconds at 6 tiles a second: the average is there.
    for (let i = 0; i < 180; i++) {
      const to = { x: at.x + 6 * DT, y: at.y };
      v = nextPace(v, at, to, DT);
      at = to;
    }
    expect(v.vx).toBeCloseTo(6, 1);
    expect(v.vy).toBeCloseTo(0, 5);
    expect(nextPace(v, at, { x: at.x + (JUMP_PACE + 1) * DT * 10, y: 0 }, DT)).toEqual({ vx: 0, vy: 0 });
    expect(nextPace(v, at, { x: NaN, y: 0 }, DT)).toEqual(v);
    expect(nextPace(v, at, at, 0)).toEqual(v);
  });
});

/** The plan the universe has of a place, changed as a test wants it (a plan of before T668: what the Cartographer wrote in it). */
async function rewrite(k: Kernel, chunks: MemoryChunks, cx: number, cy: number, change: (plan: Record<string, unknown>) => void) {
  const key = (k as unknown as { recordKey(c: { cx: number; cy: number; key: string }): string }).recordKey({ cx, cy, key: `${cx},${cy}` });
  const rec = (await chunks.load(key))!;
  change(rec.plan as unknown as Record<string, unknown>);
  await chunks.save(key, rec);
}

describe('il raggio nel kernel (T488; dopo T668 solo per ciò che costa)', () => {
  it('fermo nel mezzo di un luogo: ogni luogo caricato si compone, in raggio o no, senza chiamate (T668)', async () => {
    const { k, models } = await boot();
    put(k, middleOf(3, 3));
    await settle(k);
    await ticks(k, 240);
    expect(k.chunks.get('3,3')?.stage).toBe('planned');
    expect(models.plans).toEqual([]);
    const loaded = [...k.chunks.values()];
    expect(loaded.length).toBeGreaterThan(10);
    expect(loaded.filter((c) => c.stage === 'draft').map((c) => c.key)).toEqual([]);
    // Most of them are out of reach: the reach no longer says which places are born.
    expect(loaded.filter((c) => !k.placeInReach(c.cx, c.cy)).length).toBeGreaterThan(10);
  }, 60_000);

  it('in cammino niente bozza sotto i piedi', async () => {
    const { k } = await boot();
    put(k, middleOf(3, 3));
    await settle(k);
    const from = middleOf(3, 3);
    let onDraft = 0;
    // Eastwards at 6 tiles a second for 12 seconds: 72 tiles, four places.
    await ticks(k, 12 * 60, (i) => {
      put(k, { x: from.x + 6 * i * DT, y: from.y });
      const here = k.chunkAt(from.x + 6 * i * DT, from.y);
      if (!here || here.stage === 'draft') onDraft++;
    });
    expect(onDraft).toBe(0);
  }, 60_000);

  it('le cose nominate a terra di un luogo scritto prima si definiscono quando il luogo entra in raggio, non quando si carica', async () => {
    const chunks = new MemoryChunks();
    const first = await boot({ chunks });
    put(first.k, middleOf(6, 2));
    await settle(first.k);
    expect(first.k.chunks.get('6,2')?.stage).toBe('planned');
    // A plan of before T668: the Cartographer named a thing on its ground nobody knows.
    await rewrite(first.k, chunks, 6, 2, (plan) => (plan.ground = ['Qwertz Plimbo']));
    // Another session: it loads the plan out of reach and asks nothing.
    const { k, models } = await boot({ chunks });
    put(k, middleOf(3, 2));
    await settle(k);
    await ticks(k, 120);
    expect(k.chunks.get('6,2')?.stage).toBe('planned');
    expect(k.placeInReach(6, 2)).toBe(false);
    expect(models.defined).not.toContain('Qwertz Plimbo');
    // Walking to it: asked now.
    put(k, middleOf(6, 2));
    await ticks(k, 60);
    expect(models.defined).toContain('Qwertz Plimbo');
  }, 60_000);

  it('con più viandanti: i luoghi attorno a ognuno', async () => {
    const { k, models } = await boot({ many: true });
    k.giveCredits('me', 100);
    k.addWanderer('anna', 'Anna');
    k.giveCredits('anna', 100);
    put(k, middleOf(3, 3));
    put(k, middleOf(-4, 5), 'anna');
    await settle(k, 900);
    await ticks(k, 120);
    expect(k.chunks.get('3,3')?.stage).toBe('planned');
    expect(k.chunks.get('-4,5')?.stage).toBe('planned');
    expect(models.plans).toEqual([]);
  }, 60_000);

  it('lo Scultore delle strutture solo per ciò che sta in un luogo in raggio', async () => {
    const chunks = new MemoryChunks();
    const first = await boot({ chunks });
    put(first.k, middleOf(0, 0));
    await settle(first.k);
    // A plan of before T668 at the start: a structure of a concept the library has no model of (the local models do not sculpt it).
    await rewrite(first.k, chunks, 0, 0, (plan) => (plan.structures = [{ concept: 'un forno di prova col camino storto', size: 'large' }]));
    const { k } = await boot({ chunks });
    put(k, middleOf(0, 0));
    await settle(k);
    await ticks(k, 60);
    const bakery = k.sculpting.missing(true).find((r) => r.classe === 'structure');
    expect(bakery).toBeDefined();
    expect(k.sculpting.missing().some((r) => r.id === bakery!.id)).toBe(true);
    // Far from it: still loaded, no longer in reach, no longer asked.
    put(k, { x: middleOf(0, 0).x + 40, y: middleOf(0, 0).y });
    await ticks(k, 30);
    expect(k.chunks.get('0,0')?.stage).toBe('planned');
    expect(k.placeInReach(0, 0)).toBe(false);
    expect(k.sculpting.missing().some((r) => r.id === bakery!.id)).toBe(false);
    expect(k.sculpting.missing(true).some((r) => r.id === bakery!.id)).toBe(true);
  }, 60_000);
});

describe('la stima della lobby dopo la via sola (T668; prima T488, T495, T496)', () => {
  it('i luoghi non costano più: la stima sta sotto il cammino della prima run, che pagava un piano a luogo', () => {
    // The walk of the first run, offline, with the reach and the reuse (lab/scripts/sessione-cammino.ts → lab/banco/run-1/sessione-t496.json):
    // 200 plans an hour, and what each made be born. The measures of then stay on disk; the estimate no longer follows them by place.
    type Walk = { minutes: number; calls: Record<string, number>; sculpted: Record<string, number>; perHourList: number };
    const walk = JSON.parse(readFileSync('lab/banco/run-1/sessione-t496.json', 'utf8')) as Walk;
    const hour = (n: number) => (n * 60) / walk.minutes;
    expect(HOUR.luoghi).toBeCloseTo(hour(walk.calls['chunk.plan']), -1);
    expect(HOUR.modelliPersone).toBeCloseTo(walk.sculpted.figure / walk.calls['npc.individuate'], 1);
    const ai = readConfig(bundledFiles).config.ai;
    const h = hourlyEstimate(ai, '2026-11-22', { decisions: true });
    expect(h.dollari).toBeGreaterThan(0);
    expect(h.dollari).toBeLessThan(walk.perHourList);
    expect(h.righe.some((r) => /Luoghi nuovi/.test(r.voce))).toBe(false);
  });
});
