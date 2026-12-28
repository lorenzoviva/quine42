// The repair of the terrains by the Landscaper (T553, ADR-0296, D6 B of T509): the Cartographer says at the Genesis what the wind lifts from
// every terrain one walks on, with its cover (`chooseCover`, `windOf`); `npm run genera -- <u> --rigenera terreno` gives a universe of before
// the cover and the wind of the terrains that say none and an arm of its own to every line that wears the seed's, and the Landscaper sculpts
// the covers and the arms the library lacks; what the terrains already say stays.

import { describe, expect, it } from 'vitest';
import { Kernel } from '../src/kernel/kernel';
import { bundledFiles } from '../src/kernel/bundle';
import { memoryStore } from '../src/kernel/repo';
import { MockAiModels } from '../src/kernel/ai/mock';
import type { TextCall } from '../src/kernel/ai/models';
import { Council } from '../src/kernel/agents/council';
import { chooseCover, GENESIS_COVER_TASK, windOf } from '../src/kernel/agents/cover';
import { coverLibrary, rollingOf } from '../src/kernel/agents/genesis';
import { ownArmId, terrainRepairPlan, terrainRepairSteps, TERRAIN_REPAIR_FIELDS } from '../src/kernel/terrainrepair';
import { beforeTag, BEFORE_REGENERATION, REGEN_MODES } from '../src/kernel/regenerate';
import { parseArgs } from '../tools/generazione/genera';
import { TUMBLEWEED } from '../src/kernel/windborne';
import type { FileMap, TerrainDef } from '../src/kernel/types';

const TERRAINS = 'modules/world.terrain/manifest.json';

/** A Council whose models answer a task as the test says, the rest as the local models. */
class Answering extends MockAiModels {
  calls: TextCall[] = [];
  constructor(private answers: Record<string, unknown>) {
    super();
  }
  async text(call: TextCall): Promise<string> {
    this.calls.push(call);
    if (call.task in this.answers) return JSON.stringify(this.answers[call.task]);
    return super.text(call);
  }
}

/** A universe of before: its terrains say no cover and no wind, the fence no line, and a terrain of rails it never had. */
function before(): FileMap {
  const man = JSON.parse(bundledFiles[TERRAINS]!);
  for (const t of Object.values<TerrainDef>(man.tiles)) {
    delete t.cover;
    delete t.windborne;
  }
  delete man.tiles.c.align;
  delete man.tiles.c.model;
  man.tiles['#'] = { name: 'binari della ferrovia', description: 'rotaie di ferro sulla massicciata', color: '#6b5a4a', solid: false, layer: 'ground', cross: 'walk' };
  return { ...bundledFiles, [TERRAINS]: JSON.stringify(man, null, 2) + '\n' };
}

