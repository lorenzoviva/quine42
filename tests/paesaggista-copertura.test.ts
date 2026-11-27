// The Landscaper of the cover (T546, C2 of docs/design/terreno-ricco.md, ADR-0275): the section of the prompt and the checks of a cover
// (at most 600 triangles at every seed, nothing floating, the seeds other shapes); the Genesis that chooses the cover of every terrain one
// walks on from its name and description (a cover of the library, or a new one with its name and look) and the ModelDirector that puts the
// new ones in the Landscaper's queue; the repair without calls of the universes of before (the seed's covers for the terrains whose name
// says a meadow, a wood, wheat, sand), which the master turns off; and the covers added with the world on (T545) that go the same way.

import { describe, expect, it } from 'vitest';
import { Kernel } from '../src/kernel/kernel';
import { bundledFiles } from '../src/kernel/bundle';
import { memoryStore } from '../src/kernel/repo';
import { MockAiModels } from '../src/kernel/ai/mock';
import type { TextCall } from '../src/kernel/ai/models';
import { Council } from '../src/kernel/agents/council';
import { checkProgram, COVER_CHECK, DEFAULT_SCULPTORS, sculpt, trianglesOf } from '../src/kernel/agents/sculptor';
import { chooseCover, GENESIS_COVER_TASK, MAX_NEW_COVERS, namedKinds } from '../src/kernel/agents/cover';
import { coverLibrary } from '../src/kernel/agents/genesis';
import { COVER_BY_NAME_MODELS, coverByName, coverErrors, coverKind, coverModelId, readCover, withCoverByName } from '../src/kernel/cover';
import { REUSE_CLASSES } from '../src/kernel/modeldirector';
import { CENSUS } from '../src/kernel/coefficients';
import { CARD_MAKERS } from '../src/kernel/cards';
import { Validator } from '../src/kernel/validator';
import { classOf } from '../src/mj/classes';
import { shapeDistance } from '../src/mj/views';
import { compileMjx } from '../src/mj/model';
import { runMjx } from '../src/mj/run';
import type { FileMap, TerrainDef } from '../src/kernel/types';

const COVER = classOf('cover')!;
const SEED_COVERS = ['cover-tuft', 'cover-shrub', 'cover-wheat', 'cover-stones'];
const TERRAINS = 'modules/world.terrain/manifest.json';

/** Pillars grown from half the tiles of the ground: far past the triangles a cover may have. */
const HEAVY = `<sequence values="BVA" size="10 10 8"><color symbol="A" value="5f9a3c"/><color symbol="V" hidden="True"/><ellipsoid at="5 5 0" size="10 10 1" color="V"/><prl in="V" out="A" p="0.5" steps="1"/><all in="V" out="B"/><all in="B A" out="A A" symmetry="()"/></sequence>`;
/** A mound with a light top: the same at every seed. */
const SAME = `<sequence values="BGH" size="10 10 8"><color symbol="G" value="5f9a3c"/><color symbol="H" value="9bc867"/><ellipsoid at="5 5 0" size="5 5 4" color="G"/><all in="B G" out="B H"/></sequence>`;
/** A few blades and a voxel in the air in a corner. */
const FLOAT = `<sequence values="BVrGHD" size="10 10 8"><color symbol="G" value="5f9a3c"/><color symbol="H" value="9bc867"/><color symbol="D" value="40702c"/><color symbol="V" hidden="True"/><color symbol="r" hidden="True"/><ellipsoid at="5 5 0" size="5 5 1" color="V"/><one in="V" out="r" steps="3"/><all in="V" out="B"/><one in="B r" out="r D" steps="9"/><all in="r" out="H"/><ellipsoid at="0 0 6" size="1 1 1" color="G"/></sequence>`;

/** A Council that keeps what it sent, and answers a task as a test says. */
function recording(files: FileMap = bundledFiles, answer: Record<string, unknown> = {}) {
  const calls: TextCall[] = [];
  class Recording extends MockAiModels {
    async text(call: TextCall): Promise<string> {
      calls.push(call);
      if (call.task in answer) return JSON.stringify(answer[call.task]);
      return super.text(call);
    }
  }
  return { calls, council: new Council(new Recording(), () => ({ files, palette: {}, catalog: [] })) };
}

