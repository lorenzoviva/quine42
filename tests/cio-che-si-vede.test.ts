// What one reads in the game is a text of its own (T838, ADR-0458). The author's notes on the run 5: «le descrizioni sono troppo meta». The label and
// «Esamina» showed what the Council wrote to make a thing: of a person the look for the Sculptor («figura in stile chibi, testa grande…»), of a car
// how one starts it, of a place the Cartographer's line. Four texts, each with its reader; on screen only what one sees, `glance`.

import { describe, expect, it } from 'vitest';
import { bundledFiles } from '../src/kernel/bundle';
import type { TextCall } from '../src/kernel/ai/models';
import { MockAiModels } from '../src/kernel/ai/mock';
import { taskMayWrite } from '../src/kernel/coefficients';
import { craftBreak } from '../src/kernel/fourthwall';
import { GLANCE, glanceFault, glanceOf, glanceOfPerson, mendGlance, readable, readPersonShown, sentencesOf, trimGlance } from '../src/kernel/glance';
import { GLANCE_BATCH, glanceSteps, glanceTargets, withGlances } from '../src/kernel/glanceround';
import { Kernel } from '../src/kernel/kernel';
import { reserveErrors, type ReserveContext } from '../src/kernel/npc/reserve';
import { memoryStore } from '../src/kernel/repo';
import type { FileMap, Manifest } from '../src/kernel/types';
import { seedHashes } from '../src/kernel/universes';
import { SessionClient } from '../src/session/client';
import { playerChanges, playerFiles, publicFiles } from '../src/session/files';
import { fakeLink } from '../src/session/protocol';
import { SessionServer } from '../src/session/server';
import { ThinClient } from '../src/session/thin';
import { parseArgs } from '../tools/generazione/genera';
import { DT } from './world';

const CHIBI = 'Figura in stile chibi, testa grande, donna anziana minuta. Capelli grigi raccolti in una crocchia.';