describe('ciò che il vento porta alla Genesi (T553)', () => {
  it('windOf legge senza fidarsi: le particelle della terra, mai la spruzzaglia, una cosa sola e solo fra quelle date', () => {
    expect(windOf(undefined)).toBeUndefined();
    expect(windOf('foglie')).toBeUndefined();
    expect(windOf([])).toEqual([]);
    expect(windOf([{ kind: 'leaf', rate: 0.42 }, { kind: 'spray', rate: 1 }, { kind: 'brace', rate: 1 }])).toEqual([{ kind: 'leaf', rate: 0.4 }]);
    expect(windOf([{ kind: 'spray', rate: 1 }])).toBeUndefined();
    expect(windOf([{ module: TUMBLEWEED, rate: 0.5 }, { kind: 'dust', rate: 0.3 }], [TUMBLEWEED])).toEqual([{ kind: 'dust', rate: 0.3 }, { module: TUMBLEWEED, rate: 0.5 }]);
    expect(windOf([{ module: TUMBLEWEED, rate: 0.5 }], [])).toBeUndefined();
    expect(windOf([{ kind: 'pollen', rate: 7, color: '#FFEE00' }])).toEqual([{ kind: 'pollen', rate: 1, color: '#ffee00' }]);
  });

  it('il Cartografo dice il vento di ogni terreno con la sua copertura; dove tace, il campo resta da dire e decide il nome', async () => {
    const palette: Record<string, TerrainDef> = {
      g: { name: 'prateria', color: '#a0a050', solid: false, layer: 'ground' } as TerrainDef,
      m: { name: 'pista battuta', color: '#a08060', solid: false, layer: 'ground' } as TerrainDef,
      l: { name: 'lastricato', color: '#808080', solid: false, layer: 'ground' } as TerrainDef,
    };
    const models = new Answering({
      [GENESIS_COVER_TASK]: {
        terrains: [
          { code: 'g', cover: [{ model: 'cover-tuft', density: 1.5 }], windborne: [{ kind: 'pollen', rate: 0.3 }, { module: TUMBLEWEED, rate: 0.5 }] },
          { code: 'm', cover: [], windborne: [{ kind: 'dust', rate: 0.4 }] },
          { code: 'l', cover: [], windborne: [] },
        ],
      },
    });
    const council = new Council(models, () => ({ files: bundledFiles, palette: {}, catalog: [] }));
    expect(rollingOf(bundledFiles)).toEqual([TUMBLEWEED]);
    const r = await chooseCover(council, palette, coverLibrary(bundledFiles), { theme: 'prova', rolling: rollingOf(bundledFiles) });
    expect(r.palette.g!.windborne).toEqual([{ kind: 'pollen', rate: 0.3 }, { module: TUMBLEWEED, rate: 0.5 }]);
    expect(r.palette.m!.windborne).toEqual([{ kind: 'dust', rate: 0.4 }]);
    expect(r.palette.l!.windborne).toEqual([]);
    // The prompt says the kinds and the thing it may roll.
    const prompt = models.calls.find((c) => c.task === GENESIS_COVER_TASK)!.prompt;
    expect(prompt).toMatch(/what the wind lifts/);
    expect(prompt).toContain(TUMBLEWEED);
    // The local models say no wind: the terrains keep the field unsaid (the name says it, as before).
    const local = await chooseCover(new Council(new MockAiModels(), () => ({ files: bundledFiles, palette: {}, catalog: [] })), palette, coverLibrary(bundledFiles), { theme: 'prova' });
    expect(local.palette.g!.windborne).toBeUndefined();
  });
});

