// T669 (ADR-0353; docs/design/mondo-dalla-libreria.md § 13, L11): the round of the library over a universe of before. The Cartographer gives the
// structures without a role their role, a common name and whether they are one of a kind; the Narrator writes the repertoire of the individuals
// born before it, and a nucleus of the reserve for every kind of inhabitant nobody is (the author's answer 2 A of T659); then the director of the
// library. What comes back invalid goes back once, then stays as it was. The strangers are cleaned on the disk before (`pulisci-offline.ts
// --estranei`). The local models answer: no network.

import { describe, expect, it } from 'vitest';
import { MockAiModels } from '../src/kernel/ai/mock';
import type { TextCall } from '../src/kernel/ai/models';
import { bundledFiles } from '../src/kernel/bundle';
import { Kernel } from '../src/kernel/kernel';
import { memoryStore } from '../src/kernel/repo';
import { readPeople } from '../src/kernel/npc/model';
import { libraryRoundSteps } from '../src/kernel/libraryround';
import { LIBRARY_STEP } from '../src/kernel/deferred';
import { distinctiveWords, namedAlready } from '../src/kernel/promises';
import { reusableOf } from '../src/kernel/reuse';
import { BEFORE_LIBRARY_ROUND, beforeTag } from '../src/kernel/regenerate';
import { parseArgs } from '../tools/generazione/genera';
import { cleanPeople, cleanPlots, isStranger, worldMapsPrefix } from '../lab/scripts/pulisci-offline';

/** The local models as the round's queue: not offline (the director asks only with models), they count what they are asked. */
class Round extends MockAiModels {
  readonly name = 'differita' as 'offline';
  calls: string[] = [];
  /** The first answer of the review, when a test writes it. */
  review?: (d: { structures: string[] }) => unknown;
  async text(call: TextCall): Promise<string> {
    this.calls.push(call.task);
    if (call.task === 'library.review' && this.review) {
      const answer = this.review((call.data ?? {}) as { structures: string[] });
      this.review = undefined;
      return JSON.stringify(answer);
    }
    return super.text(call);
  }
}

/** Only the library on: the other knobs at 0. */
const QUIET = { chunks: 1, models: 0, sessions: 0, plots: 0, dialogues: 0, people: 0, packs: 0, entities: 0, inhabitants: 0, pieces: 0, reviews: 0, interiors: 0, lives: 0 };

/** An individual of before: of a kind of the seed, with no repertoire. */
const BEFORE = { name: 'Gualtiero Brina', kind: 'npc.villager', persona: 'Sei Gualtiero, mugnaio del borgo.', job: 'mugnaio', story: 'Macina il grano del borgo da trent’anni.', origin: '1,0#0' };

async function world(models = new Round()): Promise<{ k: Kernel; ai: Round }> {
  const cfg = JSON.parse(bundledFiles['universe.json']);
  const people = JSON.parse(bundledFiles['world/people.json'] ?? '{"people":[]}');
  const files = {
    ...bundledFiles,
    'universe.json': JSON.stringify({ ...cfg, ai: { ...cfg.ai, coefficients: QUIET } }, null, 2),
    'world/people.json': JSON.stringify({ ...people, people: [...(people.people ?? []), BEFORE] }, null, 2),
  };
  const k = await Kernel.boot({ files, store: memoryStore(), ai: models });
  return { k, ai: models };
}