describe('la regola: che cosa si può leggere nel mondo', () => {
  it('torna a chi l’ha scritto ciò che è lungo, che rompe la quarta parete o che parla il gergo di chi lo disegna', () => {
    expect(glanceFault('Una donna minuta, coi capelli grigi raccolti in una crocchia.')).toBeUndefined();
    expect(glanceFault(CHIBI)).toMatch(/come è disegnato/);
    for (const word of ['una figura di vecchio', 'un vecchio di uno stile antico', 'il modello di una casa', 'fatto di voxel']) expect(glanceFault(`È ${word}.`), word).toMatch(/come è disegnato/);
    expect(glanceFault('Un pozzo. È vecchio. Ha tre secchi.')).toMatch(/lungo/);
    expect(glanceFault(`Un pozzo ${'molto '.repeat(50)}vecchio.`)).toMatch(/lungo/);
    expect(glanceFault('Un vecchio che sa di vivere in una simulazione.')).toMatch(/quarta parete/);
    // Nothing said is not a fault: the local rule stands in, no answer is asked twice for that.
    for (const none of [undefined, '', 3]) expect(glanceFault(none)).toBeUndefined();
  });

  it('nella lingua del mondo: uno «stile» inglese è un passo in una staccionata', () => {
    expect(craftBreak('She climbs over the stile.', 'en')).toBeUndefined();
    expect(craftBreak('A figure of an old man.', 'en')).toBe('figure');
    expect(craftBreak('Un personnage de style ancien', 'fr')).toBe('style');
    expect(craftBreak('Una mujer de estilo antiguo', 'es')).toBe('estilo');
    for (const lang of ['it', 'en', 'fr', 'es'] as const) expect(craftBreak('chibi, low-poly, 16 voxel', lang)).toBe('chibi');
  });

  it('di un testo di prima resta la prima frase senza gergo, con ciò che dice della persona', () => {
    expect(trimGlance(CHIBI)).toBe('Donna anziana minuta.');
    expect(trimGlance('Una bambina piccola e magra in stile chibi, testa grande, capelli castani. Zainetto rosa.')).toBe('Una bambina piccola e magra, capelli castani.');
    expect(trimGlance('Una piccola utilitaria bianca, ferma lungo il marciapiede. Si apre la portiera, si gira la chiave, si mette la prima.')).toBe('Una piccola utilitaria bianca, ferma lungo il marciapiede.');
    expect(trimGlance('case di pietra con porte sulla strada')).toBe('Case di pietra con porte sulla strada.');
    // A word the world has too stands where nothing else would be left.
    expect(trimGlance('Un modello di nave in bottiglia.')).toBe('Un modello di nave in bottiglia.');
    expect(trimGlance('Voxel e basta.')).toBe('');
    expect(trimGlance('Il suo codice sorgente. Un vecchio pozzo.')).toBe('Un vecchio pozzo.');
  });

  it('mai oltre la misura, tagliata dove si prende fiato; le abbreviazioni non chiudono una frase', () => {
    const long = trimGlance(`Un mobile di legno scuro, ${'con un cassetto pieno di carte ingiallite, '.repeat(12)}e basta.`);
    expect(long.length).toBeLessThanOrEqual(GLANCE.chars);
    expect(long).toMatch(/ingiallite\.$/);
    expect(sentencesOf('La sig. Rossi vende fiori. Il banco è di S. Vito. Altro.')).toEqual(['La sig. Rossi vende fiori.', 'Il banco è di S. Vito.', 'Altro.']);
  });

  it('ciò che si vede vince sulla descrizione; ciò che non regge si rammenda; di un individuo la sua, mai l’aspetto del suo tipo', () => {
    expect(glanceOf({ glance: 'Un pozzo di pietra.', description: 'Ci si attinge.' })).toBe('Un pozzo di pietra.');
    expect(glanceOf({ glance: 'Una figura in stile chibi, un pozzo di pietra.', description: 'Ci si attinge.' })).toBe('Un pozzo di pietra.');
    expect(glanceOf({ glance: 'Voxel.', description: 'Un pozzo. Ci si attinge.' })).toBe('Un pozzo.');
    expect(glanceOf(undefined)).toBe('');
    expect(mendGlance('Un pozzo. È vecchio. Ha tre secchi.')).toBe('Un pozzo. È vecchio.');
    const kind = { description: 'Un vecchio col berretto. Racconta la piena.', appearance: { look: CHIBI } };
    expect(glanceOfPerson({ glance: 'Alto e curvo.' }, kind)).toBe('Alto e curvo.');
    expect(glanceOfPerson({ look: 'Alto e curvo, barba bianca. Zoppica.' }, kind)).toBe('Alto e curvo, barba bianca.');
    expect(glanceOfPerson({ look: '' }, kind)).toBe('Un vecchio col berretto.');
    expect(readable('Il legno è consumato. È fatto di voxel. Odora di resina.')).toBe('Il legno è consumato. Odora di resina.');
  });
});

// --- A world whose texts say each who they are for ---------------------------------------------------------------------------------------

const LOOK = 'ASPETTO-DELLO-SCULTORE', TOLD = 'DESCRIZIONE-DEL-CONCILIO';
const man = (m: Record<string, unknown>): string => JSON.stringify({ version: '0.1.0', description: `${TOLD}. Altro.`, appearance: { glyph: 'P', color: '#ffffff', look: LOOK, class: 'object' }, ...m }, null, 2);

/** The seed's world with a thing, an inhabitant with an individual, an item and a region: with their glances, or as before they were written. */
function worldOf(glances: boolean): FileMap {
  const g = (glance: string) => (glances ? { glance } : {});
  const layouts = JSON.parse(bundledFiles['modules/world.layouts/manifest.json']);
  layouts.layouts.village = { ...layouts.layouts.village, ...g('Case basse attorno a una strada.') };
  return {
    ...bundledFiles,
    'modules/obj.prova/manifest.json': man({ id: 'obj.prova', name: 'Leggio', kind: 'entity', lore: 'Era del vecchio maestro.', interaction: { type: 'read' }, ...g('Un leggio di noce, alto e stretto.') }),
    'modules/npc.prova/manifest.json': man({ id: 'npc.prova', name: 'Fioraia', kind: 'entity', persona: 'Sei una fioraia.', lore: 'STORIA-DEL-TIPO', interaction: { type: 'talk' }, components: { mind: { mode: 'stay', mood: '' } }, ...g('Una donna col grembiule verde.') }),
    'modules/items.prova/manifest.json': JSON.stringify({ id: 'items.prova', name: 'Prova', kind: 'data', items: [{ id: 'item.prova', name: 'Lume', description: `${TOLD}. Altro.`, category: 'light', weight: 1, stack: 1, tags: [], glyph: 'l', color: '#ffffff', look: LOOK, ...g('Un lume di latta, coi vetri scuri.') }], recipes: [], loot: {} }),
    'modules/world.layouts/manifest.json': JSON.stringify(layouts),
    'world/people.json': JSON.stringify({ people: [{ name: 'Berta Prova', kind: 'npc.prova', job: 'fioraia', species: 'person', gender: 'female', family: [], routine: [], origin: 'prova', persona: 'Sei Berta.', story: 'Vende fiori da quarant’anni.', look: glances ? LOOK : 'Figura in stile chibi, minuta e svelta. Porta gli occhiali.', ...g('Minuta e svelta, coi capelli grigi.') }], expected: [] }),
    'world/atlas.json': JSON.stringify({ regions: [{ id: 'r-0', name: 'Terra di Prova', description: `${TOLD}. Altro.`, environment: 'village', center: [9, 9], radius: 2, ...g('Campi larghi e un filare di pioppi.') }] }),
  };
}