describe('la riparazione dei terreni (T553, --rigenera terreno)', () => {
  it('il piano: i terreni senza copertura e senza vento, le linee col braccio del seme con un id loro', () => {
    const tiles = JSON.parse(before()[TERRAINS]!).tiles as Record<string, TerrainDef>;
    const arms = new Set(['arm-rails', 'arm-fence', 'arm-railing', 'arm-hedge', 'arm-pipe']);
    const plan = terrainRepairPlan(tiles, (m) => arms.has(m), (id) => arms.has(id) || id === 'tree' || id === 'terreno-staccionata');
    expect(plan.uncovered).toEqual(expect.arrayContaining(['g', 's', 'u', '#']));
    expect(plan.windless).toEqual(expect.arrayContaining(['g', '#']));
    expect(plan.lines).toEqual(expect.arrayContaining([{ code: '#', name: 'binari della ferrovia', model: 'terreno-binari-della-ferrovia' }, { code: 'c', name: 'staccionata', model: 'terreno-staccionata-2' }]));
    // A terrain that says its cover or its wind is not asked again.
    tiles.g = { ...tiles.g!, cover: [], windborne: [] };
    const again = terrainRepairPlan(tiles, (m) => arms.has(m), (id) => arms.has(id));
    expect(again.uncovered).not.toContain('g');
    expect(again.windless).not.toContain('g');
    expect(ownArmId('???', 'x', () => false)).toBe(`terreno-${'x'.charCodeAt(0)}`);
    expect(TERRAIN_REPAIR_FIELDS).toEqual(['cover', 'windborne', 'align', 'model']);
  });

  it('i passi: un commit coi terreni del Cartografo e le linee, il Paesaggista per le coperture e i bracci che mancano, e dove non riesce quello del seme', async () => {
    const models = new Answering({
      [GENESIS_COVER_TASK]: {
        terrains: [
          { code: 'g', cover: [{ model: 'cover-tuft', density: 1.2 }, { name: 'Trifoglio', look: 'tre foglie basse, chiare in cima', density: 0.5 }], windborne: [{ kind: 'pollen', rate: 0.25 }] },
          { code: '#', cover: [], windborne: [] },
        ],
      },
    });
    const k = await Kernel.boot({ files: before(), store: memoryStore(), ai: models });
    const lines: string[] = [];
    const done = new Set<string>();
    for await (const step of terrainRepairSteps(k, { log: (l) => lines.push(l) }, done)) {
      expect(await step.run()).toBe(true);
      done.add(step.id);
    }
    const written = lines.find((l) => l.includes('il Cartografo:'))!;
    expect(written).toContain('g cover-tuft 1.2+Trifoglio 0.5 vento pollen 0.25');
    expect(written).toMatch(/da scolpire: cover-trifoglio/);
    // What the Landscaper made stays as asked; what it did not make falls back to the seed's (the local models make it or not, by the run).
    const has = (id: string) => !!k.forms.info(id);
    const tiles = JSON.parse(k.files[TERRAINS]!).tiles as Record<string, TerrainDef>;
    expect(tiles.g!.cover).toEqual(has('cover-trifoglio') ? [{ model: 'cover-tuft', density: 1.2 }, { model: 'cover-trifoglio', density: 0.5, name: 'Trifoglio', look: 'tre foglie basse, chiare in cima' }] : [{ model: 'cover-tuft', density: 1.2 }]);
    expect(tiles.g!.windborne).toEqual([{ kind: 'pollen', rate: 0.25 }]);
    expect(tiles['#']).toMatchObject({ cover: [], windborne: [], align: 'line', model: has('terreno-binari-della-ferrovia') ? 'terreno-binari-della-ferrovia' : 'arm-rails' });
    expect(tiles.c).toMatchObject({ align: 'line', model: has('terreno-staccionata') ? 'terreno-staccionata' : 'arm-fence' });
    const failed = ['cover-trifoglio', 'terreno-binari-della-ferrovia', 'terreno-staccionata'].filter((id) => !has(id));
    if (failed.length) expect(lines.at(-1)).toMatch(/quello del seme/);
    expect(done.has('terreno:ritorno')).toBe(failed.length > 0);
    // A terrain the Cartographer did not answer: an empty cover, the wind its name says, written.
    expect(tiles.s!.cover).toEqual([]);
    expect(tiles.s!.windborne).toEqual([{ kind: 'sand', rate: 0.45 }]);
    expect(tiles.p!.windborne).toEqual([{ kind: 'dust', rate: 0.3 }]);
    // The Landscaper's steps: the new cover and the two arms, nothing else.
    expect([...done]).toEqual(expect.arrayContaining(['terreno:riparazione', 'modello:cover-trifoglio', 'modello:terreno-binari-della-ferrovia', 'modello:terreno-staccionata']));
    expect([...done].filter((d) => d.startsWith('modello:'))).toHaveLength(3);
    expect(models.calls.filter((c) => c.task === GENESIS_COVER_TASK)).toHaveLength(1);
    expect(lines[0]).toMatch(/riparazione dei terreni/);
    // Again: nothing to ask, nothing to write.
    const twice: string[] = [];
    for await (const step of terrainRepairSteps(k, {}, new Set())) twice.push(step.id);
    expect(twice.filter((s) => s === 'terreno:riparazione')).toEqual([]);
  }, 120_000);

  it('il comando: --rigenera terreno, con il suo tag di prima', () => {
    expect(REGEN_MODES).toEqual(['modelli', 'terreno', 'libreria', 'oggetti', 'idrografia', 'reti', 'testi', 'moneta', 'codice']);
    expect(beforeTag('modelli')).toBe(BEFORE_REGENERATION);
    expect(beforeTag('terreno')).toBe(`${BEFORE_REGENERATION}-terreno`);
    const o = parseArgs(['mesa', '--rigenera', 'terreno', '--modelli', '4'], 'H:/x');
    expect(o).toMatchObject({ rigenera: 'terreno', mode: 'terreno', modelli: 4 });
  });
});

