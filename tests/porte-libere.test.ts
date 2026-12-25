// T810: davanti a ogni porta si passa — il mobile sulla soglia (dentro e fuori, con ciò che l'anta spazza),
// il gradino oltre STEP davanti alla porta, l'acqua davanti alla porta (luogo nuovo: gira o vuoto; luogo già visto:
// passerella dove basta, disabitata dove non basta), e la tappa intermedia di `routeStep` oltre 60 caselle.

import { describe, expect, it } from 'vitest';
import { bundledFiles } from '../src/kernel/bundle';
import { MemoryChunks } from '../src/kernel/chunks';
import { isCrossingTerrain } from '../src/kernel/crossings';
import { DOOR_CLEAR, touchesDoorZone, type DoorZone } from '../src/kernel/moving';
import { BODY_R } from '../src/kernel/forms';
import { Kernel } from '../src/kernel/kernel';
import { STEP } from '../src/kernel/network';
import type { Individual } from '../src/kernel/npc/model';
import { memoryStore } from '../src/kernel/repo';
import type { FileMap, Manifest } from '../src/kernel/types';
import { DT, steady } from './world';

/** A 4×4 Medium house at 16 vpt whose door is offset to the left of the south front wall (like `casa-comune-medium-46b6acf9`). */
const OFFSET_DOOR_HOUSE = `<sequence values="BFWROh" size="64 64 42">
  <color symbol="F" value="8a6a48" name="pavimento"/>
  <color symbol="W" value="b9bcbf" name="muro"/>
  <color symbol="R" value="4b4f55" name="tetto"/>
  <color symbol="O" value="6b4a2e" name="porta"/>
  <color symbol="h" hidden="True" name="porta aperta"/>
  <box at="32 32 0" size="58 58 2" color="F"/>
  <box at="32 4 2" size="58 3 36" color="W"/>
  <box at="32 60 2" size="58 3 36" color="W"/>
  <box at="4 32 2" size="3 58 36" color="W"/>
  <box at="60 32 2" size="3 58 36" color="W"/>
  <box at="16 60 2" size="13 3 32" color="O"/>
  <box at="32 32 38" size="58 58 3" color="R"/>
  <action name="open" label="Apri la porta"><all in="O" out="h"/></action>
  <action name="close" label="Chiudi la porta"><all in="h" out="O"/></action>
</sequence>`;

/** A solid 1×1 piece of furniture (16×16×18 voxels at 16 vpt). */
const SOLID_LOOM = `<sequence values="BM" size="16 16 18">
  <color symbol="M" value="8a5a32" name="legno"/>
  <box at="8 8 0" size="14 14 16" color="M"/>
</sequence>`;

const LOOM_MANIFEST: Manifest = {
  id: 'obj.telaio-prova',
  name: 'Telaio di prova',
  kind: 'entity',
  version: '0.1.0',
  description: 'Un telaio pesante di legno.',
  logic: 'logic.lua',
  appearance: { model: 'telaio-prova', glyph: 'T', color: '#8a5a32' },
  physics: { solid: true, radius: 0.45 },
  actions: [],
};

const RESIDENT_MANIFEST: Manifest = {
  id: 'npc.abitante-prova',
  name: 'Abitante di prova',
  kind: 'entity',
  version: '0.1.0',
  description: 'Un abitante del luogo.',
  logic: 'logic.lua',
  appearance: { model: 'contadina', glyph: 'A', color: '#e8c07a' },
  physics: { solid: false, radius: 0.22, speed: 1.6 },
  actions: [],
  persona: 'Abitante di prova.',
};