interface Inside {
  spawnModuleEntity(m: unknown, x: number, y: number, chunk?: string, origin?: string): number;
  offset(): { ox: number; oy: number };
}

const boot = (files: FileMap, ai = new MockAiModels()): Promise<Kernel> => Kernel.boot({ files, store: memoryStore(), ai });

/** Everything the game shows of that world: the labels, the bag, the names of the places, «Esamina» and «Leggi» without the Council. */
async function shown(k: Kernel): Promise<{ labels: Record<string, string>; texts: string[] }> {
  const inside = k as unknown as Inside;
  const p = k.wandererCarpet();
  const thing = inside.spawnModuleEntity(k.modules.get('obj.prova'), p.x + 1.5, p.y);
  const who = inside.spawnModuleEntity(k.modules.get('npc.prova'), p.x, p.y + 1.7, undefined, 'prova');
  const fallen = k.ecs.spawn({ pos: { x: p.x - 1.6, y: p.y }, glyph: { ch: 'l', color: '#ffffff' }, pickup: { item: 'item.prova', count: 1 } });
  await k.npc.ensureIdentity(who);
  k.councilAbsent = () => true;
  const { ox, oy } = inside.offset();
  const label = (id: number) => {
    const at = k.ecs.get(id, 'pos');
    const h = k.hoverAt(at.x - ox, at.y - oy);
    return h?.kind === 'entity' ? h.description : '';
  };
  const labels = {
    thing: label(thing),
    who: label(who),
    item: label(fallen),
    bag: k.itemInfo('item.prova').glance,
    place: k.placeGlance({ cx: 9, cy: 9, place: { name: 'Terra di Prova', description: `${TOLD}. Altro.` } }),
    environment: k.placeGlance({ cx: 60, cy: 60, plan: { layout: 'village' } as never, place: { name: 'Borgo', description: k.content.layouts.village.description } }),
  };
  const texts: string[] = Object.values(labels);
  k.bus.on('ui:dialog', (d: { text: string }) => void texts.push(d.text));
  for (const id of [thing, who, fallen]) await k.perform(id, 'esamina');
  await k.perform(thing, 'leggi');
  return { labels, texts };
}

