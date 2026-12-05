// T667 (ADR-0351; docs/design/mondo-dalla-libreria.md § 7, the L8 of its chain): the promises. Whoever names a thing the world does not have
// declares it, and a name not declared goes back once; a promise is registered and bound at once (the free land with its region reserved, or
// a building of a composed place nobody entered: the unseen); the enrichment writes it first; who arrives before finds the shell (the name, a
// building shut, nobody inside), and after the interior and its people, the outside as it was; what a wanderer entered, met or opened never
// changes; a quest to a person promised waits, then is done. The local models answer, scripted where a test needs a text: no network.

import { describe, expect, it } from 'vitest';
import { MockAiModels } from '../src/kernel/ai/mock';
import type { TextCall } from '../src/kernel/ai/models';
import { readAtlas, writeAtlas } from '../src/kernel/atlas';
import { bundledFiles } from '../src/kernel/bundle';
import { Kernel } from '../src/kernel/kernel';
import { memoryStore } from '../src/kernel/repo';
import { npcReply } from '../src/kernel/agents/minds';
import { readPeople } from '../src/kernel/npc/model';
import { reviewPlot, type Plot } from '../src/kernel/npc/plots';
import { playerFiles, publicFiles } from '../src/session/files';
import {
  biblePlaceRole,
  declaredOf,
  freeInRegion,
  freeLand,
  knownNames,
  largestLot,
  namesField,
  nextPromiseId,
  properNames,
  PROMISES_FILE,
  PROMISES_PER_HOUR,
  promisesInHour,
  readPromises,
  readSeen,
  stripNames,
  structureSlot,
  undeclaredNames,
  unseenHost,
  withSeen,
  writePromises,
  type PromiseEntry,
} from '../src/kernel/promises';

describe('i nomi propri di un testo e quelli che il mondo conosce', () => {
  const known = knownNames(['Nino Ferraris', 'Berta', 'Valmora', 'Bar Sport Da Nino'], ["Il Crocicchio dell'Orso è nel bosco"]);

  it('un nome a metà frase è un nome; uno a inizio frase no; i titoli e i giorni da soli no', () => {
    expect(properNames('La chiave è nel carcere di Slutosta, oltre il fiume. Ne parla anche Nino Ferraris.')).toEqual(['Slutosta', 'Nino Ferraris']);
    expect(properNames("Mia sorella Rosa tiene la locanda al Crocicchio dell'Orso. Dio ci aiuti!")).toEqual(['Rosa', "Crocicchio dell'Orso"]);
    expect(properNames('Ho visto Mastro Abbondio e il Re ieri: dicono che a Valmora piova.')).toEqual(['Mastro Abbondio', 'Valmora']);
    expect(properNames('I lost it near the Mill of the Ford, on Monday. Ask Lady Mara.')).toEqual(['Mill of the Ford', 'Lady Mara']);
    expect(properNames('Slutosta è lontana.')).toEqual([]);
  });

  it('un nome che il mondo non ha e che il testo non dichiara è da rimandare; uno dichiarato, anche in parte, no', () => {
    expect(undeclaredNames(['La chiave è nel carcere di Slutosta.'], known)).toEqual(['Slutosta']);
    expect(undeclaredNames(['La chiave è nel carcere di Slutosta.'], known, ['il carcere di Slutosta'])).toEqual([]);
    expect(undeclaredNames(['Ne parla anche Nino Ferraris, e anche Nino.'], known)).toEqual([]);
    expect(undeclaredNames(["Vado al Crocicchio dell'Orso da Rosa."], known)).toEqual(['Rosa']);
  });

  it('il secondo rifiuto toglie le frasi che dicono il nome, e niente altro', () => {
    expect(stripNames('La chiave è nel carcere di Slutosta, oltre il fiume. Ne parla anche Nino.', ['Slutosta'])).toBe('Ne parla anche Nino.');
    expect(stripNames('Solo Slutosta.', ['Slutosta'])).toBe('');
  });
});