function filesWithFixtures(extraLayouts: Record<string, unknown> = {}, extraFiles: FileMap = {}): FileMap {
  const idx = JSON.parse(bundledFiles['models/index.json']);
  idx['casa-porta-decentrata'] = { class: 'structure', size: 'medium', vpt: 16 };
  idx['telaio-prova'] = { class: 'furniture', vpt: 16 };
  const layouts = JSON.parse(bundledFiles['modules/world.layouts/manifest.json']);
  Object.assign(layouts.layouts, extraLayouts);
  const cfg = JSON.parse(bundledFiles['universe.json']);
  cfg.ai = { ...cfg.ai, maxModels: 0 };
  return {
    ...bundledFiles,
    'universe.json': JSON.stringify(cfg, null, 2) + '\n',
    'models/index.json': JSON.stringify(idx, null, 2) + '\n',
    'models/casa-porta-decentrata.xml': OFFSET_DOOR_HOUSE,
    'models/telaio-prova.xml': SOLID_LOOM,
    'modules/obj.telaio-prova/manifest.json': JSON.stringify(LOOM_MANIFEST, null, 2) + '\n',
    'modules/obj.telaio-prova/logic.lua': '',
    'modules/npc.abitante-prova/manifest.json': JSON.stringify(RESIDENT_MANIFEST, null, 2) + '\n',
    'modules/npc.abitante-prova/logic.lua': '',
    'modules/world.layouts/manifest.json': JSON.stringify(layouts, null, 2) + '\n',
    ...extraFiles,
  };
}

/** Walks straight through a door from outside (`t = -1.2`) to inside (`t = 1.0`), as `entra.ts` measures it. */
function doorWalksThrough(k: Kernel, sid: number, r = BODY_R): boolean {
  const priv = k as any;
  const s = priv.solidOwners.get(sid);
  const doors: Array<{ x: number; y: number; nx: number; ny: number; ux: number; uy: number }> = s ? priv.doorSpotsOf(s) : [];
  if (!doors.length) return false;
  const c = k.ecs.get(sid, 'pos');
  return doors.some((d) => {
    const side = Math.sign((c.x - d.x) * d.nx + (c.y - d.y) * d.ny) || 1;
    for (let u = -0.2; u <= 0.2001; u += 0.05) {
      let z = k.floorAsWay(d.x - d.nx * side * 1.2, d.y - d.ny * side * 1.2);
      let ok = true;
      for (let t = -1.2; t <= 1.001; t += 0.05) {
        const x = d.x + d.nx * side * t + d.ux * u;
        const y = d.y + d.ny * side * t + d.uy * u;
        if (!k.freeAsWay(x, y, r, z)) {
          ok = false;
          break;
        }
        z = k.floorAsWay(x, y, z);
      }
      if (ok) return true;
    }
    return false;
  });
}

async function waitForms(k: Kernel): Promise<void> {
  for (let i = 0; i < 60; i++) {
    k.tick(DT);
    await new Promise((r) => setImmediate(r));
    const waiting = k.ecs.query('form').filter((id) => {
      const fc = k.ecs.get(id, 'form');
      return !k.forms.ready(fc.model, fc.seed, fc.tint, fc.stratum);
    });
    if (!waiting.length && i > 10) break;
  }
  for (let i = 0; i < 10; i++) {
    k.tick(DT);
    await new Promise((r) => setImmediate(r));
  }
}