describe('a schermo solo ciò che si vede', () => {
  it('l’etichetta, la borsa, il luogo ed «Esamina» non dicono mai l’aspetto né la descrizione', async () => {
    const { labels, texts } = await shown(await boot(worldOf(true)));
    expect(labels).toEqual({
      thing: 'Un leggio di noce, alto e stretto.',
      who: 'Fioraia. Minuta e svelta, coi capelli grigi.',
      item: 'Un lume di latta, coi vetri scuri.',
      bag: 'Un lume di latta, coi vetri scuri.',
      place: 'Campi larghi e un filare di pioppi.',
      environment: 'Case basse attorno a una strada.',
    });
    expect(texts.length).toBeGreaterThan(8);
    for (const t of texts) expect(t).not.toMatch(new RegExp(`${LOOK}|${TOLD}`));
    // «Esamina» finds out the story: of the thing its own, of Berta hers and never that of the florists.
    expect(texts.join('\n')).toContain('Era del vecchio maestro.');
    expect(texts.join('\n')).toContain('Vende fiori da quarant’anni.');
    expect(texts.join('\n')).not.toContain('STORIA-DEL-TIPO');
  }, 120_000);

  it('un mondo di prima si apre e si legge: la prima frase, senza il gergo, e mai l’aspetto dello Scultore', async () => {
    const k = await boot(worldOf(false));
    expect(k.faults.list().filter((f) => /prova/.test(f.key))).toEqual([]);
    const { labels, texts } = await shown(k);
    expect(labels).toMatchObject({ thing: `${TOLD}.`, item: `${TOLD}.`, bag: `${TOLD}.`, place: `${TOLD}.` });
    expect(labels.environment).toBe('Case di pietra con porte sulla strada, orti e cortili.');
    expect(labels.who).toBe('Fioraia. Minuta e svelta.');
    for (const t of texts) expect(t).not.toMatch(new RegExp(`chibi|Altro\\.|${LOOK}`));
  }, 120_000);

  it('una runa nella borsa dice tutto di sé: è il kernel a scriverne', async () => {
    const k = await boot({ ...bundledFiles });
    expect(k.itemInfo('rune:lux').glance).toBe(k.itemInfo('rune:lux').description);
    expect(k.itemInfo('item.che-non-esiste').glance).not.toMatch(/codice/);
  }, 60_000);

  it('il Narratore che esamina riceve ciò che si vede e la storia, mai l’aspetto; le frasi su come è disegnato cadono', async () => {
    class Seen extends MockAiModels {
      told: string[] = [];
      override async text(call: TextCall): Promise<string> {
        if (call.task !== 'text.examine') return super.text(call);
        this.told.push(call.prompt);
        return JSON.stringify({ text: 'Il legno è lucido. È fatto di voxel. Odora di cera.' });
      }
    }
    const ai = new Seen();
    const k = await boot(worldOf(true), ai);
    k.councilAbsent = () => false;
    const p = k.wandererCarpet();
    const thing = (k as unknown as Inside).spawnModuleEntity(k.modules.get('obj.prova'), p.x + 1.5, p.y);
    let read = '';
    k.bus.on('ui:dialog', (d: { text: string }) => void (read = d.text));
    await k.perform(thing, 'esamina');
    expect(ai.told).toHaveLength(1);
    expect(ai.told[0]).toContain('Un leggio di noce, alto e stretto.');
    expect(ai.told[0]).toContain('Era del vecchio maestro.');
    expect(ai.told[0]).not.toContain(LOOK);
    expect(read).toBe('Il legno è lucido. Odora di cera.');
  }, 120_000);
});

