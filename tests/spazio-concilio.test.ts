// Space in the Council and T437 physics primitives outside preset themes (T450, ADR-0332, docs/design/acqua-spazio.md § 2.9):
// the Space theme brings the void, stars, still artificial light, breath/oxygen, true relief and three planets; Genesis prompts
// (VOID_BIBLE, VOID_TERRAINS, VOID_ENVIRONMENTS, planet naming in genesis.atlas, oxygen items) and chunk.plan (PlanContext.planet)
// speak space while keeping rule 0 strict (no fourth-wall exceptions); role prompts, Council.context (natureSummary, paletteSummary),
// genesis.physics (air always open; custom-theme nature primitives), cartographer.environment, forge vehicles and EFFECTS_GUIDE
// make every T437 primitive usable in any world.

import { describe, expect, it } from 'vitest';
import { bundledFiles } from '../src/kernel/bundle';
import { CAPSULE, Kernel } from '../src/kernel/kernel';
import { MockAiModels } from '../src/kernel/ai/mock';
import type { TextCall } from '../src/kernel/ai/models';
import { memoryStore } from '../src/kernel/repo';
import { WORLD_THEMES } from '../src/kernel/themes';
import { metaBreak } from '../src/kernel/fourthwall';
import { natureSummary, paletteSummary, wordsOf } from '../src/kernel/agents/council';
import { VOID_BIBLE, VOID_TERRAINS } from '../src/kernel/agents/genesis';
import { VOID_ENVIRONMENTS } from '../src/kernel/agents/cartography';
import { EFFECTS_GUIDE } from '../src/kernel/agents/effects';
import { DEFAULT_NATURE, isVoid, terrainPhysics, VOID_CODE, voidTerrain } from '../src/kernel/nature';
import { dockOf, islandOf } from '../src/kernel/islands';
import { planetPlace } from '../src/kernel/planets';
import { vehicleFor, vehicleMediumIn, worldMedia } from '../src/kernel/vehicleclaim';
import type { TerrainDef } from '../src/kernel/types';

const S = 18;
const spaceTheme = WORLD_THEMES.find((t) => t.id === 'space')!;

class CapturingModels extends MockAiModels {
  calls: Array<{ task: string; system: string; prompt: string; schema?: unknown }> = [];
  overrides = new Map<string, (call: TextCall, fallback: () => Promise<string>) => unknown | Promise<unknown>>();

  async text(call: TextCall): Promise<string> {
    this.calls.push({ task: call.task ?? '', system: call.system, prompt: call.prompt, schema: call.schema });
    const fn = call.task ? this.overrides.get(call.task) : undefined;
    if (fn) {
      const a = await fn(call, () => super.text(call));
      return typeof a === 'string' ? a : JSON.stringify(a);
    }
    return super.text(call);
  }
}

describe('the Space theme and the fourth wall (T450, § 2.9)', () => {
  it('stays strictly inside the fourth wall, teaches concrete in-world vocabulary, and adds zero exceptions to metaBreak', () => {
    const words = wordsOf(bundledFiles);
    expect(metaBreak(spaceTheme.text, words)).toBeUndefined();
    expect(spaceTheme.text).toMatch(/course, chart/);
    expect(spaceTheme.text).toMatch(/screens, gauges/);
    expect(spaceTheme.text).toMatch(/radio, beacon and transmission/);
    // Rule 0 stays untouched: no exceptions per nature.
    expect(metaBreak('il programma di volo della navetta')).toBeTruthy();
    expect(metaBreak('connesso al server centrale')).toBeTruthy();
    expect(metaBreak("simulazione d'attracco in corso")).toBeTruthy();
  });

  it('role prompts of Physicist and Cartographer document every T437 primitive for any world', () => {
    const phys = bundledFiles['prompts/agents/physicist.md'];
    const cart = bundledFiles['prompts/agents/cartographer.md'];
    expect(phys).toContain('`cross`');
    expect(phys).toContain('`fatigue`');
    expect(phys).toContain('`reef`');
    expect(phys).toContain('`air`');
    expect(phys).toContain('Gravity (`0.2–2`');
    expect(phys).toContain('not only in sea or space settings');
    expect(cart).toContain('"air": false');
    expect(cart).toContain('Never write the void code `~`');
    expect(EFFECTS_GUIDE).toContain('oxygen');
  });
});