describe('il registro e le dichiarazioni, letti senza fidarsi', () => {
  it('il registro tiene solo promesse di un genere noto, una per nome e per id; scritto e riletto resta uguale', () => {
    const files = { [PROMISES_FILE]: JSON.stringify({ promises: [{ id: 'p1', name: 'Carcere di Slutosta', kind: 'structure', role: 'defense', by: 'Berta', at: [3, -4], state: 'open' }, { id: 'p2', name: 'Carcere di Slutosta', kind: 'structure', by: 'x' }, { id: 'p3', name: 'Rosa', kind: 'dragon' }, { id: '../x', name: 'Z', kind: 'place' }, { id: 'p4', name: 'Rosa Vetrani', kind: 'person', state: 'strano', by: 'Berta', in: 'p1' }] }) };
    const list = readPromises(files);
    expect(list.map((p) => p.id)).toEqual(['p1', 'p4']);
    expect(list[1].state).toBe('open');
    expect(readPromises({ [PROMISES_FILE]: writePromises(list) })).toEqual(list);
    expect(nextPromiseId(list)).toBe('p5');
    expect(readPromises({ [PROMISES_FILE]: '{' })).toEqual([]);
  });

  it('una dichiarazione dice un nome e un genere; ruolo, direzione e luogo solo se veri; al più quattro', () => {
    const d = declaredOf({ names: [{ name: 'Carcere di Slutosta', kind: 'structure', role: 'defense', direction: 'north', near: true, in: 'Colle' }, { name: 'X', kind: 'drago' }, { name: 'Rosa', kind: 'person', role: 'inn', direction: 'su' }, { name: 'Carcere di Slutosta', kind: 'place' }, { name: 'A', kind: 'place' }, { name: 'B', kind: 'place' }, { name: 'C', kind: 'place' }] });
    expect(d).toHaveLength(4);
    expect(d[0]).toEqual({ name: 'Carcere di Slutosta', kind: 'structure', role: 'defense', direction: 'north', near: true, in: 'Colle' });
    expect(d[1]).toEqual({ name: 'Rosa', kind: 'person' });
  });

  it('oltre il tetto dell’ora lo schema lascia passare solo i nomi elencati', () => {
    expect(namesField().items?.properties?.name.enum).toBeUndefined();
    expect(namesField(['Osteria della Luna']).items?.properties?.name.enum).toEqual(['Osteria della Luna']);
    const list: PromiseEntry[] = Array.from({ length: PROMISES_PER_HOUR }, (_, i) => ({ id: `p${i + 1}`, name: `N${i}`, kind: 'place', by: 'Berta', state: 'open', time: 100 + i }));
    expect(promisesInHour(list, 200)).toBe(PROMISES_PER_HOUR);
    expect(promisesInHour(list, 100 + 3600 + 10)).toBe(0);
    // The bible's are not new: the Genesis wrote them.
    expect(promisesInHour(list.map((p) => ({ ...p, by: 'bible' })), 200)).toBe(0);
  });

  it('la terra libera: dove nessuno ha un piano, lontano dalle regioni e dal principio, nella direzione detta; la stessa ogni volta', () => {
    const atlas = { regions: [{ id: 'r', name: 'Colle', description: '', environment: 'e', center: [0, -5] as [number, number], radius: 1 }] };
    const explored = new Set(['0,-1', '0,-2', '0,-3']);
    const at = freeLand({ atlas, from: [0, 0], direction: 'north', seed: 7, name: 'Slutosta', radius: 0, explored });
    expect(at[0]).toBe(0);
    expect(at[1]).toBeLessThan(-6);
    expect(explored.has(at.join(','))).toBe(false);
    expect(freeLand({ atlas, from: [0, 0], direction: 'north', seed: 7, name: 'Slutosta', radius: 0, explored })).toEqual(at);
    expect(freeInRegion([0, -5], 1, new Set(['0,-5']), new Set(['-1,-6']))).toEqual([0, -6]);
  });

  it('un luogo della bibbia è un edificio dalla prima parola del suo nome, se la dice', () => {
    expect(biblePlaceRole('Bar Sport Da Nino')).toBe('inn');
    expect(biblePlaceRole('Il Carcere di Slutosta')).toBe('defense');
    expect(biblePlaceRole('Colle San Rocco')).toBeUndefined();
  });

  it('i segni del visto: una volta sola; un edificio entrato non accoglie una promessa; il lotto più grande è il primo', () => {
    const s1 = withSeen(undefined, 'entered', 0)!;
    expect(withSeen(s1, 'entered', 0)).toBeUndefined();
    expect(readSeen(withSeen(s1, 'met', 'Rosa'))).toEqual({ entered: [0], met: ['Rosa'] });
    const plan = { structures: [{ concept: 'una casa' }] };
    expect(unseenHost(plan, 2, 1)).toBe(true);
    // A common house too.
    expect(unseenHost({ structures: [] }, 2, 1)).toBe(true);
    expect(unseenHost({ ...plan, seenParts: s1 }, 2, 1)).toBe(false);
    expect(unseenHost(plan, 0, 0)).toBe(false);
    expect(unseenHost({ structures: [{ concept: 'x', complex: 'm' }] }, 2, 1)).toBe(false);
    expect(unseenHost({ ...plan, promise: { id: 'p1' } }, 2, 1)).toBe(false);
    const lots = [{ x0: 0, y0: 0, x1: 2, y1: 2 }, { x0: 5, y0: 5, x1: 10, y1: 10 }];
    expect(structureSlot(lots, 1)).toBe(0);
    expect(largestLot(lots)).toBe(1);
  });
});

