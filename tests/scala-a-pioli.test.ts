// The rung ladder (T610, ADR-0305): a thing of the world the kernel leans on a face of the terrain, a means of the place that gives whoever
// uses it there the climb up and down that face (ADR-0252) without a rope, with half the fatigue. On the synthetic rise of the tests: the
// kernel leans it by the edge and turns it toward the face, the menu says «Sali la scala» and «Scendi la scala» (from the tile above and from
// the ladder itself), the validator refuses a ladder beyond three tiles, Lua cannot put one where it leans on nothing, the Cartographer's
// plans put it at the foot of a face; in a multiplayer game the server climbs it on its world. No call to the models.

import { describe, expect, it } from 'vitest';
import { bundledFiles } from '../src/kernel/bundle';
import { CLIMB, STEP } from '../src/kernel/network';
import { CLIMB_ACTION, CLIMB_WORDS, faceEnergy, faceSeconds, LADDER_FATIGUE, LADDER_GAP, LADDER_WORDS, ladderErrors, ladderOf, ladderPoint, ladderScale, ladderSeated, ladderSide, ladderYaw, startClimb } from '../src/kernel/climb';
import { Validator } from '../src/kernel/validator';
import { LADDER_LINE } from '../src/kernel/agents/cartography';
import type { Chunk, Kernel } from '../src/kernel/kernel';
import { boot, climbOption, edgeOf, level, many, near, planned, plateau, run, standAt } from './cliff';

const LADDER = 'object.ladder';
const MANIFEST = 'modules/object.ladder/manifest.json';

/** Puts the seed's ladder near a point, as Lua or a place would: the kernel leans it. */
const putLadder = (k: Kernel, x: number, y: number) => k.spawnModuleEntity(k.modules.get(LADDER)!, x, y);

describe('the rung ladder, pure (T610)', () => {
  it('the ladder of a manifest: three tiles if it says no reach, whole levels beyond a step and within the climb', () => {
    expect(ladderOf({ ladder: true })).toEqual({ reach: CLIMB });
    expect(ladderOf({ ladder: {} })).toEqual({ reach: CLIMB });
    expect(ladderOf({ ladder: { reach: 6.8 } })).toEqual({ reach: 6 });
    expect(ladderOf({ ladder: { reach: 40 } })).toEqual({ reach: CLIMB });
    expect(ladderOf({ ladder: { reach: STEP } })).toBeUndefined();
    expect(ladderOf({ ladder: 'sì' })).toBeUndefined();
    expect(ladderOf({})).toBeUndefined();
    expect(ladderErrors(true)).toEqual([]);
    expect(ladderErrors({ reach: 8 })).toEqual([]);
    expect(ladderErrors({ reach: 16 }).join(' ')).toMatch(/più alta di tre caselle/);
    expect(ladderErrors({ reach: 2 })).toHaveLength(1);
    expect(ladderErrors({ reach: 8, rungs: 3 })).toHaveLength(1);
    expect(ladderErrors([8])).toHaveLength(1);
  });

  it('leaned: by the edge of its tile, turned toward the face a quarter turn; drawn as high as the face; half the fatigue', () => {
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      expect(ladderSide(ladderYaw(dx, dy))).toEqual({ dx, dy });
      const p = ladderPoint(4, 7, dx, dy);
      expect(Math.floor(p.x)).toBe(4);
      expect(Math.floor(p.y)).toBe(7);
      expect(ladderSeated(p, { dx, dy })).toBe(true);
      expect(ladderSeated({ x: 4.5, y: 7.5 }, { dx, dy })).toBe(false);
    }
    expect(ladderPoint(4, 7, 1, 0)).toEqual({ x: 5 - LADDER_GAP, y: 7.5 });
    expect(ladderSide(0.3)).toBeUndefined();
    expect(ladderSide(NaN)).toBeUndefined();
    expect(ladderScale(12)).toBeGreaterThan(ladderScale(4));
    expect(ladderScale(12)).toBeLessThanOrEqual(1.1);
    const line = { face: { x: 4.7, y: 7.5 }, to: { x: 5.5, y: 7.5 } };
    const rope = startClimb({ x: 4.5, y: 7.5 }, line, 0, 2, 8);
    const ladder = startClimb({ x: 4.5, y: 7.5 }, line, 0, 2, 8, 1, undefined, LADDER_FATIGUE);
    expect(ladder.cost * ladder.climb).toBeCloseTo(faceEnergy(8) * LADDER_FATIGUE);
    expect(ladder.cost).toBeLessThan(rope.cost);
    expect(ladder.climb).toBeCloseTo(rope.climb);
  });

  it('the validator: the seed’s ladder is good; higher than three tiles, taken, solid, someone or a vehicle, not', () => {
    const v = new Validator({ check: () => undefined } as never);
    expect(v.parseManifest(MANIFEST, bundledFiles[MANIFEST]!).errors).toEqual([]);
    const bad = (patch: Record<string, unknown>) => v.parseManifest(MANIFEST, JSON.stringify({ ...JSON.parse(bundledFiles[MANIFEST]!), ...patch })).errors.join(' ');
    expect(bad({ ladder: { reach: 16 } })).toMatch(/ladder\.reach/);
    expect(bad({ takeable: true })).toMatch(/ladder vale solo/);
    expect(bad({ physics: { solid: true, radius: 0.2 } })).toMatch(/ladder vale solo/);
    expect(bad({ persona: 'un custode' })).toMatch(/ladder vale solo/);
    expect(bad({ kind: 'item' })).toMatch(/ladder vale solo/);
  });
});