describe('dove il Paesaggista non riesce (T553)', () => {
  it('la linea torna al braccio del seme, la copertura perde il tipo mancato e, vuota, prende quella del nome', async () => {
    const { fallbackPatch } = await import('../src/kernel/terrainrepair');
    const tiles: Record<string, TerrainDef> = {
      l: { name: 'binari', color: '#555555', solid: false, layer: 'ground', align: 'line', model: 'terreno-binari' } as TerrainDef,
      c: { name: 'staccionata', color: '#555555', solid: true, layer: 'wall', align: 'line', model: 'terreno-staccionata' } as TerrainDef,
      s: { name: 'sabbia del deserto', color: '#d0b070', solid: false, layer: 'ground', cover: [{ model: 'cover-sabbia', density: 0.5, name: 'Sabbia', look: 'granelli' }] } as TerrainDef,
      g: { name: 'prateria', color: '#a0a050', solid: false, layer: 'ground', cover: [{ model: 'cover-tuft', density: 2 }, { model: 'cover-fiori', density: 0.3, name: 'Fiori', look: 'fiori' }] } as TerrainDef,
    };
    const library = new Set(['arm-rails', 'arm-fence', 'cover-tuft', 'cover-stones', 'terreno-staccionata']);
    const back = fallbackPatch(tiles, (id) => library.has(id), (m) => m.startsWith('arm-'), (m) => m.startsWith('cover-') && library.has(m));
    expect(back).toEqual({ l: { model: 'arm-rails' }, s: { cover: [{ model: 'cover-stones', density: 0.3 }] }, g: { cover: [{ model: 'cover-tuft', density: 2 }] } });
  });
});

describe('il cespuglio rotolante nella Genesi (T553)', () => {
  it('un modulo d’esempio che il Cartografo fa rotolare su un terreno resta nel mondo nuovo; gli altri d’esempio no', async () => {
    const { rolledBy } = await import('../src/kernel/terrainrepair');
    expect([...rolledBy(JSON.stringify({ tiles: { g: { windborne: [{ module: TUMBLEWEED, rate: 0.5 }, { kind: 'dust' }] }, s: { windborne: 'x' } } }))]).toEqual([TUMBLEWEED]);
    expect(rolledBy('{')).toEqual(new Set());
    class Rolling extends MockAiModels {
      async text(call: TextCall): Promise<string> {
        if (call.task !== GENESIS_COVER_TASK) return super.text(call);
        const terrains = ((call.data as { terrains?: Array<{ code: string }> })?.terrains ?? []).map((t) => ({ code: t.code, cover: [], windborne: [{ kind: 'dust', rate: 0.3 }, { module: TUMBLEWEED, rate: 0.4 }] }));
        return JSON.stringify({ terrains });
      }
    }
    const k = await Kernel.boot({ files: bundledFiles, store: memoryStore(), ai: new Rolling() });
    expect(await k.runGenesis('una frontiera di praterie e binari')).toBe(true);
    expect(k.files[`modules/${TUMBLEWEED}/manifest.json`]).toBeDefined();
    expect(k.files['modules/object.crate/manifest.json']).toBeUndefined();
  }, 240_000);
});