describe('chi scrive il resto lo scrive nella stessa risposta', () => {
  /** The local models, with the answer of a task changed; how many times each was asked. */
  class Told extends MockAiModels {
    asked: Record<string, number> = {};
    prompts: string[] = [];
    constructor(readonly change: Record<string, (answer: any, n: number) => unknown> = {}) {
      super();
      this.latency = 0;
    }
    override async text(call: TextCall): Promise<string> {
      const n = (this.asked[call.task] = (this.asked[call.task] ?? 0) + 1);
      this.prompts.push(`${call.task}\n${call.prompt}`);
      const raw = await super.text(call);
      const f = this.change[call.task];
      return f ? JSON.stringify(f(JSON.parse(raw), n)) : raw;
    }
  }
  const forged = async (ai: Told) => {
    const k = await boot({ ...bundledFiles }, ai);
    const r = await k.forgeModule('una madia di legno per il pane', 'agente', 'object');
    expect(r.ok, r.summary).toBe(true);
    return k.modules.get(r.id!)!.manifest;
  };

  it('la Fucina: nessuna chiamata in più; il gergo torna una volta al Narratore, la seconda lo rammenda la regola', async () => {
    const good = new Told();
    const first = await forged(good);
    expect(good.asked['forge.concept']).toBe(1);
    expect(first.glance).toBeTruthy();
    expect(glanceFault(first.glance)).toBeUndefined();
    // What one sees of it says nothing more to who writes its physics and its code.
    expect(good.prompts.filter((p) => /^forge\.(?:physics|code)/.test(p)).some((p) => p.includes('"glance"'))).toBe(false);

    const back = new Told({ 'forge.concept': (a, n) => ({ ...a, glance: n === 1 ? CHIBI : 'Una madia di castagno, col coperchio lucido.' }) });
    expect((await forged(back)).glance).toBe('Una madia di castagno, col coperchio lucido.');
    expect(back.asked['forge.concept']).toBe(2);
    expect(back.prompts.filter((p) => p.startsWith('forge.concept'))[1]).toMatch(/come è disegnato/);

    const stubborn = new Told({ 'forge.concept': (a) => ({ ...a, glance: 'Figura in stile chibi, una madia di castagno.' }) });
    expect((await forged(stubborn)).glance).toBe('Una madia di castagno.');
    expect(stubborn.asked['forge.concept']).toBe(2);
  }, 180_000);

  it('gli oggetti di cui si parla: torna solo chi non regge, e nessuno si perde per questo', async () => {
    const ai = new Told({ 'content.define': (a, n) => (n === 1 ? { items: a.items.map((i: object, j: number) => ({ ...i, glance: j === 0 ? CHIBI : 'Un oggetto piccolo e lucido.' })) } : { items: [] }) });
    const k = await boot({ ...bundledFiles }, ai);
    const defs = await k.introduceItems(['Pettine d’osso', 'Specchio di rame'], 'portati da qualcuno', undefined, { keep: true });
    expect(ai.asked['content.define']).toBe(2);
    expect(defs.map((d) => d.name)).toEqual(expect.arrayContaining(['Pettine d’osso', 'Specchio di rame']));
    const pack = JSON.parse(k.files['modules/items.citati/manifest.json']).items as Array<{ name: string; glance?: string }>;
    expect(pack.find((i) => i.name === 'Specchio di rame')!.glance).toBe('Un oggetto piccolo e lucido.');
    expect(pack.find((i) => i.name === 'Pettine d’osso')!.glance).toBe('Donna anziana minuta. Capelli grigi raccolti in una crocchia.');
  }, 120_000);

  it('una famiglia della riserva non torna per una parola: la regola la rammenda; col resto che non regge, si dice anche quella', () => {
    const lines = ['greet', 'work', 'rest', 'bye'].flatMap((on) => [1, 2].map((n) => ({ on, text: `Una riga di ${on} ${n}.` })));
    const member = (name: string, other: string, glance: string) => ({ name, kind: 'npc.villager', job: 'fornaio', persona: `Sei ${name}.`, look: 'alto', glance, gender: 'male', family: [{ name: other, bond: 'fratello', kind: 'sibling' }], routine: [], repertoire: lines });
    const ctx: ReserveContext = {
      world: 'Prova',
      kinds: new Map([['npc.villager', 'person']]),
      regions: new Set(),
      fits: new Set(),
      taken: [],
      meta: () => undefined,
      glances: {
        glanceFault: (t) => glanceFault(t),
        glance: (t) => {
          const g = mendGlance(t);
          return g ? { glance: g } : {};
        },
      },
    };
    const pair = { members: [member('Tazio Rovere', 'Ulderico Rovere', CHIBI), member('Ulderico Rovere', 'Tazio Rovere', 'Alto e curvo.')] };
    const ok = reserveErrors([pair], ctx);
    expect(ok.errors).toEqual([]);
    expect(ok.kept[0].members.map((m) => m.glance)).toEqual(['Donna anziana minuta. Capelli grigi raccolti in una crocchia.', 'Alto e curvo.']);
    const bad = reserveErrors([pair, { members: [member('Solo Nessuno', 'Altrove', 'Piccolo.')] }], ctx);
    expect(bad.kept).toHaveLength(1);
    expect(bad.errors.join('\n')).toMatch(/Tazio Rovere: ciò che si vede parla di come è disegnato/);
  });

  it('una Genesi offline: ogni cosa, ogni persona, ogni regione e ogni ambiente che ne nasce ha ciò che se ne vede', async () => {
    const ai = new MockAiModels();
    ai.latency = 0;
    const k = await boot({ ...bundledFiles }, ai);
    expect(await k.runGenesis('un regno di pastori sulle colline')).toBe(true);
    const people = JSON.parse(k.files['world/people.json'] ?? '{}') as { reserve?: Array<{ members: Array<{ name: string; glance?: string }> }> };
    const born: Array<{ name: string; glance?: string }> = [
      ...JSON.parse(k.files['world/atlas.json']).regions,
      ...Object.values(k.content.layouts).filter((l) => ['Stazzo', 'Macchia'].includes(l.name)),
      ...(people.reserve ?? []).flatMap((n) => n.members),
      ...[...k.modules.values()].map((m) => m.manifest as Manifest).filter((m) => m.origin === 'genesi' && (m.kind === 'entity' || m.kind === 'item')),
    ];
    expect(born.length).toBeGreaterThan(8);
    for (const b of born) {
      expect(b.glance, b.name).toBeTruthy();
      expect(glanceFault(b.glance), b.name).toBeUndefined();
    }
  }, 240_000);
});