describe('the rung ladder on a plateau eight levels high (T610, the synthetic rise)', () => {
  it('leaned by the kernel; up and down without a rope, «Sali la scala», «Scendi la scala», with half the fatigue', async () => {
    const k = await boot(plateau(8));
    const edge = edgeOf(k, 8);
    expect(edge, 'a clean edge of the plateau').toBeDefined();
    const { col: e, row } = edge!;
    const y = row + 0.5;
    // Without the ladder: no means.
    standAt(k, e - 0.5, y);
    expect(climbOption(k, e, row)).toMatchObject({ label: CLIMB_WORDS.up, enabled: false, reason: CLIMB_WORDS.refusal.means });
    // Put a little off the face, the kernel leans it by the edge, at the foot, turned east.
    const id = putLadder(k, e - 0.8, y - 0.3);
    expect(k.ecs.get(id, 'pos')).toMatchObject({ x: e - LADDER_GAP, y });
    expect(k.ladderFace(id)).toEqual({ col: e - 1, row, toCol: e, toRow: row, rise: 8, reach: CLIMB });
    expect(k.climbReach()).toBe(0);
    const up = climbOption(k, e, row);
    expect(up).toMatchObject({ label: LADDER_WORDS.up, enabled: true });
    // From the ladder itself, on the tile at its foot: its top.
    expect(k.climbTarget(e - 1, row, id)).toEqual({ col: e, row });
    expect(k.tileMenu(e - 1, row, id).options.find((o) => o.id === `t:${CLIMB_ACTION}`)).toMatchObject({ label: LADDER_WORDS.up, enabled: true });
    const energy = k.needs()!.energy;
    await k.performMenu(`t:${CLIMB_ACTION}`, id, e - 1, row);
    expect(k.climbing()).toBeDefined();
    run(k, 0.3 + faceSeconds(8) / 2);
    // Up along the ladder, at its middle.
    expect(k.climbing()!.face).toBe(true);
    expect(k.wandererCarpet().y).toBeCloseTo(y, 1);
    run(k, 3);
    expect(k.climbing()).toBeUndefined();
    const top = k.wandererCarpet();
    expect(level(k, Math.floor(top.x), row)).toBe(level(k, e, row));
    // About half a level of energy for every level of the face.
    const spent = energy - k.needs()!.energy;
    expect(spent).toBeGreaterThan(3);
    expect(spent).toBeLessThan(6.5);
    // Down: «Scendi la scala», from the tile above and from the ladder.
    expect(climbOption(k, e - 1, row)).toMatchObject({ label: LADDER_WORDS.down, enabled: true });
    expect(k.climbTarget(e, row, id)).toEqual({ col: e - 1, row });
    expect(k.climbTo(e - 1, row)).toBe(true);
    run(k, 0.6 + faceSeconds(-8) + 0.1);
    expect(k.climbing()).toBeUndefined();
    expect(level(k, Math.floor(k.wandererCarpet().x), row)).toBe(level(k, e - 1, row));
    // Another face of the plateau, a few rows off, has no ladder: no means there.
    standAt(k, e - 0.5, y + 2);
    expect(climbOption(k, e, row + 2)).toMatchObject({ enabled: false, reason: CLIMB_WORDS.refusal.means });
  }, 120_000);

  it('a ladder too short for its face is no means; where no face is near the kernel leans none, and Lua puts none', async () => {
    const k = await boot(plateau(8));
    const { col: e, row } = edgeOf(k, 8)!;
    const y = row + 0.5;
    // A ladder of four levels: the face of eight it does not lean on.
    const m = k.modules.get(LADDER)!;
    const short = { ...m, manifest: { ...m.manifest, id: 'object.ladder-short', ladder: { reach: 4 } } };
    const sid = k.spawnModuleEntity(short, e - 0.5, y);
    expect(k.ladderFace(sid)).toBeUndefined();
    // On the flat, far from the plateau: not leaned on anything.
    const flat = putLadder(k, e - 4.5, y);
    expect(k.ladderFace(flat)).toBeUndefined();
    standAt(k, e - 0.5, y);
    expect(climbOption(k, e, row)).toMatchObject({ enabled: false, reason: CLIMB_WORDS.refusal.means });
    // Lua: `world.spawn` of a ladder where it leans on nothing gives nil.
    const host = (k as unknown as { makeHost: () => { spawn_module: (m: string, x: number, y: number) => number | undefined } }).makeHost();
    expect(host.spawn_module(LADDER, e - 4.5, y)).toBeUndefined();
    const leaned = host.spawn_module(LADDER, e - 0.6, y);
    expect(leaned).toBeTypeOf('number');
    expect(k.ladderFace(leaned!)).toMatchObject({ col: e - 1, toCol: e });
    expect(climbOption(k, e, row)).toMatchObject({ label: LADDER_WORDS.up, enabled: true });
  }, 120_000);

  it('the Cartographer: told of the ladder; a plan puts it at the foot of a face, leaned, or nowhere', async () => {
    const k = await boot(plateau(8));
    expect(k.catalog().find((c) => c.id === LADDER)).toMatchObject({ kind: 'ladder' });
    expect(LADDER_LINE).toMatch(/rung ladder/);
    // A plan that asks for a ladder in a place with the plateau: made again, the ladder is at the foot of one of its faces, leaned on it.
    const apply = (ch: Chunk) => (k as unknown as { applyPlan: (c: Chunk, p: NonNullable<Chunk['plan']>) => void }).applyPlan(ch, ch.plan!);
    const ladders = () => k.ecs.query('module', 'pos', 'chunk').filter((id) => k.ecs.get(id, 'module').id === LADDER);
    const ch = planned(k).find((c) => c.cx === 0 && c.cy === 0) ?? planned(k)[0];
    ch.plan!.objects = [...ch.plan!.objects.filter((o) => o.module !== LADDER), { module: LADDER, where: 'outside' }];
    apply(ch);
    const put = ladders().filter((id) => k.ecs.get(id, 'chunk').key === ch.key);
    expect(put).toHaveLength(1);
    const face = k.ladderFace(put[0])!;
    expect(face).toBeDefined();
    expect(face.rise).toBeGreaterThan(STEP);
    expect(face.rise).toBeLessThanOrEqual(CLIMB);
    // The same plan, the same ladder (the place is made again deterministically).
    const at = { ...k.ecs.get(put[0], 'pos') };
    apply(ch);
    const again = ladders().filter((id) => k.ecs.get(id, 'chunk').key === ch.key);
    expect(again.map((id) => k.ecs.get(id, 'pos'))).toEqual([at]);
    // A flat world: the plan asks, the kernel puts none.
    const flat = await boot(() => 0);
    const fch = planned(flat)[0];
    fch.plan!.objects = [...fch.plan!.objects, { module: LADDER, where: 'outside' }];
    (flat as unknown as { applyPlan: (c: Chunk, p: NonNullable<Chunk['plan']>) => void }).applyPlan(fch, fch.plan!);
    expect(flat.ecs.query('module').filter((id) => flat.ecs.get(id, 'module').id === LADDER)).toEqual([]);
  }, 120_000);
});