describe('T810 — Causa 1: il mobile lascia libera la soglia di ogni porta', () => {
  it('placeInside, insideWalk e spotFailure rispettano doorSpotsOf (anche a porta chiusa), e un mobile senza posto non si posa', async () => {
    const files = filesWithFixtures();
    const k = await Kernel.boot({ files, store: memoryStore(), ai: steady() });
    await k.planAhead(0, 0);
    await waitForms(k);
    const ch = k.chunks.get('0,0')!;
    const priv = k as any;

    // Clear starter chunk entities and make chunk 0,0 flat meadow so we control the exact lot and doors.
    for (const id of k.ecs.query('chunk')) if (k.ecs.get(id, 'chunk').key === ch.key) k.ecs.destroy(id);
    const S = k.config.chunkSize;
    ch.tiles = 'g'.repeat(S * S);
    ch.lots = [{ x0: 6, y0: 6, x1: 9, y1: 9, floor: [7 * S + 7, 7 * S + 8, 8 * S + 7, 8 * S + 8], walls: [], doors: [9 * S + 9] }];
    ch.version++;
    priv.rebuildSolids();

    // Spawn the offset-door house centered at (8, 8), facing south (yaw = 0).
    // Lot door is at (9, 9) => (9.5, 9.5), while the model's real door is on the left of the south wall (~7.0, 9.8).
    const sid = k.ecs.spawn({
      pos: { x: 8, y: 8 },
      body: { r: 0.5, solid: true },
      structure: { concept: 'casa di prova', class: 'structure', size: 'medium', model: 'casa-porta-decentrata', stage: 1 },
      form: { model: 'casa-porta-decentrata', seed: 1, yaw: 0 },
      chunk: { key: ch.key },
      origin: { key: '0,0#s0' },
    });
    await k.forms.settled('casa-porta-decentrata', 1);
    await k.forms.settled('telaio-prova', 1);
    priv.rebuildSolids();

    const s = priv.solidOwners.get(sid);
    const door = priv.doorSpotsOf(s)[0];
    expect(door).toBeDefined();
    expect(door.open).toBe(false);
    expect(doorWalksThrough(k, sid)).toBe(true);

    // 1) spotFailure must reject placing a solid furniture piece directly outside `doorSpotsOf` (even though `lot.doors` is elsewhere!).
    const loom = k.modules.get('obj.telaio-prova')!;
    const loomFc = { model: 'telaio-prova', seed: 1, yaw: 0 };
    const outsideFront = { x: door.x + door.nx * 0.6, y: door.y + door.ny * 0.6 };
    expect(priv.spotFailure(loom.manifest, loomFc, outsideFront.x, outsideFront.y)).toBe('door');

    // 2) placeInside must never place a solid object blocking the real door (behind `doorSpotsOf`) — test by filling all points
    //    except the doorway area and checking that either a non-blocking spot is chosen or nothing is spawned (never fallback!).
    const spawned: Array<{ x: number; y: number }> = [];
    // Restrict interiorPoints temporarily to points right behind the real door (distance ~0.6 from doorSpotsOf, > 1.5 from lot.doors (9.5,9.5)).
    const realInterior = priv.interiorPoints.bind(k);
    priv.interiorPoints = (id: number) => (id === sid ? [{ x: door.x, y: door.y - 0.55 }] : realInterior(id));
    await priv.placeInside(
      ch,
      sid,
      { x: 8, y: 8 },
      (x: number, y: number) => {
        spawned.push({ x, y });
        return k.spawnModuleEntity(loom, x, y, ch.key, '0,0#test-loom');
      },
      true,
      () => false, // no valid `beside` tile either
      false,
      loomFc,
      false,
    );
    priv.interiorPoints = realInterior;
    priv.rebuildSolids();
    // With no valid spot inside (only the doorway) and no `beside` spot, the furniture must NOT be spawned at all,
    // and the door must remain walkable.
    expect(spawned).toEqual([]);
    expect(doorWalksThrough(k, sid)).toBe(true);

    // 3) Outdoor solid spawned directly in front of the real door moves clear via `clearOutdoorDoor`.
    const outEid = k.spawnModuleEntity(loom, outsideFront.x, outsideFront.y, ch.key, '0,0#o99')!;
    priv.rebuildSolids();
    expect(doorWalksThrough(k, sid)).toBe(false);
    await priv.clearOutdoorDoor(ch, outEid, loom, '0,0#o99', [sid]);
    expect(doorWalksThrough(k, sid)).toBe(true);
    const movedPos = k.ecs.get(outEid, 'pos');
    expect(Math.hypot(movedPos.x - outsideFront.x, movedPos.y - outsideFront.y)).toBeGreaterThan(0.5);
  }, 60_000);

  it('touchesDoorZone rispetta entrambi i lati della porta e l’arco spazzato dall’anta (leafSweep)', () => {
    const zone: DoorZone = {
      frame: { x: 10, y: 10, ux: 1, uy: 0, nx: 0, ny: 1, half: 0.4, thick: 0.06, floor: 0 },
      sweep: { x: 10.35, y: 10.45, ux: 0, uy: 1, nx: 1, ny: 0, half: 0.45, thick: 0.45, floor: 0 },
    };
    // Front and back of the opening within DOOR_CLEAR
    expect(touchesDoorZone(zone, 10, 10 + DOOR_CLEAR - 0.1, 0, 0)).toBe(true);
    expect(touchesDoorZone(zone, 10, 10 - DOOR_CLEAR + 0.1, 0, 0)).toBe(true);
    // Inside the leaf sweep arc
    expect(touchesDoorZone(zone, 10.7, 10.8, 0, 0)).toBe(true);
    // Different storey -> does not touch
    expect(touchesDoorZone(zone, 10, 10.2, 0, 3)).toBe(false);
    // Far aside of the wall -> clear
    expect(touchesDoorZone(zone, 12.5, 10, 0, 0)).toBe(false);
  });
});