describe('il giro della libreria, sul mondo del seme', () => {
  it('le voci delle strutture: il ruolo su ogni voce, il nome comune al posto del nome proprio, l’unica tiene il suo; ciò che non regge torna una volta', async () => {
    const { k, ai } = await world();
    const roleless = k.structuresWithoutRole().map((r) => r.concept);
    expect(roleless).toContain('Locanda del Cinghiale, con la cantina delle botti');
    const ids = k.reusable().find((r) => r.concept === 'Locanda del Cinghiale, con la cantina delle botti')!.entries.map((e) => e.id);
    // The first answer gives the inn a common name with a proper one in it, and the sanctuary is one of a kind.
    ai.review = (d) => ({
      structures: d.structures.map((concept) =>
        concept.startsWith('Locanda del Cinghiale')
          ? { concept, role: 'inn', common: 'la locanda di Berto con la cantina', unique: false }
          : concept.startsWith('Santuario')
            ? { concept, role: 'worship', common: concept, unique: true }
            : { concept, role: 'dwelling', common: concept.toLowerCase(), unique: false },
      ),
    });
    const n = await k.reviewLibraryStructures(roleless);
    // The inn came back once (a proper name) and the mock wrote its concept as it is the second time: it has a capital after the first word too,
    // so it stays without a role; every other one is written.
    expect(ai.calls.filter((t) => t === 'library.review')).toHaveLength(2);
    expect(n).toBe(roleless.length - 1);
    expect(k.feed().some((e) => e.task === 'library.review' && /nome proprio/.test(e.text))).toBe(true);
    const after = k.reusable();
    const sanctuary = after.find((r) => r.concept === "Santuario della Luna d'Argento")!;
    expect(sanctuary).toMatchObject({ role: 'worship', unique: true });
    const forge = after.find((r) => r.entries.some((e) => e.id === 'struttura-fucina'))!;
    expect(forge.concept).toBe('fucina del fabbro, con la carbonaia sotto terra');
    expect(forge.role).toBe('dwelling');
    // The plans of before ask it by its old concept, whose id is not the entry's: still found (`was`).
    expect(forge.aliases).toEqual(['Fucina del fabbro, con la carbonaia sotto terra']);
    expect(reusableOf(after, 'Fucina del fabbro, con la carbonaia sotto terra')?.entries.map((e) => e.id)).toEqual(['struttura-fucina']);
    // The entry keeps its id: the places that wear it by the old concept still find it.
    expect(after.find((r) => r.entries.some((e) => ids.includes(e.id)))?.role).toBeUndefined();
    expect(k.structuresWithoutRole().map((r) => r.concept)).toEqual(['Locanda del Cinghiale, con la cantina delle botti']);
    expect(k.repo.log().some((c) => /le voci delle strutture/.test(c.message))).toBe(true);
  }, 120_000);

  it('il repertorio degli individui di prima, e un nucleo per ogni tipo che nessuno è (anche un animale)', async () => {
    const { k } = await world();
    expect(k.peopleWithoutRepertoire().map((p) => p.name)).toEqual(['Gualtiero Brina']);
    expect(await k.writePeopleRepertoires(['Gualtiero Brina'])).toBe(1);
    const p = readPeople(k.files).people.find((x) => x.name === 'Gualtiero Brina')!;
    expect(p.repertoire!.length).toBeGreaterThanOrEqual(4);
    expect(p.story).toBe(BEFORE.story);
    expect(k.peopleWithoutRepertoire()).toEqual([]);
    // npc.villager has an individual now; the cat has none.
    expect(k.kindsWithoutIndividual().map((x) => x.id)).toEqual(['npc.cat']);
    expect(await k.peopleOfKind({ id: 'npc.cat', name: 'Gatto' })).toBe(true);
    expect(readPeople(k.files).reserve!.some((n) => n.members.some((m) => m.kind === 'npc.cat'))).toBe(true);
    expect(k.kindsWithoutIndividual()).toEqual([]);
  }, 120_000);

  it('i passi del giro, in ordine: la bibbia, le voci, i repertori, i tipi, poi il direttore della libreria; un passo fatto non torna', async () => {
    const { k } = await world();
    const ids: string[] = [];
    for await (const s of libraryRoundSteps(k, { max: 3 }, new Set(['giro:bibbia']))) {
      ids.push(s.id);
      expect(await s.run()).toBe(true);
    }
    expect(ids.includes('giro:bibbia')).toBe(false);
    expect(ids.slice(0, 2)).toEqual(['giro:voci:0', 'giro:voci:1']);
    expect(ids[2]).toBe('giro:repertorio:0');
    expect(ids[3]).toBe('giro:tipo:npc.cat');
    const director = ids.filter((id) => id.startsWith(LIBRARY_STEP));
    expect(director).toHaveLength(3);
    expect(ids.length).toBe(4 + 3);
    // The roles the review wrote are those the director furnishes now.
    expect(k.usedRoles()).toContain('dwelling');
  }, 180_000);

  it('le promesse di una bibbia di prima, che scriveva «Nome, che cos’è» e «Nome: chi è»', async () => {
    const cfg = JSON.parse(bundledFiles['universe.json']);
    const bible = JSON.parse(bundledFiles['world/bible.json']);
    const files = {
      ...bundledFiles,
      'universe.json': JSON.stringify({ ...cfg, ai: { ...cfg.ai, coefficients: QUIET } }, null, 2),
      'world/bible.json': JSON.stringify({ ...bible, places: ['Osteria del Gallo Nero, in fondo alla strada dei mulini'], characters: ['Nerina Valli, la cuoca dell’osteria: sala il brodo due volte'] }, null, 2),
    };
    const k = await Kernel.boot({ files, store: memoryStore(), ai: new Round() });
    const made = await k.biblePromises();
    expect(made.map((p) => [p.name, p.kind, p.line])).toEqual([
      ['Osteria del Gallo Nero', 'structure', 'in fondo alla strada dei mulini'],
      ['Nerina Valli', 'person', 'la cuoca dell’osteria: sala il brodo due volte'],
    ]);
    expect(made[0].role).toBe('inn');
  }, 120_000);

  it('ciò che la bibbia nomina e il mondo ha già, con parole sue, non è una promessa', () => {
    const names = ['Campagne di Pianalba', 'Ferrolva, piazza della Stazione', 'il molo della Torre degli Ormeggi', 'Miniere di Brunasca (pozzo)'];
    expect(distinctiveWords('La Torre degli Ormeggi')).toEqual(['torre', 'ormeggi']);
    expect(namedAlready('La campagna di Pianalba', names)).toBe(true);
    expect(namedAlready('La Piazza della Stazione di Ferrolva', names)).toBe(true);
    expect(namedAlready('La Torre degli Ormeggi', names)).toBe(true);
    expect(namedAlready('Le Miniere di Brunasca', names)).toBe(true);
    expect(namedAlready("L'Osteria del Fazzoletto Rosso", names)).toBe(false);
    expect(namedAlready('Il Vicolo degli Orologiai', names)).toBe(false);
  });

  it('il comando: --rigenera libreria, con il suo tag di prima', () => {
    expect(beforeTag('libreria')).toBe(BEFORE_LIBRARY_ROUND);
    expect(parseArgs(['neapolis', '--rigenera', 'libreria', '--libreria', '40', '--tetto', '15'], 'H:/x')).toMatchObject({ rigenera: 'libreria', mode: 'libreria', libreria: 40, tetto: 15 });
    expect(parseArgs(['neapolis', '--rigenera', 'modelli', '--libreria', '40'], 'H:/x')).toMatch(/opzione sconosciuta/);
  });
});

