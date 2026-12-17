// T666 (ADR-0350; docs/design/mondo-dalla-libreria.md § 11.1): the enrichment of the library. What the library lacks is a pure function of what
// the kernel measures; the director asks the Council one thing at a time, the promises first, then the nearest, within «Contenuti nuovi
// all'ora» times the knob of the new places; never without somebody who pays for the world, never paused, never without the Council; what comes
// back invalid does not enter, and is a shortfall. The local models answer: no network.

import { describe, expect, it } from 'vitest';
import { MockAiModels } from '../src/kernel/ai/mock';
import type { TextCall } from '../src/kernel/ai/models';
import { bundledFiles } from '../src/kernel/bundle';
import { allCards, COMUNE, isCommonTask } from '../src/kernel/cards';
import { CENSUS, ENRICHMENT_LINE, hourlyEstimate, LIBRARY_MIX, LIBRARY_RESEND, newContentsCeiling, rationedKnob } from '../src/kernel/coefficients';
import { Kernel } from '../src/kernel/kernel';
import {
  CAST_FLOOR,
  contentsCeiling,
  ENRICHMENT_TASKS,
  floorAt,
  LIBRARY_GENRES,
  LIBRARY_NEAR,
  libraryDeficits,
  LONE_LACK,
  MAX_REGIONS,
  NEW_CONTENTS_PER_HOUR,
  REGION_SPAN,
  orderDeficits,
  sessionDue,
  SESSION_EVERY,
  SESSION_FIRST,
  type LandState,
  type LibraryState,
} from '../src/kernel/library';
import { readNames } from '../src/kernel/names';
import { readPeople, settleNucleus } from '../src/kernel/npc/model';
import { readConfig } from '../src/kernel/universe';
import { memoryStore } from '../src/kernel/repo';
import { readAtlas } from '../src/kernel/atlas';
import { LIBRARY_STEP, spiral, stepsOf, type DeferredRun } from '../src/kernel/deferred';

/** A land as a test writes it: a region of radius 1 at `center`, weighed, with its names and people, unless it says otherwise. */
const land = (o: Partial<LandState> = {}): LandState => ({ region: 'r', center: [0, 0], radius: 1, settles: true, weighed: true, names: 8, namesWanted: 8, nuclei: 2, nucleiWanted: 2, roles: [], ...o });
/** The commons, everything in its place. */
const commons = (o: Partial<LandState> = {}): LandState => ({ settles: true, weighed: true, names: 10, namesWanted: 10, nuclei: 2, nucleiWanted: 2, roles: [], ...o });
/** A library that lacks nothing, a wanderer at the start inside a region. */
const full = (o: Partial<LibraryState> = {}): LibraryState => ({
  wanderers: [[0, 0]],
  lands: [land(), commons()],
  regions: 1,
  rolesUsed: [],
  roleInteriors: [],
  furniture: true,
  structures: {},
  kinds: 8,
  kindsWanted: 8,
  items: 200,
  itemsWanted: 120,
  session: false,
  promises: [],
  ...o,
});
const keys = (s: LibraryState, near?: number) => libraryDeficits(s, near).map((d) => d.key).sort();