describe('T810 — Causa 2: un gradino oltre STEP davanti alla porta si raccorda alla rete', () => {
  it('un lotto con un dislivello di 3 livelli (0,75 caselle) davanti alla porta si unisce alla rete entro STEP', async () => {
    const oneHouse = {
      'casa-collina': {
        name: 'Casa sulla collina',
        description: 'Una casa su una terrazza.',
        environment: 'mixed',
        program: {
          type: 'sequence',
          children: [
            { type: 'prl', rules: [{ in: 'twr', out: 'ggg' }] },
            { type: 'one', symmetry: 'none', rules: [{ in: 'gggggg/gggggg/gggggg/gggggg/gggggg/gggggg', out: '******/*hhhh*/*hffh*/*hffh*/*hhdh*/******' }], steps: 1 },
          ],
        },
      },
    };
    const files = filesWithFixtures(oneHouse);
    const chunks = new MemoryChunks();
    const k = await Kernel.boot({ files, store: memoryStore(), ai: steady(), chunks });
    const priv = k as any;
    const S = k.config.chunkSize;
    // Save a plan with our single-house layout on chunk 0,0.
    await k.planAhead(0, 0);
    const ch0 = k.chunks.get('0,0')!;
    ch0.draft = 'g'.repeat(S * S);
    const plan = {
      place: { name: 'Collina', description: 'Una casa su un gradino.' },
      layout: 'casa-collina',
      objects: [],
      ground: [],
      fresh: [],
      runes: [],
      structures: [{ concept: 'casa-porta-decentrata', size: 'medium', model: 'casa-porta-decentrata' }],
      vpt: 16,
      swim: true,
      cuts: true,
      metric: true,
    };
    priv.applyPlan(ch0, plan);
    await waitForms(k);
    expect(ch0.lots.length).toBe(1);
    const lot = ch0.lots[0];
    const sid = k.ecs.query('structure', 'origin').find((e) => k.ecs.get(e, 'origin').key === '0,0#s0')!;
    // Create a 3-level (0.75-tile > STEP) drop right outside the south front of the lot (while the north/back stays at 0).
    k.syntheticRise((_col, row) => (row > lot.y1 ? -3 : 0));
    await waitForms(k);
    const lotLv = priv.levelAtTile(lot.x0, lot.y1);
    for (let c = lot.x0; c <= lot.x1; c++) {
      const frontLv = priv.levelAtTile(c, lot.y1 + 1);
      expect(Math.abs(frontLv - lotLv), `casella (${c},${lot.y1 + 1}) davanti alla porta`).toBeLessThanOrEqual(STEP);
    }
    expect(doorWalksThrough(k, sid)).toBe(true);
  }, 60_000);
});