describe('ciò che esce a un client (regola 8f)', () => {
  it('delle cose, degli oggetti e delle regioni solo ciò che si vede; mai la descrizione né l’aspetto, neanche dove manca', () => {
    for (const glances of [true, false]) {
      const files = worldOf(glances);
      for (const out of [playerFiles(files), publicFiles(files), playerChanges(files, ['modules/obj.prova/manifest.json', 'modules/items.prova/manifest.json', 'world/atlas.json'])]) {
        expect(JSON.stringify(out)).not.toContain(LOOK);
        const thing = JSON.parse(out['modules/obj.prova/manifest.json']!), item = JSON.parse(out['modules/items.prova/manifest.json']!).items[0], region = JSON.parse(out['world/atlas.json']!).regions[0];
        for (const [o, glance] of [[thing, 'Un leggio di noce, alto e stretto.'], [item, 'Un lume di latta, coi vetri scuri.'], [region, 'Campi larghi e un filare di pioppi.']] as const) {
          expect(o.description).toBeUndefined();
          expect(o.glance).toBe(glances ? glance : `${TOLD}.`);
        }
      }
      // What a system does, a terrain is: they are no thing of the world, and their description stays.
      expect(JSON.parse(playerFiles(files)['modules/sys.needs/manifest.json']).description).toBeTruthy();
    }
  });

  it('di una persona: il nome, il mestiere, ciò che si vede e la frase di ciò che fa, mai dove va né la sua storia', async () => {
    const files = worldOf(true);
    files['universe.json'] = JSON.stringify({ ...JSON.parse(files['universe.json']), game: { mode: 'multiplayer', death: 3 } });
    const k = await boot(files);
    const server = new SessionServer(k);
    const { server: s, client: c } = fakeLink();
    server.connect(s);
    const heard: string[] = [];
    c.onMessage((m) => heard.push(JSON.stringify(m)));
    const session = new SessionClient(c, { id: 'anna' });
    await session.ready;
    const anna = new ThinClient(await Kernel.boot({ files: session.files, store: memoryStore(), ai: new MockAiModels(), mirror: true }), session);
    const run = (n: number) => {
      for (let i = 0; i < n; i++) {
        anna.k.tick(DT);
        anna.frame(DT);
        server.tick(DT);
      }
    };
    run(6);
    const at = k.ecs.get(k.wandererAt('anna')!.entity, 'pos');
    const who = (k as unknown as Inside).spawnModuleEntity(k.modules.get('npc.prova'), at.x + 1.6, at.y, undefined, 'prova');
    await k.npc.ensureIdentity(who);
    k.npc.doing = () => ({ activity: 'stroll', still: false, text: 'torna a casa', planned: false });
    run(80);
    const here = anna.k.ecs.query('identity').find((e) => anna.k.ecs.get(e, 'identity').name === 'Berta Prova')!;
    expect(anna.k.ecs.get(here, 'identity')).toEqual({ name: 'Berta Prova', job: 'fioraia', glance: 'Minuta e svelta, coi capelli grigi.', doing: 'torna a casa' });
    const p = anna.k.ecs.get(here, 'pos'), { ox, oy } = (anna.k as unknown as Inside).offset();
    expect(anna.k.hoverAt(p.x - ox, p.y - oy)).toMatchObject({ name: 'Berta Prova', description: 'Fioraia. Minuta e svelta, coi capelli grigi.', extra: 'torna a casa' });
    const wire = heard.join('\n');
    for (const secret of [LOOK, TOLD, 'quarant’anni', 'STORIA-DEL-TIPO', 'Sei Berta']) expect(wire).not.toContain(secret);
  }, 180_000);

  it('dal filo si leggono quei quattro testi, tagliati, e niente altro', () => {
    expect(readPersonShown({ name: 'Berta', look: LOOK, story: 'x', way: 'home', glance: 'g'.repeat(900), doing: 4 })).toEqual({ name: 'Berta', glance: 'g'.repeat(GLANCE.chars) });
    for (const odd of [undefined, null, 3, 'x', [], { job: 'fornaio' }]) expect(readPersonShown(odd)).toBeUndefined();
  });
});