describe('la missione che manda da chi è stato promesso', () => {
  const people = { people: [{ name: 'Berta', kind: 'npc.villager', species: 'person', family: [], memories: [] }], expected: [] } as unknown as Parameters<typeof reviewPlot>[1];
  const plot: Plot = { id: 't', title: 'La chiave', mystery: 'Una chiave.', involved: ['Berta'], beats: [{ day: 0, moment: 'day', who: 'Berta', where: 'square', what: 'cerca la chiave' }], start: 0, state: 'active', quest: { from: 'Berta', text: 'Parla con Rosa Vetrani.', goal: { type: 'talk', to: 'Rosa Vetrani' }, state: 'offered' } };

  it('a una persona che non esiste la missione si toglie; a una promessa resta, e aspetta', () => {
    expect(reviewPlot(plot, people).plot?.quest).toBeUndefined();
    expect(reviewPlot(plot, people, [], ['Rosa Vetrani']).plot?.quest?.goal.to).toBe('Rosa Vetrani');
  });
});

/** Local models that say they are not offline (the Council of a world of its own), with the replies of a test first. */
class Online extends MockAiModels {
  readonly name = 'prova' as 'offline';
  calls: TextCall[] = [];
  replies: unknown[] = [];
  async text(call: TextCall): Promise<string> {
    this.calls.push(call);
    if (call.task === 'npc.reply' && this.replies.length) return JSON.stringify(this.replies.shift());
    return super.text(call);
  }
  count(task: string): number {
    return this.calls.filter((c) => c.task === task).length;
  }
}

/** Only what the test asks: the knobs that make the world ask by itself at 0, the Sculptor on (a structure of a role may be written). */
const QUIET = { chunks: 1, models: 1, sessions: 0, plots: 0, dialogues: 0, people: 0, packs: 0, entities: 0, inhabitants: 0, pieces: 0, reviews: 0, interiors: 0, lives: 0 };

async function world(models: MockAiModels = new Online(), extra: Record<string, string> = {}): Promise<{ k: Kernel; ai: Online }> {
  const cfg = JSON.parse(bundledFiles['universe.json']);
  const files = { ...bundledFiles, ...extra, 'universe.json': JSON.stringify({ ...cfg, ai: { ...cfg.ai, coefficients: QUIET } }, null, 2) };
  const k = await Kernel.boot({ files, store: memoryStore(), ai: models });
  return { k, ai: models as Online };
}

const SAID = 'La chiave è nel carcere di Slutosta, a nord. Ci lavora mia cugina Rosa Vetrani.';
const DECLARED = [
  { name: 'Carcere di Slutosta', kind: 'structure', role: 'defense', direction: 'north', line: 'la prigione sul colle' },
  { name: 'Rosa Vetrani', kind: 'person', in: 'Carcere di Slutosta', line: 'la carceriera' },
];
const berta = (k: Kernel) => ({ name: 'Berta', persona: 'una fornaia', mood: 'calmo', mode: 'wander', carrying: [], place: 'Piazza', history: [], facts: {}, chi: k.wanderer().id });