describe('Council context: natureSummary and rich paletteSummary (T450)', () => {
  it('omits natureSummary on default earth-like worlds and includes it when nature differs; paletteSummary reports void, swim and no air', () => {
    expect(natureSummary(bundledFiles)).toBe('');
    const cfg = JSON.parse(bundledFiles['universe.json']);
    const spaceFiles = { ...bundledFiles, 'universe.json': JSON.stringify({ ...cfg, nature: { ...DEFAULT_NATURE, ...spaceTheme.nature } }) };
    const summary = natureSummary(spaceFiles);
    expect(summary).toContain('## Nature of the world');
    expect(summary).toContain('void among the stars');
    expect(summary).toContain('starry void');
    expect(summary).toContain('still artificial light');
    expect(summary).toContain('count their oxygen');
    expect(summary).toContain('Planets reached by capsule');

    const pal: Record<string, TerrainDef> = {
      g: { name: 'prato', color: '#4f9a45', solid: false, cross: 'walk', layer: 'ground' },
      w: { name: 'torrente', color: '#3a78c8', solid: true, cross: 'swim', depth: 'shallow', speed: 0.4, layer: 'liquid' },
      y: { name: 'secca', color: '#3f8f8c', solid: true, cross: 'swim', depth: 'reef', speed: 0.4, fatigue: 5, layer: 'liquid' },
      e: { name: 'grata esterna', color: '#5c6672', solid: false, cross: 'walk', layer: 'ground', air: false },
      [VOID_CODE]: voidTerrain(),
    };
    const ps = paletteSummary(pal);
    expect(ps).toContain('swim (shallow)');
    expect(ps).toContain('swim (reef)');
    expect(ps).toContain('fatigue ×5');
    expect(ps).toContain('no air');
    expect(ps).toContain('void, no floor, no air');
  });
});

describe('offline Genesis of Space (T450)', () => {
  it('generates space terrains, airless grating, space environments, named planets, oxygen items and coherent station/asteroid/planet places', async () => {
    const models = new CapturingModels();
    models.latency = 0;
    const k = await Kernel.boot({ files: bundledFiles, store: memoryStore(), ai: models });
    expect(await k.runGenesis(spaceTheme.text)).toBe(true);

    // Space nature and named planets written into universe.json.
    expect(k.config.nature).toMatchObject({ geography: 'void', sky: 'stars', day: 0, oxygen: true, relief: 'true' });
    expect(k.planets()).toHaveLength(3);
    expect(k.planets().map((p) => p.name)).toEqual(['Aldora', 'Crios', 'Vespera']);
    expect(JSON.parse(k.repo.working['universe.json']).nature.planets.map((p: { name?: string }) => p.name)).toEqual(['Aldora', 'Crios', 'Vespera']);

    // Genesis prompts received the space blocks.
    expect(models.calls.find((c) => c.task === 'genesis.bible')?.prompt).toContain(VOID_BIBLE);
    expect(models.calls.find((c) => c.task === 'genesis.terrain')?.prompt).toContain(VOID_TERRAINS);
    expect(models.calls.find((c) => c.task === 'genesis.layouts')?.prompt).toContain(VOID_ENVIRONMENTS);

    // Palette has the void (~) and the airless outer grating (e).
    expect(isVoid(k.palette[VOID_CODE])).toBe(true);
    expect(k.palette.e).toMatchObject({ name: 'grata esterna', cross: 'walk', air: false });
    expect(terrainPhysics(k.palette.e).air).toBe(false);

    // Environments include station, hangar, greenhouse, airless asteroid mine, planetary colony.
    expect(Object.keys(k.content.layouts)).toEqual(expect.arrayContaining(['stazione', 'hangar', 'serra', 'miniera', 'colonia']));
    expect(k.content.layouts.miniera.air).toBe(false);

    // Oxygen items (tank + pressurized suit) were generated.
    const items = [...k.content.items.values()];
    expect(items.some((i) => (i.effects?.oxygen ?? 0) > 0)).toBe(true);
    expect(items.some((i) => (i.bonus?.breath ?? 0) >= 2)).toBe(true);

    // Council context carries the nature of the world to its agents.
    expect(k.council.context('physicist')).toContain('## Nature of the world');
    expect(k.council.context('cartographer')).toContain('Aldora');
    expect(k.council.context('sculptor')).not.toContain('## Nature of the world');

    // Plan the starting station, a neighbouring asteroid/station, and a planet surface place.
    await k.planAhead(0, 0);
    const startPlace = k.chunks.get('0,0')!;
    expect(startPlace.stage).toBe('planned');
    expect(startPlace.place?.name).not.toMatch(/Valmora/i);
    expect(startPlace.plan?.layout).toBe('stazione');

    // A planet place (band 1, Aldora): composed by the kernel with an environment and a name of this world (T668: no Cartographer is told of
    // the planet any more; the name is the reserve's, or the environment's).
    const pCx = planetPlace(1, S);
    await k.planAhead(pCx, 0);
    const planetChunk = k.chunks.get(`${pCx},0`)!;
    expect(planetChunk.stage).toBe('planned');
    expect(planetChunk.place?.name).toBeTruthy();
    expect(planetChunk.place?.name).not.toMatch(/Valmora/i);
    expect(Object.keys(k.content.layouts)).toContain(planetChunk.plan?.layout);
    // No place is a call (T668, ADR-0352): the kernel composes them from the library the Genesis wrote.
    expect(models.calls.some((c) => c.task === 'chunk.plan')).toBe(false);

    // Capsules are docked at the starting station landing and at the planet's spaceport.
    const d = dockOf(k.config.seed, islandOf(k.config.seed, 0, 0, 'void'))!;
    await k.planAhead(Math.floor(d.x / S), Math.floor(d.y / S));
    expect(k.ecs.query('vehicle').some((e) => k.ecs.get(e, 'module')?.id === CAPSULE)).toBe(true);
    expect(k.faults.list()).toEqual([]);
  }, 120_000);

  it('rejects planet names that break the fourth wall during genesis.atlas', async () => {
    const models = new CapturingModels();
    models.latency = 0;
    models.overrides.set('genesis.atlas', () => ({
      regions: [],
      planets: [
        { band: 1, name: 'Server Centrale' },
        { band: 2, name: 'Borealis' },
        { band: 3, name: 'Simulazione Tre' },
      ],
    }));
    const k = await Kernel.boot({ files: bundledFiles, store: memoryStore(), ai: models });
    expect(await k.runGenesis(spaceTheme.text)).toBe(true);
    expect(k.planets()[0].name).toBeUndefined();
    expect(k.planets()[1].name).toBe('Borealis');
    expect(k.planets()[2].name).toBeUndefined();
  }, 120_000);
});

