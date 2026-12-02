// The dive (T481, ADR-0323: the row 8 of T459, R5, `docs/design/terreno-3d.md` § 3.3). Where the wanderer swims over a seabed deep enough
// (the true relief of ADR-0256, ADR-0259), «Immergiti» takes the body under the surface and down to the bed, holding the breath (T446's
// oxygen, in any world for the dive); what lies on the bed is reached only so, from the menu as from a client's message; «Risali» or Space
// brings it up, the breath over brings it up by itself, and under the water nothing above it is reached. The relief of today (`Hills`) has
// no seabed: no dive. In a multiplayer game the server dives too, keeps the depth and says it of the others (`OtherView.dive`). No model is called.

import { describe, expect, it } from 'vitest';
import { Kernel } from '../src/kernel/kernel';
import { bundledFiles } from '../src/kernel/bundle';
import { memoryStore } from '../src/kernel/repo';
import { MockAiModels } from '../src/kernel/ai/mock';
import { SWIM_FEET, SWIM_SINK, WATERLINE } from '../src/kernel/swim';
import { DIVE_ACTION, DIVE_DEPTH, DIVE_DOWN, DIVE_UP, DIVE_WORDS, diveGrain, divesAt, diveStep, MAX_DIVE, readDive, roomUnder, saneDive, SURFACE_ACTION } from '../src/kernel/dive';
import { CUT_ABOVE, underwaterAt, WATER_DIM_FLOOR, waterDimAt } from '../src/kernel/underground';
import { WATER_Y } from '../src/render/terrainmesh';
import { alone, besideOf, many, run, standAt } from './cala';

const diveOption = (k: Kernel, col: number, row: number) => k.tileMenu(col, row).options.find((o) => o.id === `t:${DIVE_ACTION}` || o.id === `t:${SURFACE_ACTION}`);

describe('the dive, pure (T481)', () => {
  it('goes under where the water is deep enough, down to the bed and up again, lifted by the bed, read without trusting it', () => {
    // The drawn surface and the swimming feet are the kernel's numbers (the renderer's `WATER_Y` is the waterline's opposite).
    expect(WATER_Y).toBe(-WATERLINE);
    expect(SWIM_FEET).toBeCloseTo(WATERLINE + SWIM_SINK, 9);
    expect(divesAt(0, -DIVE_DEPTH)).toBe(true);
    expect(divesAt(0, -DIVE_DEPTH + 0.25)).toBe(false);
    expect(divesAt(NaN, -5)).toBe(false);
    expect(roomUnder(0, -5)).toBeCloseTo(5 - SWIM_FEET, 9);
    expect(roomUnder(0, 0)).toBe(0);
    expect(roomUnder(0, -100)).toBe(MAX_DIVE);
    // Down at its pace to the bed, and not through it.
    const d = { depth: 0 };
    expect(diveStep(d, 3, 1)).toBe(false);
    expect(d.depth).toBeCloseTo(DIVE_DOWN, 9);
    expect(diveStep(d, 3, 10)).toBe(false);
    expect(d.depth).toBe(3);
    // The bed rises under the body: it lifts it at once; with no room under it the dive is over.
    expect(diveStep(d, 1, 0)).toBe(false);
    expect(d.depth).toBe(1);
    expect(diveStep(d, 0, 0.1)).toBe(true);
    // Up at its pace, over at the surface.
    const u = { depth: 2, up: true };
    expect(diveStep(u, 3, 0.5)).toBe(false);
    expect(u.depth).toBeCloseTo(2 - DIVE_UP * 0.5, 9);
    expect(diveStep(u, 3, 5)).toBe(true);
    // What Lua or the wire may have broken.
    expect(saneDive({ depth: NaN })).toBeUndefined();
    expect(saneDive({ depth: -1 })).toBeUndefined();
    expect(saneDive({ depth: 50, up: 'yes' })).toEqual({ depth: MAX_DIVE });
    expect(saneDive('deep')).toBeUndefined();
    expect(readDive(2.5)).toBe(2.5);
    for (const bad of [0, -1, MAX_DIVE + 1, NaN, Infinity, '2', null, {}]) expect(readDive(bad)).toBeUndefined();
    expect(diveGrain(1.13)).toBe(1.25);
    expect(diveGrain(-3)).toBe(0);
  });

  it('the cut under the water: the disc at the head once it is under the drawn surface; the light dims less than under the ground', () => {
    // The head out: no cut.
    expect(underwaterAt(3.5, 4.5, -1, 0)).toBeUndefined();
    const u = underwaterAt(3.5, 4.5, -3, -0.18)!;
    expect(u).toMatchObject({ cut: -3 + CUT_ABOVE, tile: { x: 3, y: 4 }, around: true, water: true });
    expect(u.depth).toBeCloseTo(2.82, 9);
    expect(underwaterAt(NaN, 0, -3, 0)).toBeUndefined();
    expect(waterDimAt(1)).toBe(1);
    expect(waterDimAt(100)).toBeCloseTo(WATER_DIM_FLOOR, 9);
    expect(waterDimAt(4)).toBeLessThan(1);
    expect(waterDimAt(4)).toBeGreaterThan(WATER_DIM_FLOOR);
  });
});