describe('the rung ladder in a multiplayer game (T610, V-047)', () => {
  it('the server climbs it on its world: the mirror asks from the ladder, the server carries; without it the server refuses', async () => {
    const w = await many(plateau(8));
    const { col: e, row } = edgeOf(w.k, 8, near)!;
    w.put(e - 0.5, row + 0.5);
    // No ladder on the server yet: the mirror's climb is refused there.
    const refused = await new Promise<{ ok: boolean }>((done) => {
      w.c.onMessage((m) => void (m.t === 'result' && m.seq === 71 && done(m)));
      w.c.send({ t: 'tile', seq: 71, col: e, row, action: CLIMB_ACTION });
      w.frames(2);
    });
    expect(refused.ok).toBe(false);
    // The ladder on the server's world comes into the mirror, leaned as there.
    putLadder(w.k, e - 0.5, row + 0.5);
    w.frames(12);
    // (The offline Cartographer may have put ladders of its own where a place keeps an enclave: the one on this face.)
    const mine = w.mirror.ecs.query('module', 'pos').find((id) => w.mirror.ecs.get(id, 'module').id === LADDER && w.mirror.ladderFace(id)?.col === e - 1 && w.mirror.ladderFace(id)?.row === row);
    expect(mine).toBeDefined();
    expect(w.mirror.ladderFace(mine!)).toMatchObject({ col: e - 1, row, toCol: e, toRow: row });
    const asked = w.mirror.performMenu(`t:${CLIMB_ACTION}`, mine!, e - 1, row);
    w.frames(2);
    await asked;
    expect(w.k.carriedBody('anna')).toBe(true);
    w.frames(60 * 5);
    const { server, mirror } = w.where();
    expect(level(w.k, Math.floor(server.x), row)).toBe(level(w.k, e, row));
    expect(Math.hypot(server.x - mirror.x, server.y - mirror.y)).toBeLessThan(0.1);
  }, 180_000);
});