describe('T437 physics primitives usable outside preset themes (T450)', () => {
  it('custom hand-written theme lets the Physicist set non-base air:false, gravity, oxygen, sky and day within kernel limits', async () => {
    const models = new CapturingModels();
    models.latency = 0;
    models.overrides.set('genesis.terrain', async (_call, fallback) => {
      const base = JSON.parse(await fallback()) as { terrains: Array<Record<string, unknown>> };
      return {
        ...base,
        terrains: [
          ...base.terrains,
          { code: 'x', name: 'mefite', description: 'fumarola tossica senza aria', color: '#6b7d3c', layer: 'ground', solid: false, speed: 0.7 },
        ],
      };
    });
    models.overrides.set('genesis.physics', () => ({
      terrains: [{ code: 'x', cross: 'walk', speed: 0.6, air: false }],
      gravity: 0.4,
      oxygen: true,
      sky: 'stars',
      day: 300,
    }));
    const k = await Kernel.boot({ files: bundledFiles, store: memoryStore(), ai: models });
    expect(await k.runGenesis('# Theme: The Sunken Caverns of Low Weight\n\nDeep mines with toxic vents under a starry sky and light gravity.')).toBe(true);
    expect(k.config.nature).toMatchObject({ gravity: 0.4, oxygen: true, sky: 'stars', day: 300, geography: 'continent' });
    expect(k.palette.x).toMatchObject({ name: 'mefite', cross: 'walk', speed: 0.6, air: false });
    expect(terrainPhysics(k.palette.x).air).toBe(false);
    // Preset theme ignores custom nature fields from Physicist, while still allowing air:false on a non-base terrain!
    const k2 = await Kernel.boot({ files: bundledFiles, store: memoryStore(), ai: models });
    expect(await k2.runGenesis(WORLD_THEMES[0].text)).toBe(true);
    expect(k2.config.nature).toEqual(DEFAULT_NATURE);
    expect(k2.palette.x).toMatchObject({ name: 'mefite', air: false });
  }, 120_000);

  it('cartographer.environment supports air:false and T437 terrain physics (swim, reef, air) on a living world', async () => {
    const models = new CapturingModels();
    models.latency = 0;
    models.overrides.set('cartographer.environment', () => ({
      id: 'grotta_tossica',
      name: 'Grotta Tossica',
      description: 'galleria senza aria con pozze di salamoia',
      type: 'indoor',
      air: false,
      program_json: JSON.stringify({ type: 'prl', rules: [{ in: 'g', out: 'Q', p: 0.2 }] }),
      new_terrains: [{ code: 'Q', name: 'salamoia', color: '#447766', layer: 'liquid', solid: true, cross: 'swim', speed: 0.3, fatigue: 5, depth: 'reef', air: false }],
      region: { name: 'Grotta Tossica', description: 'nessun respiro laggiù', direction: 'north', distance: 4, radius: 1 },
    }));
    const k = await Kernel.boot({ files: bundledFiles, store: memoryStore(), ai: models });
    const res = await k.createEnvironment('una grotta tossica senza aria');
    expect(res.ok).toBe(true);
    expect(k.content.layouts.grotta_tossica?.air).toBe(false);
    expect(k.palette.Q).toMatchObject({ name: 'salamoia', cross: 'swim', speed: 0.3, fatigue: 5, depth: 'reef', air: false });
  }, 60_000);

  it('vehicles honor Physicist sail and airtight cabin (air), and void recognizes astronave / spaceship', () => {
    expect(vehicleFor('water', { speed: 4, draught: 'deep', sail: 0.9 })).toMatchObject({ medium: 'water', speed: 4, draught: 'deep', sail: 0.9 });
    expect(vehicleFor('water', { sail: 0 }, 'Veliero')).not.toHaveProperty('sail');
    expect(vehicleFor('land', { air: true })).toMatchObject({ medium: 'land', air: true });
    expect(vehicleFor('void', { air: true })).not.toHaveProperty('air');
    expect(vehicleMediumIn('Astronave da carico', [], worldMedia('void'))).toBe('void');
    expect(vehicleMediumIn('Cargo spaceship', [], worldMedia('void'))).toBe('void');
    expect(vehicleMediumIn('Astronave da carico', [], worldMedia('continent'))).toBeUndefined();
  });
});