describe('the dive in a cove of the true relief (T481)', () => {
  it('«Immergiti» on the water takes the body down to the bed, holding the breath; there the chest is within reach, from the surface not', async () => {
    const { k, chest } = await alone();
    const at = besideOf(k, chest);
    standAt(k, at.x, at.y);
    run(k, 0.2);
    expect(k.swimming()).toBe(true);
    const col = Math.floor(at.x), row = Math.floor(at.y);
    const surface = k.groundAt(at.x, at.y), bed = k.bedAt(at.x, at.y);
    expect(surface - bed, 'the cove is deep').toBeGreaterThanOrEqual(DIVE_DEPTH + 1);
    // From the surface the chest on the bed is not reached: not in the menu, not taken, not opened by its action.
    expect(k.tileMenu(Math.floor(k.ecs.get(chest, 'pos').x), row).entity).not.toBe(chest);
    expect(k.acrossTheSurface(chest)).toBe(true);
    const said: string[] = [];
    k.bus.on('ui:message', (m) => said.push(String(m?.text ?? '')));
    await k.perform(chest, 'apri');
    expect(said).toContain(DIVE_WORDS.beneath);
    // The water's menu offers the dive.
    expect(diveOption(k, col, row)).toMatchObject({ label: DIVE_WORDS.down, enabled: true });
    expect(k.needs()!.oxygen, 'a world that does not count the breath').toBeUndefined();
    await k.performMenu(`t:${DIVE_ACTION}`, -1, col, row);
    expect(k.diving()).toMatchObject({ depth: 0, up: false });
    expect(said).toContain(DIVE_WORDS.under);
    // Under the water: no jump, no other dive, the breath held (the need is there for the dive), the menu says «Risali».
    expect(k.jump()).toBe(false);
    expect(k.dive()).toBe(false);
    run(k, 0.5);
    expect(k.breathing()).toBe(false);
    expect(k.needs()!.oxygen).toBeLessThan(100);
    expect(diveOption(k, col, row)).toMatchObject({ label: DIVE_WORDS.up, enabled: true });
    // Down to the bed at its pace: the feet on it.
    run(k, (surface - bed) / DIVE_DOWN + 0.5);
    const d = k.diving()!;
    expect(d.depth).toBeCloseTo(roomUnder(surface, bed), 5);
    expect(k.wandererPos().z).toBeCloseTo(bed, 5);
    expect(k.swimming()).toBe(true);
    // The renderer cuts the surface over the head, all around, the column of a tile of water its bed.
    const cut = k.underground();
    expect(cut).toMatchObject({ water: true, around: true });
    expect(cut!.cut).toBeLessThan(surface - WATERLINE);
    // There the chest is within reach, as the menu and E find it.
    expect(k.acrossTheSurface(chest)).toBe(false);
    expect(k.tileMenu(Math.floor(k.ecs.get(chest, 'pos').x), Math.floor(k.ecs.get(chest, 'pos').y)).entity).toBe(chest);
    // Space comes up (main.ts: «Risali»): up at its pace, then the breath again, and the need gone once full.
    await k.performMenu(`t:${SURFACE_ACTION}`, -1, col, row);
    expect(k.diving()!.up).toBe(true);
    run(k, d.depth / DIVE_UP + 0.3);
    expect(k.diving()).toBeUndefined();
    expect(k.swimming()).toBe(true);
    expect(k.breathing()).toBe(true);
    run(k, 6);
    expect(k.needs()!.oxygen).toBeUndefined();
    expect(k.acrossTheSurface(chest)).toBe(true);
  }, 120_000);

  it('under the water the body does not step ashore, nor reach what is above; the breath over, it comes up by itself, and may drown', async () => {
    const { k, chest } = await alone();
    const at = besideOf(k, chest);
    standAt(k, at.x, at.y);
    run(k, 0.2);
    expect(k.dive()).toBe(true);
    run(k, 1);
    // The land west of the cove: free to a swimmer at the surface, not to who is under the water.
    const S = k.config.chunkSize;
    const ch = k.chunkAt(at.x, at.y)!;
    const shore = { x: ch.cx * S + 6.5, y: at.y };
    expect(k.palette[k.tileAt(Math.floor(shore.x), Math.floor(shore.y))!]?.layer).not.toBe('liquid');
    const z = k.wandererPos().z;
    expect(k.bodyFree(shore.x, shore.y, 0.3, z)).toBe(false);
    expect(k.bodyFree(at.x, at.y, 0.3, z)).toBe(true);
    // A thing above the water is out of reach from under it.
    const said: string[] = [];
    k.bus.on('ui:message', (m) => said.push(String(m?.text ?? '')));
    const crate = k.spawnItem('item.corda', at.x + 0.4, at.y);
    k.tick(1 / 60);
    expect(k.acrossTheSurface(crate)).toBe(true);
    // The breath over: up by itself, said once.
    k.needs()!.oxygen = 0.01;
    k.tick(1 / 60);
    k.tick(1 / 60);
    expect(k.diving()?.up).toBe(true);
    expect(said.filter((s) => s === DIVE_WORDS.breathless)).toHaveLength(1);
    // Out of breath and of health under the water: drowned.
    const deaths: string[] = [];
    k.bus.on('ui:death', (e) => deaths.push(String(e?.cause ?? '')));
    k.needs()!.health = 0.5;
    k.needs()!.oxygen = 0;
    run(k, 1);
    expect(deaths.join(' ')).toContain('annegato');
  }, 120_000);

  it('out of breath or too tired nobody dives; the relief of today has no seabed, and no dive', async () => {
    const { k, chest } = await alone();
    const at = besideOf(k, chest);
    standAt(k, at.x, at.y);
    run(k, 0.2);
    const col = Math.floor(at.x), row = Math.floor(at.y);
    k.needs()!.oxygen = 10;
    expect(diveOption(k, col, row)).toMatchObject({ enabled: false, reason: DIVE_WORDS.refusal.breath });
    k.needs()!.oxygen = 100;
    k.needs()!.energy = 0;
    expect(diveOption(k, col, row)).toMatchObject({ enabled: false, reason: DIVE_WORDS.refusal.tired });
    expect(k.dive()).toBe(false);
    // On land, no dive in the menu.
    const S = k.config.chunkSize;
    const ch = k.chunkAt(at.x, at.y)!;
    standAt(k, ch.cx * S + 4.5, at.y);
    run(k, 0.2);
    expect(diveOption(k, ch.cx * S + 5, row)).toBeUndefined();

    // The seed's hills: a sea painted around the wanderer is swum, and has no seabed to dive to.
    const hills = await Kernel.boot({ files: bundledFiles, store: memoryStore(), ai: new MockAiModels() });
    hills.tick(1 / 60);
    hills.carpet()!.active = false;
    const hc = [...hills.chunks.values()][0]!;
    hc.tiles = Array.from({ length: S * S }, () => 'o').join('');
    hc.version++;
    standAt(hills, hc.cx * S + 9.5, hc.cy * S + 9.5);
    run(hills, 0.2);
    expect(hills.swimming()).toBe(true);
    expect(hills.diveOffer()).toBeUndefined();
    expect(diveOption(hills, hc.cx * S + 9, hc.cy * S + 10)).toBeUndefined();
    expect(hills.dive()).toBe(false);
  }, 120_000);
});