/** The files of a universe of before: its terrains say no cover, the meadow is «prato fiorito», the sand «spiaggia». */
function before(extra: Record<string, unknown> = {}): FileMap {
  const man = JSON.parse(bundledFiles[TERRAINS]!);
  for (const t of Object.values<TerrainDef>(man.tiles)) delete t.cover;
  man.tiles.g.name = 'prato fiorito';
  man.tiles.s.name = 'spiaggia';
  man.tiles.u.name = 'campo di grano';
  man.tiles.x.name = 'radura del bosco';
  man.tiles.m.name = 'sentiero nel bosco';
  Object.assign(man, extra);
  return { ...bundledFiles, [TERRAINS]: JSON.stringify(man, null, 2) + '\n' };
}

async function boot(files: FileMap = bundledFiles): Promise<Kernel> {
  return Kernel.boot({ files, store: memoryStore(), ai: new MockAiModels() });
}

describe('i controlli dello Scultore per la copertura (T546)', () => {
  it('le coperture del seme passano a ogni seme che il mondo sparge: sotto i triangoli, a terra, i semi forme diverse', () => {
    expect(COVER_CHECK.seeds).toBe(8);
    for (const id of SEED_COVERS) {
      const c = checkProgram(bundledFiles[`models/${id}.xml`]!, COVER);
      expect(c.error, id).toBeUndefined();
      const m = compileMjx(bundledFiles[`models/${id}.xml`]!, {});
      for (let seed = 1; seed <= COVER_CHECK.seeds; seed++) {
        const r = runMjx(m, seed, { deadline: 8000 });
        expect(trianglesOf({ model: m, result: r }, 20), `${id} seme ${seed}`).toBeLessThanOrEqual(COVER_CHECK.triangles);
      }
      const a = runMjx(m, 1, { deadline: 8000 }).grid, b = runMjx(m, 2, { deadline: 8000 }).grid;
      expect(shapeDistance(a, b, m.program.palette), id).toBeGreaterThan(COVER_CHECK.variance);
    }
  });

  it('troppi triangoli, una forma sola a ogni seme, un voxel che galleggia: tornano col motivo e il seme', () => {
    const heavy = checkProgram(HEAVY, COVER);
    expect(heavy.error).toMatch(/copertura: \d+ triangoli, al più 600 a seme/);
    expect(heavy.failedAt?.seed).toBe(1);
    expect(checkProgram(SAME, COVER).error).toMatch(/copertura: i semi danno quasi la stessa forma \(8 semi, distanza media 0,00/);
    expect(checkProgram(FLOAT, COVER).error).toMatch(/copertura: galleggia/);
    // The distance of the shapes sees one colour of stones, which the plan's took for the soil.
    const m = compileMjx(SAME, {});
    const g = runMjx(m, 1, { deadline: 8000 }).grid;
    expect(shapeDistance(g, g, m.program.palette)).toBe(0);
  });

  it('la richiesta di una copertura porta i numeri dei controlli, la sezione del Paesaggista come si fa', async () => {
    const { calls, council } = recording();
    const r = await sculpt(council, { id: 't546-ciuffo', classe: 'cover', nome: 'Ciuffo di trifoglio', aspetto: 'un ciuffo di trifoglio, chiaro in cima' }, DEFAULT_SCULPTORS, { semplici: 1, revisione: false, giudizio: false });
    expect(r, 'offline lo Scultore risponde col programma della libreria della classe').toBeDefined();
    const call = calls.find((c) => c.task === 'model.sculpt')!;
    expect(call.specialty).toBe('landscaper');
    expect(call.prompt).toContain(`at most ${COVER_CHECK.triangles} triangles`);
    expect(call.prompt).toContain(`${COVER_CHECK.seeds} seeds`);
    expect(call.system).toContain('## Cover');
    expect(call.system).toContain('Nothing floats');
  });

  it('il Paesaggista è chiesto della copertura prima di scolpirla: la classe può vestire un modello della libreria', () => {
    expect(REUSE_CLASSES).toContain('cover');
  });
});

describe('la Genesi sceglie la copertura dei terreni (T546)', () => {
  it('offline: le coperture della libreria dove il nome le dice, una nuova da scolpire, niente su ciò che si calpesta', async () => {
    const k = await boot();
    expect(await k.runGenesis('un regno di pastori sulle colline')).toBe(true);
    const man = JSON.parse(k.repo.working[TERRAINS]!);
    // The offline terrains (MockAiModels → genesis.terrain): pascolo, tratturo, orto, sabbia, neve on the ground one walks.
    expect(man.tiles.g.name).toBe('pascolo');
    expect(man.tiles.g.cover).toEqual([{ model: 'cover-tuft', density: 1.5 }, { model: 'cover-stones', density: 0.15 }]);
    expect(man.tiles.s.cover).toEqual([{ model: 'cover-stones', density: 0.3 }]);
    expect(man.tiles.p.cover).toEqual([]);
    expect(man.tiles.n.cover).toEqual([]);
    expect(man.tiles.m.cover).toEqual([{ model: 'cover-tuft', density: 0.4 }, { model: 'cover-cespi-di-cavolo', density: 0.8, name: 'Cespi di cavolo', look: expect.stringContaining('foglie verdi') }]);
    // Never on what is not ground one walks.
    expect(man.tiles.t.cover).toBeUndefined();
    expect(man.tiles.w.cover).toBeUndefined();
    expect(k.feed().some((e) => e.task === GENESIS_COVER_TASK && e.from === 'cartographer')).toBe(true);
    // The new one is the Landscaper's: in the director's queue with its look, not drawn until the library has it.
    const req = k.sculpting.missing().find((r) => r.id === 'cover-cespi-di-cavolo');
    expect(req).toMatchObject({ classe: 'cover', nome: 'Cespi di cavolo', aspetto: expect.stringContaining('foglie verdi') });
    expect(req!.contesto).toContain('orto');
    expect(k.coverKinds('m')!.map((c) => c.model)).toContain('cover-cespi-di-cavolo');
    // The director sculpts it (offline the Sculptor answers with a hand-written cover of the library), and from then on it is a cover.
    expect(await k.sculpting.make(req!)).toBe(true);
    expect(k.forms.classOf('cover-cespi-di-cavolo').id).toBe('cover');
    expect(k.forms.info('cover-cespi-di-cavolo')?.name).toBe('Cespi di cavolo');
    expect(k.sculpting.missing().some((r) => r.id === 'cover-cespi-di-cavolo')).toBe(false);
  }, 120_000);

  it('al più sei coperture nuove in tutto il mondo, la stessa nuova è lo stesso programma su ogni terreno, la quarta parete fuori', async () => {
    const palette: Record<string, TerrainDef> = Object.fromEntries(
      ['a', 'b', 'c', 'e'].map((code) => [code, { name: `terra ${code}`, description: 'terra', color: '#808080', solid: false, layer: 'ground' } as TerrainDef]),
    );
    palette.h = { name: 'muro', color: '#333333', solid: true, layer: 'wall' } as TerrainDef;
    const many = (from: number) => Array.from({ length: 3 }, (_, i) => ({ name: `Fiore numero ${from + i}`, look: 'un fiore basso', density: 1 }));
    const { council } = recording(bundledFiles, {
      [GENESIS_COVER_TASK]: {
        terrains: [
          { code: 'a', cover: many(1) },
          { code: 'b', cover: many(4) },
          { code: 'c', cover: [...many(7).slice(0, 2), { name: 'Fiore numero 1', look: 'un altro aspetto', density: 2 }] },
          { code: 'e', cover: [{ model: 'cover-tuft', density: 1 }, { name: 'La simulazione', look: 'il codice che si vede', density: 1 }, { model: 'non-esiste', density: 1 }] },
          { code: 'h', cover: [{ model: 'cover-tuft', density: 1 }] },
        ],
      },
    });
    const library = coverLibrary(bundledFiles);
    expect(library.map((m) => m.id).sort()).toEqual([...SEED_COVERS].sort());
    const r = await chooseCover(council, palette, library, { theme: 'prova', breaks: (t) => /simulazion/i.test(t) });
    expect(r.fresh).toHaveLength(MAX_NEW_COVERS);
    expect(r.palette.a!.cover!.map((k) => k.model)).toEqual(['cover-fiore-numero-1', 'cover-fiore-numero-2', 'cover-fiore-numero-3']);
    expect(r.palette.b!.cover).toHaveLength(3);
    // Past the six only the one already named: with its first look.
    expect(r.palette.c!.cover).toEqual([{ model: 'cover-fiore-numero-1', density: 2, name: 'Fiore numero 1', look: 'un fiore basso' }]);
    expect(r.palette.e!.cover).toEqual([{ model: 'cover-tuft', density: 1 }]);
    expect(r.palette.h!.cover).toBeUndefined();
    // The palette given stays as it was.
    expect(palette.a!.cover).toBeUndefined();
  });

  it('il compito ha la sua riga nel censimento e le sue chiamate fanno la carta della Genesi', () => {
    expect(CENSUS.find((c) => c.compito === GENESIS_COVER_TASK)).toMatchObject({ agente: 'cartographer', modo: 'non regolabile' });
    expect(CARD_MAKERS['genesis.cast']).toContain(GENESIS_COVER_TASK);
  });
});

describe('le coperture nuove nei manifest e a mondo acceso (T546)', () => {
  it('un tipo da scolpire dice il suo nome e il suo aspetto, letti senza fidarsi', () => {
    expect(readCover([{ model: 'cover-trifoglio', density: 1, name: '  Trifoglio ', look: 'un ciuffo di trifoglio' }])).toEqual([{ model: 'cover-trifoglio', density: 1, name: 'Trifoglio', look: 'un ciuffo di trifoglio' }]);
    expect(readCover([{ model: 'cover-trifoglio', density: 1, name: '<b>x</b>', look: 3 }])).toEqual([{ model: 'cover-trifoglio', density: 1 }]);
    expect(coverErrors('g', [{ model: 'cover-trifoglio', density: 1, name: 'Trifoglio', look: 'un ciuffo' }])).toEqual([]);
    expect(coverErrors('g', [{ model: 'cover-trifoglio', density: 1, name: 'x'.repeat(61) }]).join(' ')).toMatch(/cover\.name/);
    expect(coverErrors('g', [{ model: 'cover-trifoglio', density: 1, look: 'riga‮' }]).join(' ')).toMatch(/cover\.look/);
  });

  it('il nome dà l’id: quello della libreria se è una copertura, un altro se l’id è di un’altra classe', () => {
    expect(coverModelId('Cespi di cavolo')).toBe('cover-cespi-di-cavolo');
    expect(coverModelId('Erba àlta!')).toBe('cover-erba-alta');
    expect(coverModelId('Erba', (id) => id === 'cover-erba')).toBe('cover-erba-2');
    expect(coverModelId('???')).toBeUndefined();
    const isCover = (id: string) => SEED_COVERS.includes(id);
    const kinds = namedKinds(
      [{ model: 'cover-tuft', density: 1, name: 'ignorato' }, { name: 'Tuft', look: 'erba', density: 2 }, { name: 'Muschio', look: 'muschio basso', density: 1 }, { model: 'tree', density: 1 }, 'x', { look: 'senza nome', density: 1 }],
      isCover,
      (id) => id === 'cover-muschio',
    );
    expect(kinds).toEqual([
      { model: 'cover-tuft', density: 1 },
      { model: 'cover-tuft', density: 2 },
      { model: 'cover-muschio-2', density: 1, name: 'Muschio', look: 'muschio basso' },
      { model: 'tree', density: 1 },
    ]);
  });

  it('a mondo acceso un tipo da scolpire entra col suo nome e il suo aspetto; senza, la libreria che non lo ha lo rifiuta', async () => {
    const k = await boot();
    const kinds = [...(k.coverKinds('m') ?? []), { model: 'cover-trifoglio', density: 1, name: 'Trifoglio', look: 'un ciuffo di trifoglio a tre foglie' }];
    const r = k.setCover('m', kinds);
    expect(r.ok, JSON.stringify(r)).toBe(true);
    if (r.ok) expect(r.text).toContain('Trifoglio 1 a casella (da scolpire)');
    expect(JSON.parse(k.repo.working[TERRAINS]!).tiles.m.cover).toEqual(kinds);
    expect(k.sculpting.missing().find((q) => q.id === 'cover-trifoglio')).toMatchObject({ classe: 'cover', nome: 'Trifoglio' });
    for (const bad of [{ model: 'cover-nuovo', density: 1, name: 'Nuovo' }, { model: 'trifoglio', density: 1, name: 'Trifoglio', look: 'un ciuffo' }]) {
      const no = k.setCover('m', [bad]);
      expect(no.ok, JSON.stringify(bad)).toBe(false);
      if (!no.ok) expect(no.reason).toMatch(/libreria non ha/);
    }
    // A program of the library keeps no name nor look: the library says them.
    expect(k.setCover('m', [{ model: 'cover-tuft', density: 1, name: 'Erba', look: 'erba' }]).ok).toBe(true);
    expect(JSON.parse(k.repo.working[TERRAINS]!).tiles.m.cover).toEqual([{ model: 'cover-tuft', density: 1 }]);
  });
});

describe('la riparazione dal nome per gli universi di prima (T546, D6 A)', () => {
  it('il nome dice un prato, un bosco, il grano, la sabbia; mai ciò che si calpesta, mai ciò che non è terra che si cammina', () => {
    const g = (name: string, more: Partial<TerrainDef> = {}) => ({ name, layer: 'ground', solid: false, ...more });
    expect(coverKind(g('prato fiorito'))).toBe('meadow');
    expect(coverKind(g('pascolo'))).toBe('meadow');
    expect(coverKind(g('erba alta'))).toBe('meadow');
    expect(coverKind(g('meadow'))).toBe('meadow');
    // The base ground of `mesa` and a flower bed of `neapolis` (lab/scripts/copertura-dal-nome.ts).
    expect(coverKind(g('prateria'))).toBe('meadow');
    expect(coverKind(g('aiuola'))).toBe('meadow');
    expect(coverKind(g('radura del bosco'))).toBe('wood');
    expect(coverKind(g('forest floor'))).toBe('wood');
    expect(coverKind(g('campo di grano'))).toBe('wheat');
    expect(coverKind(g('wheat field'))).toBe('wheat');
    expect(coverKind(g('sabbia dorata'))).toBe('sand');
    expect(coverKind(g('spiaggia'))).toBe('sand');
    expect(coverKind(g('beach'))).toBe('sand');
    for (const bare of ['sentiero nel bosco', 'strada', 'asfalto bagnato', 'marciapiede', 'neve', 'campo arato', 'forest path', 'lastricato'])
      expect(coverKind(g(bare)), bare).toBeUndefined();
    expect(coverKind({ name: 'bosco', layer: 'vegetation', solid: true })).toBeUndefined();
    expect(coverKind({ name: 'prato pensile', layer: 'floor', solid: false })).toBeUndefined();
    // The seed's covers, at the densities of the seed's own terrains of the kind.
    expect(coverByName(g('prato'))).toEqual([{ model: 'cover-tuft', density: 1.5 }, { model: 'cover-shrub', density: 0.2 }, { model: 'cover-stones', density: 0.15 }]);
    expect(coverByName(g('sabbia'))).toEqual([{ model: 'cover-stones', density: 0.3 }]);
    // Only what the library has.
    expect(coverByName(g('prato'), (m) => m === 'cover-tuft')).toEqual([{ model: 'cover-tuft', density: 1.5 }]);
    expect(coverByName(g('prato'), () => false)).toBeUndefined();
    expect([...COVER_BY_NAME_MODELS].sort()).toEqual([...SEED_COVERS].sort());
  });

  it('solo dove il terreno non dice niente: una lista vuota è «niente», l’interruttore spento lascia la tavolozza com’è', () => {
    const p = { g: { name: 'prato', layer: 'ground', solid: false }, s: { name: 'sabbia', layer: 'ground', solid: false, cover: [] }, w: { name: 'acqua', layer: 'liquid', solid: true } };
    const out = withCoverByName(p, () => true);
    expect(out.g).toEqual({ name: 'prato', layer: 'ground', solid: false, cover: coverByName(p.g) });
    expect(out.s).toBe(p.s);
    expect(out.w).toBe(p.w);
    // A copy: the terrain said is not touched.
    expect('cover' in p.g).toBe(false);
    expect(withCoverByName(p, () => true, false)).toBe(p);
  });

  it('un universo di prima prende le coperture del seme dal nome, in memoria: il manifest resta com’è', async () => {
    const k = await boot(before());
    expect(k.coverKinds('g')).toEqual([{ model: 'cover-tuft', density: 1.5 }, { model: 'cover-shrub', density: 0.2 }, { model: 'cover-stones', density: 0.15 }]);
    expect(k.coverKinds('s')).toEqual([{ model: 'cover-stones', density: 0.3 }]);
    expect(k.coverKinds('u')).toEqual([{ model: 'cover-wheat', density: 2.5 }]);
    expect(k.coverKinds('x')).toEqual([{ model: 'cover-shrub', density: 0.5 }, { model: 'cover-tuft', density: 0.8 }]);
    expect(k.coverKinds('m')).toBeUndefined();
    expect(k.coverKinds('n')).toBeUndefined();
    expect(JSON.parse(k.repo.working[TERRAINS]!).tiles.g.cover).toBeUndefined();
    // The Council sees it as the terrain's cover: what it changes is then written.
    expect(k.setCover('g', [{ model: 'cover-tuft', density: 2 }]).ok).toBe(true);
    expect(JSON.parse(k.repo.working[TERRAINS]!).tiles.g.cover).toEqual([{ model: 'cover-tuft', density: 2 }]);
  });

  it('un universo che non ha i programmi della copertura non ne prende', async () => {
    const files = before();
    const index = JSON.parse(files['models/index.json']!);
    for (const id of SEED_COVERS) {
      delete index[id];
      delete files[`models/${id}.xml`];
    }
    const k = await boot({ ...files, 'models/index.json': JSON.stringify(index) });
    expect(k.coverKinds('g')).toBeUndefined();
  });

  it('il master la spegne e la riaccende con un commit; il manifest lo dice, il validatore lo vuole booleano', async () => {
    const k = await boot(before());
    const commits = k.repo.log().length;
    expect(k.coverByNameOn()).toBe(true);
    const off = k.setCoverByName(false);
    expect(off.ok, JSON.stringify(off)).toBe(true);
    expect(JSON.parse(k.repo.working[TERRAINS]!).coverByName).toBe(false);
    expect(k.repo.log().length).toBe(commits + 1);
    expect(k.repo.head().message).toBe('copertura dal nome spenta');
    expect(k.coverByNameOn()).toBe(false);
    expect(k.coverKinds('g')).toBeUndefined();
    expect(k.setCoverByName(false)).toMatchObject({ ok: false, reason: 'niente cambia' });
    expect(k.setCoverByName(true).ok).toBe(true);
    expect('coverByName' in JSON.parse(k.repo.working[TERRAINS]!)).toBe(false);
    expect(k.coverKinds('g')?.length).toBe(3);
    // Off from the start: the same.
    const quiet = await boot(before({ coverByName: false }));
    expect(quiet.coverKinds('g')).toBeUndefined();
    const v = new Validator({ check: () => undefined } as never);
    const man = (x: unknown) => JSON.stringify({ id: 'world.prova', name: 'prova', kind: 'generator', coverByName: x, tiles: {} });
    expect(v.parseManifest('modules/world.prova/manifest.json', man(false)).errors).toEqual([]);
    expect(v.parseManifest('modules/world.prova/manifest.json', man('no')).errors.join(' ')).toMatch(/coverByName/);
  });

  it('il seme non cambia aspetto: i suoi terreni senza copertura non ne prendono dal nome', async () => {
    const k = await boot();
    const man = JSON.parse(bundledFiles[TERRAINS]!);
    for (const [code, t] of Object.entries<TerrainDef>(man.tiles)) {
      if (t.cover !== undefined) expect(k.coverKinds(code), code).toEqual(readCover(t.cover) ?? undefined);
      else expect(k.coverKinds(code), `${code} ${t.name}`).toBeUndefined();
    }
  });
});