/** The structure entities of a place, with their forms. */
const buildings = (k: Kernel, key: string) =>
  k.ecs
    .query('structure', 'origin')
    .filter((e) => String(k.ecs.get(e, 'origin').key).startsWith(`${key}#s`))
    .map((e) => ({ id: e, origin: k.ecs.get(e, 'origin').key as string, shut: k.ecs.get(e, 'structure').shut as string | undefined, form: { model: k.ecs.get(e, 'form').model, seed: k.ecs.get(e, 'form').seed, yaw: k.ecs.get(e, 'form').yaw } }));

describe('chi nomina dichiara (T667, sul mondo del seme)', () => {
  it('un nome non dichiarato torna una volta col motivo; dichiarato, diventa una promessa legata alla terra libera, con la regione riservata', async () => {
    const { k, ai } = await world();
    ai.replies.push({ say: SAID, action: 'none', mood: 'cupo', names: [] }, { say: SAID, action: 'none', mood: 'cupo', names: DECLARED });
    const r = await npcReply(k.council, berta(k), 'dove è la chiave?');
    expect(r.say).toBe(SAID);
    expect(ai.count('npc.reply')).toBe(2);
    const [first, second] = ai.calls.filter((c) => c.task === 'npc.reply');
    // The field of what is named, and the notable places.
    expect(JSON.stringify(first.schema)).toContain('"names"');
    expect(first.prompt).toContain('NAMES OF THE WORLD');
    expect(second.prompt).toMatch(/SENT BACK.*Slutosta.*Rosa Vetrani/s);
    await k.promisesSettled();
    const [jail, rosa] = k.promises();
    expect(jail).toMatchObject({ id: 'p1', name: 'Carcere di Slutosta', kind: 'structure', role: 'defense', by: 'Berta', to: k.wanderer().id, state: 'open' });
    expect(rosa).toMatchObject({ kind: 'person', in: 'p1', state: 'open' });
    // North of the wanderer, where nobody has a plan, with a region of one place reserved for it.
    expect(jail.at![1]).toBeLessThan(0);
    expect(k.chunks.has(jail.at!.join(','))).toBe(false);
    const region = readAtlas(k.files).regions.find((x) => x.promise === 'p1')!;
    expect(region).toMatchObject({ name: 'Carcere di Slutosta', center: jail.at, radius: 0 });
    // A commit of the kernel, and the register never goes to a client.
    expect(k.repo.log().some((c) => c.message.includes('Slutosta'))).toBe(true);
    expect(Object.keys(playerFiles(k.files))).not.toContain(PROMISES_FILE);
    expect(Object.keys(publicFiles(k.files))).not.toContain(PROMISES_FILE);
    // The enrichment writes it first.
    expect(k.enriching.deficits()[0].key).toBe('promise:p1');
  }, 60_000);

  it('detto due volte senza dichiararlo, il nome esce dal testo e niente diventa promessa', async () => {
    const { k, ai } = await world();
    ai.replies.push({ say: `${SAID} Torna domani.`, action: 'none', mood: 'cupo' }, { say: `${SAID} Torna domani.`, action: 'none', mood: 'cupo' });
    const r = await npcReply(k.council, berta(k), 'dove è la chiave?');
    expect(r.say).toBe('Torna domani.');
    await k.promisesSettled();
    expect(k.promises()).toEqual([]);
  }, 60_000);

  it('coi modelli locali nel loro mondo niente campo e niente rinvio; oltre il tetto dell’ora nessuna promessa nuova', async () => {
    const local = await world(new MockAiModels());
    const calls: TextCall[] = [];
    const text = local.k.council.ai.text.bind(local.k.council.ai);
    local.k.council.ai.text = (c: TextCall) => (calls.push(c), text(c));
    await npcReply(local.k.council, berta(local.k), 'ciao');
    expect(JSON.stringify(calls[0]?.schema ?? {})).not.toContain('"names"');

    const { k } = await world();
    const many = ['Valle Ardesia', 'Monte Corvino', 'Lago Smeraldo', 'Bosco Nero', 'Prato Fiorito', 'Rupe Alta', 'Gola Profonda', 'Piana Grande'].slice(0, PROMISES_PER_HOUR + 2).map((name) => ({ name, kind: 'place' as const }));
    await k.declarePromises(many, { task: 'npc.reply', chi: k.wanderer().id, by: 'Berta' });
    expect(k.promises()).toHaveLength(PROMISES_PER_HOUR);
    expect(k.namingFrame('npc.reply', k.wanderer().id, {})!.over).toBe(true);
    // A name the world has is no promise.
    const before = k.promises().length;
    await k.declarePromises([{ name: readAtlas(k.files).regions[0].name, kind: 'place' }], { task: 'npc.reply', chi: k.wanderer().id });
    expect(k.promises()).toHaveLength(before);
  }, 60_000);
});