describe('le mancanze della libreria, su librerie finte', () => {
  it('una libreria intera non manca di niente', () => {
    expect(libraryDeficits(full())).toEqual([]);
  });

  it('una regione vicina senza pesi, coi nomi agli sgoccioli e senza gente: tre mancanze, quanto manca e quanto è lontana', () => {
    const s = full({ lands: [land({ region: 'colle', center: [3, 0], weighed: false, names: 1, namesWanted: 8, nuclei: 0, nucleiWanted: 3 }), commons()] });
    const out = libraryDeficits(s);
    expect(out.map((d) => d.key).sort()).toEqual(['distribution:colle', 'names:colle', 'people:colle']);
    const names = out.find((d) => d.genre === 'names')!;
    expect(names.want).toBe(7);
    expect(names.lack).toBeCloseTo(7 / 8);
    // From (0, 0) to the edge of a region of radius 1 centred at (3, 0): two places.
    expect(names.distance).toBe(2);
    expect(out.find((d) => d.genre === 'people')!.want).toBe(3);
  });

  it('i nomi si chiedono quando stanno per finire, non prima; la gente solo dove si vive e se il mondo ha tipi di abitante', () => {
    // Fewer than a quarter of what it wants: 1 of 8 asks, 2 of 8 not yet.
    expect(keys(full({ lands: [land({ names: 1, namesWanted: 8 }), commons()] }))).toEqual(['names:r']);
    expect(keys(full({ lands: [land({ names: 2, namesWanted: 8 }), commons()] }))).toEqual([]);
    expect(keys(full({ lands: [land({ nuclei: 0, settles: false }), commons()] }))).toEqual([]);
    expect(keys(full({ lands: [land({ nuclei: 0 }), commons()], kinds: 0, kindsWanted: 0 }))).toEqual([]);
    expect(keys(full({ lands: [land({ nuclei: 0 }), commons()] }))).toEqual(['people:r']);
  });

  it('una terra lontana aspetta; la generazione differita la vede (tutto il mondo)', () => {
    const far = full({ lands: [land({ region: 'qui' }), land({ center: [LIBRARY_NEAR + 5, 0], weighed: false }), commons()], regions: 2 });
    expect(keys(far)).toEqual([]);
    expect(keys(far, Infinity)).toEqual(['distribution:r']);
  });

  it('le terre comuni: i loro pesi, i loro nomi e la loro gente come una regione', () => {
    expect(keys(full({ lands: [land(), commons({ weighed: false, names: 0, nuclei: 0 })] }))).toEqual(['distribution:commons', 'names:commons', 'people:commons']);
  });

  it('un viandante nelle terre comuni lontano da ogni regione chiede una regione nuova, una per cella; oltre il tetto delle regioni nessuna', () => {
    const s = full({ wanderers: [[30, 0], [31, 1]], lands: [land(), commons()] });
    expect(keys(s)).toEqual(['region:new:3,0']);
    expect(keys({ ...s, regions: MAX_REGIONS })).toEqual([]);
    // Near a region, no new one.
    expect(keys(full({ wanderers: [[5, 0]] }))).toEqual([]);
  });

  it('gli interni di un ruolo usato che non ne ha, se la libreria ha mobili; una struttura di un ruolo che una terra vicina pesa e la libreria non ha', () => {
    expect(keys(full({ rolesUsed: ['inn', 'shop'], roleInteriors: ['shop'] }))).toEqual(['interiors:inn']);
    expect(keys(full({ rolesUsed: ['inn'], furniture: false }))).toEqual([]);
    const s = full({ lands: [land({ roles: ['shop', 'dwelling'] }), commons()], structures: { dwelling: 2 } });
    expect(keys(s)).toEqual(['structure:shop']);
    expect(libraryDeficits(s)[0].distance).toBe(0);
  });

  it('i ritmi di prima sono mancanze anch’essi: un tipo d’abitante sotto la soglia vicino a una terra abitata, gli oggetti, la sessione', () => {
    expect(keys(full({ kinds: 3, kindsWanted: 8 }))).toEqual(['cast:world']);
    expect(keys(full({ kinds: 3, kindsWanted: 8, lands: [land({ settles: false }), commons({ settles: false })] }))).toEqual([]);
    expect(keys(full({ items: 40, itemsWanted: 120 }))).toEqual(['items:world']);
    expect(keys(full({ session: true }))).toEqual(['session:world']);
    expect(floorAt(CAST_FLOOR, 1)).toBe(8);
    expect(floorAt(CAST_FLOOR, 0.5)).toBe(4);
    expect(floorAt(CAST_FLOOR, 0)).toBe(0);
    expect(sessionDue(SESSION_FIRST - 1, undefined, 1)).toBe(false);
    expect(sessionDue(SESSION_FIRST, undefined, 1)).toBe(true);
    expect(sessionDue(100 + SESSION_EVERY, 100, 1)).toBe(true);
    expect(sessionDue(100 + SESSION_EVERY, 100, 0.5)).toBe(false);
    expect(sessionDue(1e6, undefined, 0)).toBe(false);
  });
});