describe('T810 — Causa 3: l’acqua davanti alla porta (luogo nuovo vs già visto)', () => {
  // Layout where a 4×4 house has its south door facing water `w` while its west wall touches dry meadow `g`.
  const CANAL_HOUSE_LAYOUT = {
    'casa-sul-canale': {
      name: 'Casa sul canale',
      description: 'Una casa con la porta a sud verso il canale e la terra a ovest.',
      environment: 'mixed',
      program: {
        type: 'sequence',
        children: [
          { type: 'prl', rules: [{ in: 'tr', out: 'gg' }] },
          // Paint the bottom half as canal water `w` except the western strip, and place a house whose south door hits `w`.
          {
            type: 'one',
            symmetry: 'none',
            rules: [
              {
                in: 'ggggggg/ggggggg/ggggggg/ggggggg/ggggggg/ggggggg/ggggggg',
                out: 'gwwwwwg/ghhhhwg/ghffhwg/ghffhwg/ghhdhwg/gwwwwwg/gwwwwwg',
              },
            ],
            steps: 1,
          },
        ],
      },
    },
    'casa-su-isola': {
      name: 'Casa circondata dall’acqua',
      description: 'Una casa circondata dall’acqua da ogni lato.',
      environment: 'mixed',
      program: {
        type: 'sequence',
        children: [
          { type: 'prl', rules: [{ in: 'tr', out: 'gg' }] },
          {
            type: 'one',
            rules: [
              {
                in: 'gggggg/gggggg/gggggg/gggggg/gggggg/gggggg',
                out: 'wwwwww/whhhhw/whffhw/whffhw/whhdhw/wwwwww',
              },
            ],
            steps: 1,
          },
        ],
      },
    },
  };

  it('in un luogo nuovo: gira la porta verso la terra percorribile, oppure lascia vuoto il lotto se è tutto acqua', async () => {
    const files = filesWithFixtures(CANAL_HOUSE_LAYOUT);
    const k = await Kernel.boot({ files, store: memoryStore(), ai: steady() });
    const priv = k as any;
    const S = k.config.chunkSize;
    await k.planAhead(0, 0);
    const ch = k.chunks.get('0,0')!;
    ch.draft = 'g'.repeat(S * S);

    // 1) South door faces `w`, west wall touches `g` -> in a new place, the house turns west onto `g`.
    const newPlan = {
      place: { name: 'Sul canale', description: 'Nuovo.' },
      layout: 'casa-sul-canale',
      objects: [],
      ground: [],
      fresh: [],
      runes: [],
      structures: [{ concept: 'casa-porta-decentrata', size: 'medium', model: 'casa-porta-decentrata' }],
    };
    priv.finishPlan(ch, newPlan);
    priv.applyPlan(ch, newPlan);
    await waitForms(k);
    expect(ch.lots.length).toBe(1);
    const sid = k.ecs.query('structure', 'origin').find((e) => k.ecs.get(e, 'origin').key === '0,0#s0')!;
    // Facing west (-PI/2) instead of south (0) into water.
    expect(k.ecs.get(sid, 'form').yaw).toBeCloseTo(-Math.PI / 2);
    expect(doorWalksThrough(k, sid)).toBe(true);

    // 2) Surrounded by water on all 4 sides -> in a new place, the lot stays empty (no structure).
    const islandPlan = {
      place: { name: 'Isolotto', description: 'Nuovo.' },
      layout: 'casa-su-isola',
      objects: [],
      ground: [],
      fresh: [],
      runes: [],
      structures: [{ concept: 'casa-porta-decentrata', size: 'medium', model: 'casa-porta-decentrata' }],
    };
    priv.finishPlan(ch, islandPlan);
    priv.applyPlan(ch, islandPlan);
    await waitForms(k);
    expect(ch.lots.length).toBe(0);
  }, 60_000);

  it('in un luogo già visto: posa una passerella dove basta; dove non basta la casa resta com’è e nessuno ci va ad abitare', async () => {
    // 1) Already-seen place with a 1-tile canal in front of the door (like `orichalcum 2,0#s0`), NO `hydro` and NO `footDoors`.
    const oneTileCanal = {
      'canale-stretto': {
        name: 'Canale stretto',
        description: 'Una casa con una fila d’acqua davanti alla porta.',
        environment: 'mixed',
        program: {
          type: 'sequence',
          children: [
            { type: 'prl', rules: [{ in: 'tr', out: 'gg' }] },
            {
              type: 'one',
              symmetry: 'none',
              rules: [
                {
                  in: 'gggggg/gggggg/gggggg/gggggg/gggggg/gggggg',
                  out: 'wwwwww/whhhhw/whffhw/whffhw/whhdhw/wwwwww',
                },
              ],
              steps: 1,
            },
          ],
        },
      },
    };
    const files = filesWithFixtures(oneTileCanal);
    const k = await Kernel.boot({ files, store: memoryStore(), ai: steady() });
    const priv = k as any;
    const S = k.config.chunkSize;
    await k.planAhead(0, 0);
    const ch = k.chunks.get('0,0')!;
    ch.draft = 'g'.repeat(S * S);

    // Saved plan (no `footDoors`, no `hydro`): 1 tile of `w` separates the south door from the meadow below.
    const seenBridge = {
      place: { name: 'Lavatoio sul canale', description: 'Già visto.' },
      layout: 'canale-stretto',
      objects: [],
      ground: [],
      fresh: [],
      runes: [],
      structures: [{ concept: 'casa-porta-decentrata', size: 'medium', model: 'casa-porta-decentrata' }],
      vpt: 16,
      swim: true,
      cuts: true,
    };
    priv.applyPlan(ch, seenBridge);
    await waitForms(k);
    expect(ch.lots.length).toBe(1);
    const b1 = ch.lots[0];
    const d1 = b1.doors[0];
    const frontCode = ch.tiles[d1 + S];
    expect(isCrossingTerrain(k.palette[frontCode])).toBe(true);
    expect(k.palette[frontCode].id).toBe('footbridge');
    const sid1 = k.ecs.query('structure', 'origin').find((e) => k.ecs.get(e, 'origin').key === '0,0#s0')!;
    expect(doorWalksThrough(k, sid1)).toBe(true);

    // 2) Already-seen place where a 3-level cliff + water isolates the house (like `orichalcum 2,1#s0`):
    //    no footbridge suffices -> house stays, and residents are NOT assigned to live/sleep in it.
    k.syntheticRise((col, row) => {
      const lot = ch.lots[0];
      return col >= lot.x0 && col <= lot.x1 && row >= lot.y0 && row <= lot.y1 ? 4 : 0;
    });
    // Re-apply seen plan on a chunk where the water around the lot is > STEP below the lot so no footbridge can land.
    // Force an unreachable house inside a walled pen opening only into open water (like `thalassa -2,1#s0`: `h` wall is never carved by layout).
    const walledLayout = {
      'casa-isolata': {
        name: 'Casa isolata',
        description: 'Chiusa da un recinto verso il mare aperto.',
        environment: 'mixed',
        program: {
          type: 'sequence',
          children: [
            { type: 'prl', rules: [{ in: 'twr', out: 'ggg' }] },
            {
              type: 'one',
              symmetry: 'none',
              rules: [
                {
                  in: 'gggggggg/gggggggg/gggggggg/gggggggg/gggggggg/gggggggg/gggggggg/gggggggg',
                  out: 'hhhhhhhh/hggggggh/hghhhhgh/hghffhgh/hghffhgh/hghhdhgh/hggggggh/hhhhhhhh',
                },
              ],
              steps: 1,
            },
          ],
        },
      },
    };
    const k2 = await Kernel.boot({ files: filesWithFixtures(walledLayout), store: memoryStore(), ai: steady() });
    const priv2 = k2 as any;
    await k2.planAhead(0, 0);
    const ch2 = k2.chunks.get('0,0')!;
    ch2.draft = 'g'.repeat(S * S);
    const seenIsolated = {
      place: { name: 'Isolotto chiuso', description: 'Già visto.' },
      layout: 'casa-isolata',
      objects: [],
      ground: [],
      fresh: [],
      runes: [],
      structures: [{ concept: 'casa-porta-decentrata', size: 'medium', model: 'casa-porta-decentrata' }],
      vpt: 16,
      swim: true,
      cuts: true,
    };
    priv2.applyPlan(ch2, seenIsolated);
    await waitForms(k2);
    // The house stays as it is (already seen), with no footbridge (none suffices).
    expect(ch2.lots.length).toBe(1);
    const lot2 = ch2.lots[0];
    expect([...ch2.tiles].some((c) => isCrossingTerrain(k2.palette[c]))).toBe(false);
    // Spawn a resident outside on dry land in chunk 0,0: `placeFor` must NOT send them into the isolated house.
    const resident = k2.spawnModuleEntity(k2.modules.get('npc.abitante-prova')!, 1.5, 1.5, ch2.key, '0,0#o0')!;
    const id2: Individual = { name: 'Teresa', kind: 'npc.abitante-prova', species: 'person', gender: 'female', job: 'pescatrice', family: [], routine: [], origin: '0,0#o0', carries: [] };
    const homeSpot = (k2.npc as any).places.placeFor(resident, id2, 'home', 'sleep');
    if (homeSpot) {
      const hc = Math.floor(homeSpot.x), hr = Math.floor(homeSpot.y);
      const inIsolatedLot = hc >= lot2.x0 && hc <= lot2.x1 && hr >= lot2.y0 && hr <= lot2.y1;
      expect(inIsolatedLot).toBe(false);
    }
    // Even if the only `p` (path) tiles in the chunk lie inside the isolated lot (like `orichalcum 2,1`),
    // `where === 'square'` picks an on-foot free tile outside rather than the isolated lot.
    const chars = [...ch2.tiles].map((c) => (c === 'p' ? 'g' : c));
    chars[lot2.y0 * S + lot2.x0] = 'p';
    ch2.tiles = chars.join('');
    ch2.version++;
    const sqSpot = (k2.npc as any).places.placeFor(resident, id2, 'square');
    expect(sqSpot).toBeDefined();
    const sc = Math.floor(sqSpot!.x), sr = Math.floor(sqSpot!.y);
    expect(sc >= lot2.x0 && sc <= lot2.x1 && sr >= lot2.y0 && sr <= lot2.y1).toBe(false);
  }, 60_000);
});