describe('lo scheletro, poi l’interno (T667)', () => {
  it('arrivando prima: il nome, l’edificio chiuso con la porta sbarrata, nessuno dentro, la rete intera; scritta, si apre e dentro c’è chi era stato detto, l’esterno com’era', async () => {
    const { k } = await world();
    await k.declarePromises(DECLARED.map((d) => ({ ...d })) as never, { task: 'npc.reply', chi: k.wanderer().id, by: 'Berta' });
    const p = k.promises()[0];
    const key = p.at!.join(',');
    // Before: the shell.
    await k.planAhead(p.at![0], p.at![1]);
    const ch = k.chunks.get(key)!;
    expect(ch.plan!.place.name).toBe('Carcere di Slutosta');
    expect(ch.plan!.promise).toEqual({ id: 'p1', shut: true });
    expect(ch.plan!.objects.some((o) => o.individual)).toBe(false);
    // Rule 10: the shut building divides nothing.
    expect(ch.network?.stranded ?? []).toEqual([]);
    const shell = buildings(k, key);
    const shut = shell.find((b) => b.shut === 'p1')!;
    expect(shut).toBeDefined();
    expect(k.modelActions(shut.id)).toEqual([]);
    expect(k.actionsFor(shut.id).find((a) => a.id === 'sbarrata')).toMatchObject({ label: 'La porta è sbarrata', enabled: false });
    const structures = JSON.stringify(ch.plan!.structures);
    // Written by the enrichment: the door opens at once.
    const d = k.enriching.deficits().find((x) => x.key === 'promise:p1')!;
    expect(k.enriching.askable(d)).toBe(true);
    expect(await k.enriching.make(d)).toBe(true);
    expect(k.promises().map((x) => x.state)).toEqual(['written', 'written']);
    expect(buildings(k, key).some((b) => b.shut)).toBe(false);
    // At the next load: the people said, inside; the outside as it was.
    (k as unknown as { clearChunks(): void }).clearChunks();
    await k.planAhead(p.at![0], p.at![1]);
    const again = k.chunks.get(key)!;
    expect(again.plan!.promise).toEqual({ id: 'p1' });
    expect(JSON.stringify(again.plan!.structures)).toBe(structures);
    expect(again.plan!.objects.filter((o) => o.individual).map((o) => [o.individual, o.where])).toContainEqual(['Rosa Vetrani', 'inside']);
    expect(buildings(k, key).map((b) => b.form)).toEqual(shell.map((b) => b.form));
    expect(readPeople(k.files).people.some((x) => x.name === 'Rosa Vetrani' && x.origin?.startsWith(`${key}#o`))).toBe(true);
    expect(k.promises().map((x) => x.state)).toEqual(['kept', 'kept']);
  }, 120_000);

  it('una promessa scritta prima che qualcuno arrivi si compone giusta al primo arrivo: aperta, col suo nome e la sua gente', async () => {
    const { k } = await world();
    await k.declarePromises(DECLARED.map((d) => ({ ...d })) as never, { task: 'npc.reply', chi: k.wanderer().id, by: 'Berta' });
    const p = k.promises()[0];
    expect(await k.enriching.make(k.enriching.deficits().find((x) => x.key === 'promise:p1')!)).toBe(true);
    await k.planAhead(p.at![0], p.at![1]);
    const plan = k.chunks.get(p.at!.join(','))!.plan!;
    expect(plan.place.name).toBe('Carcere di Slutosta');
    expect(plan.promise).toEqual({ id: 'p1' });
    expect(plan.objects.some((o) => o.individual === 'Rosa Vetrani' && o.where === 'inside')).toBe(true);
    expect(buildings(k, p.at!.join(',')).some((b) => b.shut)).toBe(false);
    expect(k.promises()[0].state).toBe('kept');
  }, 120_000);

  it('la missione da chi è stato promesso aspetta finché non c’è, poi si compie parlandogli', async () => {
    const { k } = await world();
    await k.declarePromises(DECLARED.map((d) => ({ ...d })) as never, { task: 'npc.reply', chi: k.wanderer().id, by: 'Berta' });
    const me = k.wanderer().id;
    const plots = { plots: [{ id: 'trama-1', title: 'La chiave', mystery: 'Una chiave.', involved: ['Berta'], beats: [{ day: 0, moment: 'day', who: 'Berta', where: 'square', what: 'cerca la chiave' }], start: 0, state: 'active', quest: { from: 'Berta', text: 'Parla con Rosa Vetrani.', goal: { type: 'talk', to: 'Rosa Vetrani' }, state: 'accepted', wanderer: me } }] };
    const people = JSON.parse(k.files['world/people.json'] ?? '{}');
    k.repo.write('world/people.json', JSON.stringify({ ...people, people: [...(people.people ?? []), { name: 'Berta', kind: 'npc.villager', species: 'person', family: [], memories: [], persona: 'una fornaia' }] }));
    k.repo.write('world/plots.json', JSON.stringify(plots));
    k.applyFiles({ ...k.repo.working });
    // Nobody is Rosa yet: the quest waits (reviewed, it stays).
    expect(k.npc.reviewPlots()).toEqual([]);
    expect(JSON.parse(k.files['world/plots.json']).plots[0].quest.state).toBe('accepted');
    const p = k.promises()[0];
    await k.enriching.make(k.enriching.deficits().find((x) => x.key === 'promise:p1')!);
    await k.planAhead(p.at![0], p.at![1]);
    // Inside the building: once its form is ready (`placeInside`).
    const origin = readPeople(k.files).people.find((x) => x.name === 'Rosa Vetrani')?.origin;
    const find = () => k.ecs.query('module', 'origin').find((e) => k.ecs.get(e, 'origin').key === origin);
    for (let i = 0; i < 300 && find() === undefined; i++) await new Promise((r) => setTimeout(r, 20));
    const rosa = find();
    expect(rosa).toBeDefined();
    await k.npc.talk(rosa!, 'Buongiorno', me);
    for (let i = 0; i < 50 && JSON.parse(k.files['world/plots.json']).plots[0].quest.state !== 'completed'; i++) await new Promise((r) => setTimeout(r, 10));
    expect(JSON.parse(k.files['world/plots.json']).plots[0].quest.state).toBe('completed');
  }, 120_000);
});