describe("l'ordine: prima le promesse, poi il più vicino, poi il resto", () => {
  it('le promesse vengono prima di tutto, anche lontane; poi le terre per distanza; fra pari ciò che manca di più; in fondo ciò che non ha un posto', () => {
    const s = full({
      wanderers: [[0, 0]],
      lands: [land({ region: 'vicina', center: [2, 0], names: 1, namesWanted: 8 }), land({ region: 'lontana', center: [6, 0], weighed: false }), land({ region: 'qui', center: [0, 0], nuclei: 0, names: 0, namesWanted: 4 }), commons()],
      items: 10,
      itemsWanted: 120,
      session: true,
      promises: [{ id: 'carcere', at: [40, 40] }],
    });
    expect(orderDeficits(libraryDeficits(s)).map((d) => d.key)).toEqual(['promise:carcere', 'names:qui', 'people:qui', 'names:vicina', 'distribution:lontana', 'items:world', 'session:world']);
  });

  it('il sorteggio non c’entra: lo stesso stato dà lo stesso ordine in ogni ordine di partenza', () => {
    const s = full({ lands: [land({ region: 'a', center: [3, 0], weighed: false }), land({ region: 'b', center: [0, 3], weighed: false }), commons({ names: 0 })] });
    const once = orderDeficits(libraryDeficits(s)).map((d) => d.key);
    expect(orderDeficits([...libraryDeficits(s)].reverse()).map((d) => d.key)).toEqual(once);
    expect(LIBRARY_GENRES[0]).toBe('promise');
  });
});

describe('il tetto orario', () => {
  it('«Contenuti nuovi all’ora» per la manopola dei luoghi; zero è niente; la generazione differita non ne ha', () => {
    expect(NEW_CONTENTS_PER_HOUR).toBe(12);
    expect(contentsCeiling(12, 1)).toBe(12);
    expect(contentsCeiling(12, 0.5)).toBe(6);
    expect(contentsCeiling(12, 0.01)).toBe(1);
    expect(contentsCeiling(12, 0)).toBe(0);
    expect(contentsCeiling(0, 1)).toBe(0);
    expect(contentsCeiling(12, 0, true)).toBe(Infinity);
    expect(newContentsCeiling({})).toBe(12);
    expect(newContentsCeiling({ newContentsPerHour: 30 })).toBe(30);
  });

  it('il censimento: cinque compiti nuovi, ognuno con la manopola dei luoghi e il tetto della lobby, pagati dal mondo', () => {
    for (const task of ENRICHMENT_TASKS) {
      const row = CENSUS.find((c) => c.compito === task);
      expect(row, task).toBeDefined();
      expect(row!.coefficiente).toBe('chunks');
      expect(row!.tetto).toBe('newContentsPerHour');
      expect(isCommonTask(task)).toBe(true);
      // The knob is their rhythm through the ceiling: the Council does not ration them again (a share would go to the local models).
      expect(rationedKnob(task)).toBeUndefined();
    }
  });
});

/** Local models that say they are not offline (the director asks only with models), and count what they are asked. */
class Online extends MockAiModels {
  readonly name = 'prova' as 'offline';
  calls: string[] = [];
  /** The calls themselves (T676d: what the prompt says). */
  seen: TextCall[] = [];
  async text(call: TextCall): Promise<string> {
    this.calls.push(call.task);
    this.seen.push(call);
    return super.text(call);
  }
  count(prefix: string): number {
    return this.calls.filter((t) => t.startsWith(prefix)).length;
  }
}

/** Only the enrichment on: the other knobs at 0, so the world asks nothing else by itself. */
const QUIET = { chunks: 1, models: 0, sessions: 0, plots: 0, dialogues: 0, people: 0, packs: 0, entities: 0, inhabitants: 0, pieces: 0, reviews: 0, interiors: 0, lives: 0 };

async function world(ai: Record<string, unknown> = {}, models: MockAiModels = new Online()): Promise<{ k: Kernel; ai: Online }> {
  const cfg = JSON.parse(bundledFiles['universe.json']);
  const files = { ...bundledFiles, 'universe.json': JSON.stringify({ ...cfg, ai: { ...cfg.ai, coefficients: QUIET, ...ai } }, null, 2) };
  const k = await Kernel.boot({ files, store: memoryStore(), ai: models });
  return { k, ai: models as Online };
}

/** Until the director has nothing in hand. */
async function idle(k: Kernel): Promise<void> {
  for (let i = 0; i < 400 && k.enriching.working; i++) await new Promise((r) => setTimeout(r, 5));
}

/** The director's pump at a time of the world, until it is idle. */
async function pumpAt(k: Kernel, t: number): Promise<void> {
  k.time = t;
  k.enriching.pump();
  await idle(k);
}