describe('T810 — Causa 4: un animale oltre 60 caselle dalla meta trova una tappa intermedia', () => {
  it('routeStep oltre 60 caselle in luoghi caricati guida fino alla meta senza restituire undefined; oltre il raggio caricato resta undefined', async () => {
    const files = filesWithFixtures();
    const k = await Kernel.boot({ files, store: memoryStore(), ai: steady() });
    const S = k.config.chunkSize;
    // Plan a horizontal corridor of 5 chunks (90 tiles wide) and make them open meadow.
    for (const cx of [-2, -1, 0, 1, 2]) {
      await k.planAhead(cx, 0);
      const ch = k.chunks.get(`${cx},0`)!;
      ch.tiles = 'g'.repeat(S * S);
      ch.lots = [];
      ch.version++;
    }
    (k as any).rebuildSolids();
    k.npc.forgetWays();

    const start = { x: -2 * S + 2.5, y: 9.5 };
    const goal = { x: 2 * S + 14.5, y: 9.5 };
    expect(Math.hypot(goal.x - start.x, goal.y - start.y)).toBeGreaterThan(75);

    // Walking step by step with `routeStep` crosses > 75 tiles and reaches the goal.
    let x = start.x, y = start.y;
    let reached = false;
    for (let i = 0; i < 400; i++) {
      const next = k.npc.routeStep(x, y, goal.x, goal.y, BODY_R);
      expect(next, `passo ${i} da (${x.toFixed(1)},${y.toFixed(1)})`).toBeDefined();
      const d = Math.hypot(next!.x - x, next!.y - y);
      if (d > 1e-6) {
        const step = Math.min(0.5, d);
        x += ((next!.x - x) / d) * step;
        y += ((next!.y - y) / d) * step;
      }
      if (Math.hypot(goal.x - x, goal.y - y) < 1.5) {
        reached = true;
        break;
      }
    }
    expect(reached).toBe(true);

    // Beyond the loaded world / absurd distance still returns undefined immediately.
    expect(k.npc.routeStep(start.x, start.y, start.x + 500, start.y, BODY_R)).toBeUndefined();
  }, 60_000);
});