describe('il non visto (T667, la via B)', () => {
  it('detta vicino, una promessa va nell’edificio mai entrato di un luogo composto; uno entrato non la prende mai; chi è stato incontrato e ciò che è stato aperto restano', async () => {
    // The snow of the seed around the start composes ruins, with no building (T673): a region of fields on the meadow west of it has the
    // shed of its program, a building on a lot.
    const atlas = readAtlas(bundledFiles);
    const fields = { id: 'campi-del-guado', name: 'Campi del Guado', description: 'campi e un capanno', environment: 'fields', center: [-1, 0] as [number, number], radius: 1 };
    const { k } = await world(undefined, { 'world/atlas.json': writeAtlas({ ...atlas, regions: [...atlas.regions, fields] }) });
    for (let cy = -1; cy <= 1; cy++) for (let cx = -1; cx <= 1; cx++) await k.planAhead(cx, cy);
    const hosts = [...k.chunks.values()].filter((c) => c.plan && c.lots.length && unseenHost(c.plan, c.cx, c.cy));
    expect(hosts.length).toBeGreaterThan(0);
    const S = k.config.chunkSize;
    const walk = (c: (typeof hosts)[number]) => {
      const lot = c.lots[largestLot(c.lots)!];
      const t = lot.floor[Math.floor(lot.floor.length / 2)];
      return { x: c.cx * S + (t % S) + 0.5, y: c.cy * S + Math.floor(t / S) + 0.5, vx: 0, vy: 0 };
    };
    // Every building but one entered: the promise said near goes to that one.
    const [kept, ...entered] = hosts;
    for (const c of entered) {
      k.time += 1;
      (k as unknown as { noteSeen(w: unknown[]): void }).noteSeen([walk(c)]);
      expect(k.seenOf(c.cx, c.cy).entered).toContain(0);
    }
    // Who was met there and what was opened there are marked too.
    (k as unknown as { markSeen(c: unknown, part: string, v: string): void }).markSeen(kept, 'met', 'Ermete');
    (k as unknown as { markSeen(c: unknown, part: string, v: string): void }).markSeen(kept, 'opened', `${kept.key}#o0`);
    const objects = JSON.stringify(kept.plan!.objects);
    const structures = JSON.stringify(kept.plan!.structures);
    await k.declarePromises([{ name: 'Locanda della Sorella', kind: 'structure', role: 'inn', near: true }, { name: 'Gilda Brusati', kind: 'person', in: 'Locanda della Sorella' }], { task: 'npc.reply', chi: k.wanderer().id, by: 'Berta' });
    const p = k.promises()[0];
    expect(p).toMatchObject({ at: [kept.cx, kept.cy], unseen: true });
    expect(kept.plan!.promise).toEqual({ id: p.id, shut: true });
    expect(buildings(k, kept.key).find((b) => b.origin === `${kept.key}#s${largestLot(kept.lots)}`)?.shut).toBe(p.id);
    // Another said near, with every building entered or taken: free land, never one entered.
    await k.declarePromises([{ name: 'Bottega del Vetraio', kind: 'structure', role: 'shop', near: true }], { task: 'npc.reply', chi: k.wanderer().id, by: 'Berta' });
    const other = k.promises().find((x) => x.name === 'Bottega del Vetraio')!;
    expect(other.unseen).toBeUndefined();
    expect(entered.some((c) => c.cx === other.at![0] && c.cy === other.at![1])).toBe(false);
    // Written: it opens; its people come in at the next load; what was there, and what was seen, stays.
    expect(await k.enriching.make(k.enriching.deficits().find((x) => x.key === `promise:${p.id}`)!)).toBe(true);
    (k as unknown as { clearChunks(): void }).clearChunks();
    await k.planAhead(kept.cx, kept.cy);
    const plan = k.chunks.get(kept.key)!.plan!;
    expect(plan.promise).toEqual({ id: p.id });
    expect(JSON.stringify(plan.structures)).toBe(structures);
    expect(JSON.stringify(plan.objects.slice(0, JSON.parse(objects).length))).toBe(objects);
    expect(plan.objects.some((o) => o.individual === 'Gilda Brusati' && o.where === 'inside')).toBe(true);
    expect(readSeen(plan.seenParts)).toMatchObject({ met: ['Ermete'], opened: [`${kept.key}#o0`] });
  }, 120_000);
});