describe('il direttore della libreria, sul mondo del seme', () => {
  it('chiede ciò che manca vicino al viandante, una cosa alla volta, e ciò che scrive entra nella libreria con un commit del Concilio', async () => {
    const { k, ai } = await world();
    expect(k.enriching.blocked()).toBeUndefined();
    const before = k.enriching.deficits();
    // Valmora has an atlas and nothing else of the library: weights, names, people of the regions near the start and of the commons.
    expect(before.some((d) => d.genre === 'distribution')).toBe(true);
    expect(before.some((d) => d.genre === 'names')).toBe(true);
    const commits = k.repo.log().length;
    await pumpAt(k, 10);
    expect(k.enriching.asked).toBe(1);
    expect(k.enriching.written).toBe(1);
    expect(ai.count('library.')).toBeGreaterThanOrEqual(1);
    expect(k.repo.log().length).toBe(commits + 1);
    // The first asked is the nearest: what it was is not missing any more.
    expect(k.enriching.deficits().some((d) => d.key === before[0].key)).toBe(false);
  }, 60_000);

  it('il tetto dell’ora: non più di quanti ne dice la lobby per la manopola, poi aspetta l’ora dopo', async () => {
    const { k } = await world({ newContentsPerHour: 3 });
    for (let t = 10; t < 600; t += 30) await pumpAt(k, t);
    expect(k.enriching.asked).toBe(3);
    expect(k.enriching.overHour()).toBe(true);
    await pumpAt(k, 3700);
    expect(k.enriching.asked).toBe(4);
    // Half the knob, half the contents.
    const half = await world({ newContentsPerHour: 4, coefficients: { ...QUIET, chunks: 0.5 } });
    for (let t = 10; t < 600; t += 30) await pumpAt(half.k, t);
    expect(half.k.enriching.asked).toBe(2);
  }, 120_000);

  it('niente senza chi paga, in pausa, a manopola zero o coi modelli locali: nessuna chiamata', async () => {
    const nobody = await world();
    nobody.k.council.hasCredits = (chi) => chi !== COMUNE;
    expect(nobody.k.enriching.blocked()).toMatch(/paga/);
    await pumpAt(nobody.k, 10);
    expect(nobody.ai.count('library.')).toBe(0);

    const held = await world();
    held.k.generationHeld = true;
    expect(held.k.enriching.blocked()).toMatch(/fermo/);
    await pumpAt(held.k, 10);
    expect(held.ai.count('library.')).toBe(0);

    const zero = await world({ coefficients: { ...QUIET, chunks: 0 } });
    expect(zero.k.enriching.blocked()).toMatch(/Luoghi nuovi/);

    const ceiling = await world({ newContentsPerHour: 0 });
    expect(ceiling.k.enriching.blocked()).toMatch(/zero/);

    const local = await world({}, new MockAiModels());
    expect(local.k.enriching.blocked()).toMatch(/locali/);
    await pumpAt(local.k, 10);
    expect(local.k.enriching.asked).toBe(0);
  }, 60_000);

  it('ciò che torna invalido non entra: i nomi che somigliano a una regione tornano una volta col motivo, poi sono una mancanza', async () => {
    class Bad extends Online {
      async text(call: TextCall): Promise<string> {
        if (call.task !== 'library.names') return super.text(call);
        this.calls.push(call.task);
        const region = ((call.data as { regions?: Array<{ name: string }> }).regions ?? [])[0]?.name ?? 'commons';
        return JSON.stringify({ names: [{ name: 'Castello', kind: 'place', region }, { name: 'Lago', kind: 'place', region }] });
      }
    }
    const { k, ai } = await world({}, new Bad());
    const d = k.enriching.deficits().find((x) => x.genre === 'names')!;
    const names = k.files['world/names.json'];
    expect(await k.enriching.make(d)).toBe(false);
    expect(ai.count('library.names')).toBe(2);
    expect(k.files['world/names.json']).toBe(names);
    expect(k.shortfalls.list().some((s) => s.task === 'library.names' && s.outcome === 'invalid')).toBe(true);
    // Not asked again this session.
    expect(k.enriching.next()?.key).not.toBe(d.key);
  }, 60_000);

  it('i nomi e i nuclei si aggiungono alla riserva, mai al posto di ciò che c’è; un nucleo è una famiglia, una carta di chi paga, che passa ai suoi individui', async () => {
    const { k } = await world();
    const names = k.enriching.deficits().find((d) => d.genre === 'names' && d.target !== 'commons')!;
    expect(await k.enriching.make(names)).toBe(true);
    const first = readNames(k.files);
    expect(first.length).toBeGreaterThan(0);
    expect(first.every((n) => n.region === names.target)).toBe(true);
    const people = k.enriching.deficits().find((d) => d.genre === 'people')!;
    expect(people).toBeDefined();
    expect(await k.enriching.make(people)).toBe(true);
    expect(readNames(k.files)).toEqual(first);
    const reserve = readPeople(k.files).reserve ?? [];
    expect(reserve.length).toBeGreaterThan(0);
    const family = allCards(k.files).find((c) => c.tipo === 'household');
    expect(family?.author).toBe('narrator');
    expect(family?.payer).toBe(COMUNE);
    // Placed, its individuals take the family's card.
    const placed = settleNucleus(readPeople(k.files), 0, reserve[0].members.map((_, i) => `0,1#o${i}`), 'Prato');
    expect((placed.people.find((p) => p.name === reserve[0].members[0].name) as { card?: { author?: string } }).card?.author).toBe('narrator');
  }, 60_000);

  it('una regione nuova nelle terre comuni lontane: posta dove nessuno è stato, coi suoi nomi, una carta del Cartografo pagata dal mondo', async () => {
    const { k } = await world();
    const S = k.config.chunkSize;
    const c = k.carpet()!;
    const p = k.wandererPos();
    c.ox = 0 * S + S / 2 - p.x;
    c.oy = -30 * S + S / 2 - p.y;
    const d = k.enriching.deficits().find((x) => x.genre === 'region');
    expect(d?.key).toBe('region:new:0,-4');
    const regions = readAtlas(k.files).regions.length;
    expect(await k.enriching.make(d!)).toBe(true);
    const atlas = readAtlas(k.files);
    expect(atlas.regions.length).toBe(regions + 1);
    const made = atlas.regions[atlas.regions.length - 1];
    // Near the wanderer, on land one walks that nobody has loaded (T674: north of them is a lake, and a region is never on the water).
    expect(Math.max(Math.abs(made.center[0]), Math.abs(made.center[1] + 30)) - made.radius).toBeLessThanOrEqual(REGION_SPAN);
    expect((k as unknown as { onLand(x: number, y: number): boolean }).onLand(made.center[0], made.center[1])).toBe(true);
    expect(k.chunks.has(`${made.center[0]},${made.center[1]}`)).toBe(false);
    expect(readNames(k.files).filter((n) => n.region === made.id).length).toBeGreaterThan(0);
    const card = allCards(k.files).find((x) => x.id === `region:${made.id}`);
    expect(card?.author).toBe('cartographer');
    expect(card?.payer).toBe(COMUNE);
    // The region now near: no new one asked there.
    expect(k.enriching.deficits().some((x) => x.genre === 'region')).toBe(false);
  }, 60_000);

  it('i pesi di una regione: una distribuzione nuova nel modulo, scritta una volta; la regione la dice', async () => {
    const { k } = await world();
    const d = k.enriching.deficits().find((x) => x.genre === 'distribution' && x.target !== 'commons')!;
    expect(await k.enriching.make(d)).toBe(true);
    const region = readAtlas(k.files).regions.find((r) => r.id === d.target)!;
    expect(region.distribution).toBeTruthy();
    expect(k.distributions().byId.has(region.distribution!)).toBe(true);
    const commons = k.enriching.deficits().find((x) => x.key === 'distribution:commons')!;
    expect(await k.enriching.make(commons)).toBe(true);
    expect(k.distributions().commons).toBeDefined();
    // The distribution of before is still there.
    expect(k.distributions().byId.has(region.distribution!)).toBe(true);
  }, 60_000);
});