describe('la pulizia degli estranei (pulisci-offline.ts --estranei)', () => {
  it('i piani di un altro mondo, gli individui di un tipo che il mondo non ha, le trame di soli estranei', () => {
    const prefix = worldMapsPrefix('aurora', 1337, 'Neon sulla Pioggia');
    expect(prefix).toMatch(/^maps\/aurora_1337_[0-9a-f]{8}_$/);
    expect(prefix).not.toBe(worldMapsPrefix('aurora', 1337, 'Il Regno di Valmora'));
    const kinds = new Set(['npc.cuoca']);
    const people = [
      { name: 'Ada', kind: 'npc.cuoca', family: [{ name: 'Ugo' }, { name: 'Bea' }] },
      { name: 'Ugo', kind: 'npc.ingegnere' },
      { name: 'Bea', kind: 'npc.cuoca' },
    ];
    const out = cleanPeople(people, (p) => isStranger(p, kinds));
    expect(out.gone.map((p) => p.name)).toEqual(['Ugo']);
    expect(out.kept.find((p) => p.name === 'Ada')!.family).toEqual([{ name: 'Bea' }]);
    const plots = cleanPlots([{ title: 'a', involved: ['Ugo'] }, { title: 'b', involved: ['Ugo', 'Ada'] }, { title: 'c', involved: [] }], new Set(['Ugo']));
    expect(plots.gone.map((t) => t.title)).toEqual(['a']);
    expect(plots.kept.map((t) => t.title)).toEqual(['b', 'c']);
  });
});