describe('le promesse della bibbia (T667)', () => {
  it('ciò che la bibbia nomina e il mondo non ha in nessuna forma: un edificio o un luogo legati alla terra libera, una persona promessa', async () => {
    const bible = JSON.parse(bundledFiles['world/bible.json']);
    const { k } = await world(new Online(), { 'world/bible.json': JSON.stringify({ ...bible, places: [...(bible.places ?? []), 'Carcere di Slutosta — la prigione sul colle', 'Colle San Rocco — il colle dei pastori'], characters: [...(bible.characters ?? []), 'Nino Ferraris — il barista della piazza'] }) });
    const made = await k.biblePromises();
    expect(made.map((p) => [p.name, p.kind, p.by])).toEqual(
      expect.arrayContaining([
        ['Carcere di Slutosta', 'structure', 'bible'],
        ['Colle San Rocco', 'place', 'bible'],
        ['Nino Ferraris', 'person', 'bible'],
      ]),
    );
    const colle = made.find((p) => p.name === 'Colle San Rocco')!;
    expect(readAtlas(k.files).regions.find((r) => r.promise === colle.id)).toMatchObject({ name: 'Colle San Rocco', radius: 1 });
    // Again: nothing twice.
    expect(await k.biblePromises()).toEqual([]);
  }, 60_000);
});