describe('i ruoli: gli interni e le strutture che una distribuzione chiede', () => {
  it('una regione pesata chiede gli interni dei suoi ruoli e una struttura per ruolo; la struttura scritta dice il suo ruolo ed entra intera nel sorteggio', async () => {
    const { k, ai } = await world({ coefficients: { ...QUIET, models: 1, reviews: 0 } });
    // The weights first: the local Cartographer writes a settled land (dwellings, shops) for the castle, four places from the start.
    const weights = k.enriching.deficits().find((x) => x.key === 'distribution:castello')!;
    expect(await k.enriching.make(weights)).toBe(true);
    const lacks = k.enriching.deficits();
    const interior = lacks.find((x) => x.genre === 'interiors');
    const structure = lacks.find((x) => x.genre === 'structure');
    expect(interior).toBeDefined();
    expect(structure).toBeDefined();
    // The interiors come before the structure of the same land (the genres' order), so the structure is whole when it comes.
    expect(lacks.indexOf(interior!)).toBeLessThan(lacks.indexOf(structure!));
    const role = structure!.target;
    if (lacks.some((x) => x.key === `interiors:${role}`)) expect(await k.enriching.make(lacks.find((x) => x.key === `interiors:${role}`)!)).toBe(true);
    expect(k.enriching.askable(structure!)).toBe(true);
    expect(await k.enriching.make(structure!)).toBe(true);
    expect(ai.count('library.structure')).toBe(1);
    expect(ai.count('model.sculpt')).toBeGreaterThanOrEqual(1);
    const made = k.reusable().find((r) => r.role === role);
    expect(made).toBeDefined();
    expect(k.wholeStructure(made!)).toBe(true);
    // One voice alone (T676d, ADR-0387): the role still lacks half of one, another kind, plainly different from it.
    const again = k.enriching.deficits().find((x) => x.key === structure!.key);
    expect(again?.lack).toBe(LONE_LACK);
    expect(await k.enriching.make(again!)).toBe(true);
    const asked = ai.seen.filter((c) => c.task === 'library.structure').at(-1);
    expect(asked?.prompt).toContain(`one kind only, «${made!.concept}»`);
    expect(k.reusable().filter((r) => r.role === role && k.wholeStructure(r))).toHaveLength(2);
    expect(k.enriching.deficits().some((x) => x.key === structure!.key)).toBe(false);
  }, 120_000);

  it('senza lo Scultore (la manopola dei modelli a zero) la struttura aspetta', async () => {
    const { k } = await world();
    await k.enriching.make(k.enriching.deficits().find((x) => x.key === 'distribution:castello')!);
    const structure = k.enriching.deficits().find((x) => x.genre === 'structure')!;
    expect(k.enriching.askable(structure)).toBe(false);
  }, 60_000);
});