describe('the dive in a multiplayer game (T481): the server dives too', () => {
  it('the mirror dives at once and asks the server, which keeps the depth; the chest only for who dives to it; the others see how deep', async () => {
    const { k, mirror, frames, ask, chest, col, row, toldBruno } = await many();
    expect(mirror.swimming()).toBe(true);
    // From the surface the server refuses the chest on the bed, whatever the client says.
    const refused = await ask({ t: 'container', entity: chest, op: 'open' });
    expect(refused).toMatchObject({ ok: false, reason: DIVE_WORDS.beneath });
    // The dive from the mirror's menu: at once here, and on the server.
    const asked = mirror.performMenu(`t:${DIVE_ACTION}`, -1, col, row);
    expect(mirror.diving()).toBeDefined();
    frames(2);
    await asked;
    expect(mirror.diving()).toBeDefined();
    expect(k.as('anna', () => k.diving())).toBeDefined();
    frames(60 * 5);
    const serverDepth = k.as('anna', () => k.diving()!.depth);
    expect(serverDepth).toBeGreaterThan(2);
    expect(Math.abs(serverDepth - mirror.diving()!.depth)).toBeLessThan(0.3);
    // Bruno sees how deep she is, in levels: the server's dive, as the wire carries it to the others.
    const annaSeen = toldBruno();
    expect(annaSeen, 'Bruno has been told of Anna').toBeDefined();
    expect(readDive(annaSeen.dive)).toBeCloseTo(diveGrain(serverDepth), 5);
    // At the bottom the server lets her open the chest.
    const opened = await ask({ t: 'container', entity: chest, op: 'open' });
    expect(opened.ok).toBe(true);
    // A dive refused on the server ends in the mirror: Anna back at the surface on the server, the mirror asked to dive again is put back.
    k.as('anna', () => k.surface());
    frames(60 * 4);
    expect(k.as('anna', () => k.diving())).toBeUndefined();
    k.as('anna', () => (k.needs()!.oxygen = 5));
    frames(2);
    mirror.ecs.remove(mirror.wandererEntity, 'dive');
    mirror.needs()!.oxygen = 100;
    const again = mirror.performMenu(`t:${DIVE_ACTION}`, -1, col, row);
    frames(2);
    await again;
    expect(k.as('anna', () => k.diving())).toBeUndefined();
    expect(mirror.diving()).toBeUndefined();
  }, 180_000);
});