describe('il giro sui mondi già nati (`--rigenera testi`)', () => {
  it('chiede solo ciò che manca, mai ciò che è del seme com’è né ciò che ha scritto il master, e scrive solo quello', () => {
    const files = worldOf(false);
    const atlas = JSON.parse(files['world/atlas.json']);
    atlas.regions.push({ ...atlas.regions[0], id: 'del-master', master: true });
    files['world/atlas.json'] = JSON.stringify(atlas);
    const targets = glanceTargets(files);
    const ids = targets.map((t) => t.id);
    expect(ids).toEqual(expect.arrayContaining(['person:Berta Prova', 'module:npc.prova', 'module:obj.prova', 'item:item.prova', 'region:r-0', 'environment:village']));
    expect(ids).not.toContain('region:del-master');
    expect(targets.findIndex((t) => t.kind === 'thing')).toBeGreaterThan(targets.map((t) => t.kind).lastIndexOf('person'));

    const changes = withGlances(files, new Map([['person:Berta Prova', 'Minuta e svelta.'], ['region:r-0', 'Campi larghi.'], ['item:item.prova', 'Un lume.']]));
    expect(Object.keys(changes).sort()).toEqual(['modules/items.prova/manifest.json', 'world/atlas.json', 'world/people.json']);
    for (const p of Object.keys(changes)) expect(taskMayWrite('library.glance', p), p).toBe(true);
    expect(JSON.parse(changes['world/people.json']).people[0]).toEqual({ ...JSON.parse(files['world/people.json']).people[0], glance: 'Minuta e svelta.' });
    const after = { ...files, ...changes };
    expect(glanceTargets(after).map((t) => t.id)).toEqual(ids.filter((id) => !['person:Berta Prova', 'region:r-0', 'item:item.prova'].includes(id)));
    // What has one keeps it.
    expect(withGlances(after, new Map([['region:r-0', 'Altro.']]))).toEqual({});
    // A file of the seed as it came follows the seed.
    const pack = 'modules/items.base/manifest.json';
    expect(glanceTargets({ [pack]: bundledFiles[pack] }).length).toBeGreaterThan(10);
    expect(glanceTargets({ [pack]: bundledFiles[pack], 'seed.json': JSON.stringify(seedHashes({ [pack]: bundledFiles[pack] })) })).toEqual([]);
  });

  it('i passi: lotti con un nome loro, una volta; ciò che non regge torna una volta col motivo', async () => {
    class Round extends MockAiModels {
      calls: TextCall[] = [];
      override async text(call: TextCall): Promise<string> {
        if (call.task === 'library.glance') this.calls.push(call);
        const raw = await super.text(call);
        if (call.task !== 'library.glance' || this.calls.length > 1) return raw;
        const a = JSON.parse(raw) as { glances: Array<{ id: string; glance: string }> };
        a.glances[0].glance = CHIBI;
        a.glances.splice(1, 1);
        return JSON.stringify(a);
      }
    }
    const ai = new Round();
    ai.latency = 0;
    const k = await boot(worldOf(false), ai);
    k.councilAbsent = () => false;
    const targets = glanceTargets(k.files);
    const steps: string[] = [];
    for await (const s of glanceSteps(k, {}, new Set())) {
      steps.push(s.id);
      expect(await s.run()).toBe(true);
    }
    expect(steps).toHaveLength(Math.ceil(targets.length / GLANCE_BATCH));
    expect(steps[0]).toBe(`testi:${targets[0].id}`);
    expect(ai.calls).toHaveLength(steps.length + 1);
    expect(ai.calls[1].prompt).toMatch(/SOME CAME BACK/);
    expect(ai.calls[1].prompt).toMatch(/come è disegnato/);
    expect(ai.calls[1].prompt).toMatch(/manca nella risposta/);
    expect(glanceTargets(k.files)).toEqual([]);
    expect(k.modules.get('obj.prova')!.manifest.glance).toBe(`${TOLD}.`);
    // Taken up again: nothing to ask.
    for await (const s of glanceSteps(k, {}, new Set())) throw new Error(s.id);
  }, 120_000);

  it('il comando', () => {
    expect(parseArgs(['neapolis', '--rigenera', 'testi', '--via', 'coda', '--tetto', '2'])).toMatchObject({ rigenera: 'testi', mode: 'testi', name: 'neapolis', via: 'coda', tetto: 2 });
  });
});