describe('la stima oraria contro una sessione rigiocata', () => {
  it('un’ora del mondo col direttore: i contenuti sono quelli che la stima dichiara, le chiamate entro la metà', async () => {
    const ai = { newContentsPerHour: 6 };
    const { k, ai: models } = await world(ai);
    for (let t = 10; t <= 3600; t += 20) await pumpAt(k, t);
    const cfg = readConfig({ ...bundledFiles, 'universe.json': JSON.stringify({ ...JSON.parse(bundledFiles['universe.json']), ai: { ...JSON.parse(bundledFiles['universe.json']).ai, ...ai, coefficients: QUIET } }) }).config.ai;
    const line = hourlyEstimate(cfg).righe.find((r) => r.voce === ENRICHMENT_LINE)!;
    const perContent = Object.values(LIBRARY_MIX).reduce((n, m) => n + m.share * m.calls, 0) * LIBRARY_RESEND;
    // The ceiling binds: the contents asked are those the estimate counts.
    expect(k.enriching.asked).toBe(6);
    expect(line.chiamate / perContent).toBeCloseTo(6, 0);
    const calls = models.count('library.');
    expect(calls).toBeGreaterThanOrEqual(line.chiamate * 0.5);
    expect(calls).toBeLessThanOrEqual(line.chiamate * 1.5);
    expect(line.dollari).toBeGreaterThan(0);
  }, 120_000);
});

describe('npm run genera: lo stesso direttore, senza tetto orario', () => {
  it('scrive ciò che manca a tutto il mondo, anche lontano, un passo per mancanza, mai una sessione', async () => {
    class Deferred extends Online {
      readonly name = 'differita' as 'offline';
    }
    const { k } = await world({ newContentsPerHour: 1, coefficients: { ...QUIET, sessions: 1 } }, new Deferred());
    k.time = 5000;
    expect(k.enriching.ceiling()).toBe(Infinity);
    // A region far from the start is lacking too.
    expect(k.enriching.deficits().some((d) => d.target === 'deserto')).toBe(true);
    const done = new Set(spiral(1).map(([x, y]) => `luogo:${x},${y}`));
    const ids: string[] = [];
    for await (const s of stepsOf(k, { luoghi: 1, modelli: 0, brani: 0, libreria: 6 } as DeferredRun, done)) {
      if (!s.id.startsWith(LIBRARY_STEP)) continue;
      ids.push(s.id);
      expect(await s.run()).toBe(true);
    }
    expect(ids).toHaveLength(6);
    expect(ids.some((id) => id.includes('session'))).toBe(false);
    expect(new Set(ids).size).toBe(6);
    // More than the ceiling of an hour (1): the generation has none.
    expect(k.enriching.written).toBeGreaterThan(1);
  }, 120_000);
});
