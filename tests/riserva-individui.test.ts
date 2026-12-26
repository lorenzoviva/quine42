// The reserve of the individuals (T664, ADR-0348; docs/design/mondo-dalla-libreria.md § 8 and § 3.6, the L4 of its chain): nuclei of two to four
// individuals bound to each other, written ahead by the Narrator with their repertoire (`world/people.json → reserve`), which the kernel puts
// once in the places it composes. An individual is never in two places; names are never alike; what they said is kept with the memories; without
// the Council nothing is called (no individuation, «Parla» gives a line of the repertoire); a nucleus not of this world is never placed; a nucleus
// stays together; outside the regions a settlement is not born without people of the reserve.

import { describe, expect, it } from 'vitest';
import { MockAiModels } from '../src/kernel/ai/mock';
import type { TextCall } from '../src/kernel/ai/models';
import { readAtlas, regionAt } from '../src/kernel/atlas';
import { NAME_LANES } from '../src/kernel/agents/content';
import { bundledFiles } from '../src/kernel/bundle';
import { MemoryChunks } from '../src/kernel/chunks';
import { settles } from '../src/kernel/complex';
import { composePlace, type ComposeInput } from '../src/kernel/compose';
import { Kernel } from '../src/kernel/kernel';
import { memoryStore } from '../src/kernel/repo';
import { defaultRoutine, drawNucleus, foreignNucleus, occasionOf, pickLine, readPeople, readReserve, reserveErrors, settleNucleus, unsettleNucleus, type Individual, type Nucleus, type RepertoireLine, type ReserveContext } from '../src/kernel/npc/model';
import type { FileMap } from '../src/kernel/types';

const TITLE = 'Il Mondo di Prova';
const SEED_TITLE = 'Il Regno di Valmora';

const withConfig = (files: FileMap, patch: Record<string, unknown>): FileMap => ({ ...files, 'universe.json': JSON.stringify({ ...JSON.parse(files['universe.json']), ...patch }, null, 2) + '\n' });
/** The seed's world with the knob of the new places at zero: the kernel composes every place (T660); the local models are its Council. */
const seedNoPlaces = (): FileMap => withConfig(bundledFiles, { ai: { ...JSON.parse(bundledFiles['universe.json']).ai, coefficients: { chunks: 0 } } });
/** A world of the Council played offline: its bible is not the local models', so they are abroad (T433) and the Council is not there. */
const abroad = (files: FileMap): FileMap => ({ ...files, 'world/bible.json': JSON.stringify({ ...JSON.parse(files['world/bible.json']), title: TITLE }, null, 2) + '\n' });

const LINES: RepertoireLine[] = [
  { on: 'greet', text: 'Buona giornata a chi passa.' },
  { on: 'work', text: 'Il grano non si macina da solo.' },
  { on: 'rest', text: 'La sera qui il vento cala sempre.' },
  { on: 'bye', text: 'Torna quando vuoi.' },
  { on: 'busy', text: 'Adesso no, ho le mani in pasta.' },
];

/** An individual of a nucleus, of the seed's villagers. */
const member = (name: string, gender: 'male' | 'female', job: string, bonds: Array<[string, string, string]>, over: Partial<Individual> = {}): Individual => ({
  name,
  kind: 'npc.villager',
  gender,
  job,
  family: bonds.map(([n, bond, kind]) => ({ name: n, bond, kind })),
  routine: defaultRoutine(job),
  repertoire: LINES,
  ...over,
});

/** A nucleus of two siblings. */
const siblings = (a: string, b: string, over: Partial<Nucleus> = {}): Nucleus => ({
  world: TITLE,
  members: [member(a, 'female', 'fornaia', [[b, 'sorella', 'sibling']]), member(b, 'male', 'mugnaio', [[a, 'fratello', 'sibling']])],
  ...over,
});

const NAMES: Array<[string, string]> = [
  ['Rosaura', 'Ludovico'],
  ['Palmira', 'Severino'],
  ['Clarice', 'Amilcare'],
  ['Ondina', 'Domenico'],
  ['Edvige', 'Arnaldo'],
  ['Lisetta', 'Teodoro'],
  ['Sabina', 'Pietro'],
  ['Vittoria', 'Riccardo'],
  ['Zelia', 'Gervasio'],
  ['Marcella', 'Ubaldo'],
  ['Annunziata', 'Fortunato'],
  ['Beatrice', 'Cipriano'],
];

const withReserve = (files: FileMap, reserve: Nucleus[]): FileMap => ({ ...files, 'world/people.json': JSON.stringify({ people: [], expected: [], reserve }, null, 2) + '\n' });

/** The places of a square around the start, the nearest first. */
function around(r: number): Array<[number, number]> {
  const out: Array<[number, number]> = [];
  for (let cy = -r; cy <= r; cy++) for (let cx = -r; cx <= r; cx++) out.push([cx, cy]);
  return out.sort((a, b) => Math.max(Math.abs(a[0]), Math.abs(a[1])) - Math.max(Math.abs(b[0]), Math.abs(b[1])) || a[1] - b[1] || a[0] - b[0]);
}

/** A kernel over the files; `world`: the models say they are of that world (the Council of a world of the Council, played by the local models). */
async function boot(files: FileMap, chunks = new MemoryChunks(), world?: string) {
  const ai = new MockAiModels();
  if (world !== undefined) ai.world = world;
  const calls: TextCall[] = [];
  const text = ai.text.bind(ai);
  ai.text = (call: TextCall) => (calls.push(call), text(call));
  const k = await Kernel.boot({ files, store: memoryStore(), ai, chunks });
  calls.length = 0;
  return { k, calls, chunks, tasks: () => calls.map((c) => c.task) };
}

const ctx = (over: Partial<ReserveContext> = {}): ReserveContext => ({
  world: TITLE,
  kinds: new Map([['npc.villager', 'person'], ['npc.cat', 'animal']]),
  regions: new Set(['borgo']),
  fits: new Set(['dwelling', 'craft', 'village']),
  taken: [],
  meta: (t) => (/simulazione/i.test(t) ? 'simulazione' : undefined),
  ...over,
});

describe('la riserva degli individui, pura (T664)', () => {
  it('si legge senza fidarsi: membri senza nome o tipo fuori, legami solo dentro il nucleo, un nucleo senza mondo fuori', () => {
    const read = readReserve([
      { world: TITLE, members: [{ name: 'Rosaura', kind: 'npc.villager', family: [{ name: 'Ludovico', bond: 'sorella', kind: 'sibling' }, { name: 'Estraneo', bond: 'amica' }], repertoire: [{ on: 'greet', text: 'Salve.' }, { on: 'boh', text: 'x' }] }, { name: 'Ludovico', kind: 'npc.villager' }, { kind: 'npc.villager' }, 'nulla'] },
      { members: [{ name: 'Senza Mondo', kind: 'npc.villager' }] },
      null,
    ])!;
    expect(read).toHaveLength(1);
    expect(read[0].members.map((m) => m.name)).toEqual(['Rosaura', 'Ludovico']);
    expect(read[0].members[0].family.map((f) => f.name)).toEqual(['Ludovico']);
    expect(read[0].members[0].repertoire).toEqual([{ on: 'greet', text: 'Salve.' }]);
    expect(read[0].members[1].routine).toHaveLength(4);
  });

  it('nomi mai simili: a uno già scritto, fra loro, a uno di un altro nucleo della stessa risposta', () => {
    const r = reserveErrors([siblings('Rosaura', 'Ludovico'), siblings('Rosalba', 'Severino'), siblings('Clarice', 'Clarissa')], ctx({ taken: ['Severina'] }));
    expect(r.kept.map((n) => n.members[0].name)).toEqual(['Rosaura']);
    expect(r.errors.join('\n')).toMatch(/Rosalba somiglia a Rosaura|Severino somiglia a Severina/);
    expect(r.errors.join('\n')).toMatch(/Clarissa somiglia a Clarice|Clarice somiglia a Clarissa/);
  });

  it('un nome di persona somiglia a quello di un luogo solo se comincia con la stessa parola (T743)', () => {
    const with_ = (a: string) => reserveErrors([siblings(a, 'Severino')], ctx({ taken: ['Fornello dei Lumi', 'Palmira Neri'], places: new Set(['Fornello dei Lumi']) })).errors.join();
    expect(with_('Ornella')).toBe('');
    expect(with_('Fornello')).toMatch(/somiglia a Fornello dei Lumi/);
    // Between two people, as before: one is mistaken for the other.
    expect(with_('Palmiro')).toMatch(/somiglia a Palmira Neri/);
  });

  it('un nucleo sta insieme: ognuno legato a un altro, i legami nei due versi; un tipo che il mondo non ha, un repertoire povero, la quarta parete tornano col motivo', () => {
    const loose: Nucleus = { world: TITLE, members: [member('Rosaura', 'female', 'fornaia', []), member('Ludovico', 'male', 'mugnaio', [])] };
    const half: Nucleus = { world: TITLE, members: [member('Palmira', 'female', 'fornaia', [['Severino', 'madre', 'parent']]), member('Severino', 'male', 'garzone', [])] };
    const stranger: Nucleus = { world: TITLE, members: [member('Clarice', 'female', 'x', [['Amilcare', 'sorella', 'sibling']], { kind: 'npc.drago' }), member('Amilcare', 'male', 'y', [['Clarice', 'fratello', 'sibling']])] };
    const mute: Nucleus = { world: TITLE, members: [member('Ondina', 'female', 'x', [['Domenico', 'sorella', 'sibling']], { repertoire: LINES.slice(0, 2) }), member('Domenico', 'male', 'y', [['Ondina', 'fratello', 'sibling']])] };
    const wall: Nucleus = { world: TITLE, members: [member('Edvige', 'female', 'x', [['Arnaldo', 'sorella', 'sibling']], { story: 'Sa che il mondo è una simulazione.' }), member('Arnaldo', 'male', 'y', [['Edvige', 'fratello', 'sibling']])] };
    const r = reserveErrors([loose, half, stranger, mute, wall, { ...siblings('Lisetta', 'Teodoro'), region: 'altrove' }], ctx());
    expect(r.kept.map((n) => n.members[0].name)).toEqual(['Palmira']);
    // The other side of the bond, written by the kernel.
    expect(r.kept[0].members.find((m) => m.name === 'Severino')!.family).toEqual([{ name: 'Palmira', bond: 'figlio', kind: 'child' }]);
    const why = r.errors.join('\n');
    expect(why).toMatch(/(Rosaura|Ludovico) non è legato/);
    expect(why).toMatch(/npc\.drago.*non è un tipo di abitante/);
    expect(why).toMatch(/Ondina ha 2 righe/);
    expect(why).toMatch(/non si dice «simulazione»/);
    expect(why).toMatch(/regione «altrove»/);
  });

  it('il nucleo di un luogo: della sua terra, prima quelli che gli stanno, poi i generici, mai uno pensato per altro; lo stesso in qualunque ordine', () => {
    const reserve: Nucleus[] = [siblings('Rosaura', 'Ludovico', { region: 'borgo', fits: 'craft' }), siblings('Palmira', 'Severino', { region: 'borgo' }), siblings('Clarice', 'Amilcare', { region: 'borgo', fits: 'inn' }), siblings('Ondina', 'Domenico')];
    const kinds = new Set(['npc.villager']);
    const q = { seed: 3, cx: 1, cy: 2, world: TITLE, kinds, taken: [] as string[] };
    expect(reserve[drawNucleus(reserve, { ...q, region: 'borgo', fits: ['village', 'craft'] })!].members[0].name).toBe('Rosaura');
    expect(reserve[drawNucleus(reserve, { ...q, region: 'borgo', fits: ['village', 'dwelling'] })!].members[0].name).toBe('Palmira');
    expect(reserve[drawNucleus(reserve, { ...q, fits: ['woods'] })!].members[0].name).toBe('Ondina');
    // A name in use: that nucleus is not drawn.
    expect(drawNucleus(reserve, { ...q, fits: ['woods'], taken: ['Domenica'] })).toBeUndefined();
    const picks = (r: Nucleus[]) => Array.from({ length: 30 }, (_, cx) => r[drawNucleus(r, { ...q, cx, region: 'borgo', fits: ['village'] })!].members[0].name);
    const two = [siblings('Palmira', 'Severino', { region: 'borgo' }), siblings('Zelia', 'Gervasio', { region: 'borgo' })];
    expect(picks(two)).toEqual(picks([...two].reverse()));
    expect(new Set(picks(two)).size).toBe(2);
  });

  it('un estraneo mai posato: scritto per un altro mondo, o di un tipo che il mondo non ha', () => {
    const kinds = new Set(['npc.villager']);
    const other = siblings('Rosaura', 'Ludovico', { world: 'Il Mondo di Prima' });
    const villager = siblings('Palmira', 'Severino');
    villager.members[1] = { ...villager.members[1], kind: 'npc.ingegnere' };
    expect(foreignNucleus(other, TITLE, kinds)).toMatch(/altro mondo/);
    expect(foreignNucleus(villager, TITLE, kinds)).toMatch(/npc\.ingegnere/);
    expect(foreignNucleus(siblings('Clarice', 'Amilcare'), TITLE, kinds)).toBeUndefined();
    for (let cx = 0; cx < 20; cx++) expect(drawNucleus([other, villager], { seed: 1, cx, cy: 0, world: TITLE, kinds, taken: [], fits: [] })).toBeUndefined();
  });

  it('posato una volta: esce dalla riserva per il registro con le origini; reso, torna com’era', () => {
    const reserve = [siblings('Rosaura', 'Ludovico'), siblings('Palmira', 'Severino')];
    const people = { people: [], expected: [], reserve };
    const settled = settleNucleus(people, 0, ['1,2#o4', '1,2#o5'], 'Borgo Quieto');
    expect(settled.reserve!.map((n) => n.members[0].name)).toEqual(['Palmira']);
    expect(Object.fromEntries(settled.people.map((p) => [p.name, [p.origin, p.place]]))).toEqual({ Rosaura: ['1,2#o4', 'Borgo Quieto'], Ludovico: ['1,2#o5', 'Borgo Quieto'] });
    const back = unsettleNucleus(settled, reserve[0], ['1,2#o4', '1,2#o5']);
    expect(back.people).toEqual([]);
    expect(back.reserve!.map((n) => n.members[0].name).sort()).toEqual(['Palmira', 'Rosaura']);
  });

  it('una riga intera del repertorio per il momento, o una già detta a quel viandante; nessuna se non ha niente', () => {
    const q = { name: 'Rosaura', repertoire: LINES, wanderer: 'me', seed: 5, turn: 0 };
    expect(pickLine({ ...q, occasion: 'work' })).toBe('Il grano non si macina da solo.');
    expect(pickLine({ ...q, occasion: 'rest' })).toBe('La sera qui il vento cala sempre.');
    const said = [{ wanderer: 'me', text: 'Ti ricordi del mulino?', day: 1 }, { wanderer: 'altro', text: 'Non a te.', day: 1 }];
    const seen = new Set(Array.from({ length: 40 }, (_, turn) => pickLine({ ...q, said, occasion: 'greet', turn })));
    expect(seen).toEqual(new Set(['Buona giornata a chi passa.', 'Ti ricordi del mulino?']));
    expect(pickLine({ name: 'X', wanderer: 'me', seed: 1, turn: 0, occasion: 'greet' })).toBeUndefined();
    expect(pickLine({ name: 'X', said, wanderer: 'me', seed: 1, turn: 0, occasion: 'busy' })).toBe('Ti ricordi del mulino?');
    expect(occasionOf({ activity: 'work', still: true }, 0)).toBe('work');
    expect(occasionOf({ activity: 'sleep', still: true }, 0)).toBe('rest');
    expect(occasionOf({ activity: 'stroll', still: false }, 2)).toBe('bye');
  });

  it('fuori dalle regioni un abitato non entra nel sorteggio senza gente nella riserva; all’inizio sì, e se il mondo non ha altro', () => {
    const input = (over: Partial<ComposeInput> = {}): ComposeInput => ({
      seed: 9,
      cx: 4,
      cy: 1,
      environments: [
        { id: 'woods', name: 'Bosco', description: 'Alberi.' },
        { id: 'town', name: 'Paese', description: 'Case basse.', settles: true },
      ],
      things: [],
      indoor: new Set(),
      fragments: [],
      laid: () => ({ codes: new Set(['g']), structures: [] }),
      ...over,
    });
    const layouts = (over: Partial<ComposeInput>) => new Set(Array.from({ length: 80 }, (_, cx) => composePlace(input({ cx, ...over }))!.layout));
    expect(layouts({})).toEqual(new Set(['woods', 'town']));
    expect(layouts({ peopled: true })).toEqual(new Set(['woods', 'town']));
    expect(layouts({ peopled: false })).toEqual(new Set(['woods']));
    expect(composePlace(input({ peopled: false, cx: 0, cy: 0, start: true }))!.layout).toBe('town');
    expect(layouts({ peopled: false, environments: [{ id: 'town', name: 'Paese', description: 'Case.', settles: true }] })).toEqual(new Set(['town']));
    // In a region the region's environment, people or not.
    expect(layouts({ peopled: false, region: { name: 'Il Paese', description: '' }, environments: [{ id: 'town', name: 'Paese', description: 'Case.', settles: true }] })).toEqual(new Set(['town']));
  });
});

describe('la riserva degli individui nel mondo (T664)', () => {
  /** The world of the Council offline, with a nucleus for the commons for each pair of names and one for each settled region. */
  function reserveWorld(n: number): FileMap {
    return withReserve(abroad(seedNoPlaces()), NAMES.slice(0, n).map(([a, b]) => siblings(a, b)));
  }

  /** What the places composed around the start took of the reserve: for each name, the places of its characters. */
  async function settleAround(files: FileMap, r: number, chunks = new MemoryChunks(), world?: string) {
    const booted = await boot(files, chunks, world);
    const where = new Map<string, string[]>();
    const plans = new Map<string, import('../src/kernel/agents/cartography').ChunkPlan>();
    for (const [cx, cy] of around(r)) {
      await booted.k.planAhead(cx, cy);
      const plan = booted.k.chunks.get(`${cx},${cy}`)?.plan;
      if (!plan) continue;
      plans.set(`${cx},${cy}`, plan);
      for (const o of plan.objects) if (o.individual) where.set(o.individual, [...(where.get(o.individual) ?? []), `${cx},${cy}`]);
    }
    return { ...booted, where, plans };
  }

  it('un individuo mai in due posti, un nucleo sta insieme, nessuna chiamata senza il Concilio', async () => {
    const { k, where, plans, tasks } = await settleAround(reserveWorld(NAMES.length), 4);
    expect(where.size).toBeGreaterThan(1);
    for (const [name, at] of where) expect(at, name).toHaveLength(1);
    const people = readPeople(k.files);
    for (const [a, b] of NAMES) {
      // Together, or still both in the reserve.
      const placed = [where.get(a)?.[0], where.get(b)?.[0]];
      expect(placed[0], `${a} e ${b}`).toBe(placed[1]);
      const inReserve = (people.reserve ?? []).some((x) => x.members.some((m) => m.name === a));
      expect(inReserve, a).toBe(!placed[0]);
    }
    // In the registry with the origin of their character in the plan.
    for (const [name, [key]] of where) {
      const p = people.people.find((x) => x.name === name)!;
      const plan = plans.get(key)!;
      const i = plan.objects.findIndex((o) => o.individual === name);
      expect(p.origin).toBe(`${key}#o${i}`);
      expect(p.place).toBe(plan.place.name);
      expect(p.repertoire).toEqual(LINES);
      // Only in an inhabited place: its environment a settlement, or a structure people live or work in.
      expect(settles(k.content.layouts[plan.layout]) || (plan.structures ?? []).length > 0, `${key} ${plan.layout}`).toBe(true);
    }
    // Their characters walk there as themselves, with no call; «Parla» gives a line of their repertoire, without the conversation.
    await k.planAhead(0, 0);
    const [name, [key]] = [...where][0];
    const plan = plans.get(key)!;
    const index = plan.objects.findIndex((o) => o.individual === name);
    const id = k.ecs.query('origin').find((e) => k.ecs.get(e, 'origin').key === `${key}#o${index}`);
    expect(id, `${name} a ${key}`).toBeDefined();
    const identity = await k.ensureIdentity(id!);
    expect(identity?.name).toBe(name);
    const shown: Array<{ speaker: string; text: string }> = [];
    let chat = 0;
    k.bus.on('ui:dialog', (e: { speaker: string; text: string }) => shown.push(e));
    k.bus.on('ui:chat', () => chat++);
    await k.perform(id!, 'parla');
    expect(chat).toBe(0);
    expect(shown).toHaveLength(1);
    expect(LINES.map((l) => l.text)).toContain(shown[0].text);
    const reply = await k.talk(id!, 'Raccontami del mulino.');
    expect(LINES.map((l) => l.text)).toContain(reply.say);
    // A character of the plan that is nobody (the archetype) stays so: no individuation without the Council.
    const pc = k.wandererCarpet();
    const villager = k.spawnModuleEntity(k.modules.get('npc.villager')!, pc.x + 1, pc.y, undefined, 'prova#o0');
    expect((await k.ensureIdentity(villager))?.name).toBe('Abitante');
    expect(readPeople(k.files).people.some((p) => p.origin === 'prova#o0')).toBe(false);
    expect(tasks().filter((t) => /^npc\.|^chunk\.plan$|^content\.define$/.test(t ?? ''))).toEqual([]);
  }, 300_000);

  it('un estraneo mai posato: un nucleo di un altro mondo o di un tipo che il mondo non ha resta nella riserva', async () => {
    const other = siblings('Rosaura', 'Ludovico', { world: 'Il Mondo di Prima' });
    const engineer = siblings('Palmira', 'Severino');
    engineer.members = engineer.members.map((m) => ({ ...m, kind: 'npc.ingegnere' }));
    const { k, where } = await settleAround(withReserve(abroad(seedNoPlaces()), [other, engineer]), 3);
    expect(where.size).toBe(0);
    expect(readPeople(k.files).reserve).toHaveLength(2);
    expect(readPeople(k.files).people).toEqual([]);
  }, 300_000);

  it('fuori dalle regioni un abitato non nasce senza gente nella riserva; con la gente sì', async () => {
    const settledOutside = async (files: FileMap) => {
      const { k, plans } = await settleAround(files, 5);
      const atlas = readAtlas(k.files);
      let n = 0;
      for (const [key, plan] of plans) {
        const [cx, cy] = key.split(',').map(Number);
        if ((cx === 0 && cy === 0) || plan.block) continue;
        const region = regionAt(atlas, cx, cy);
        if (region && region.environment === plan.layout) continue;
        if (settles(k.content.layouts[plan.layout])) n++;
      }
      return n;
    };
    expect(await settledOutside(abroad(seedNoPlaces()))).toBe(0);
    expect(await settledOutside(reserveWorld(NAMES.length))).toBeGreaterThan(0);
  }, 300_000);

  it('un complesso e le case comuni hanno gente: chi è scritto per una casa o una bottega trova posto in città (T743)', async () => {
    const { layouts } = JSON.parse(bundledFiles['modules/world.layouts/manifest.json']) as { layouts: Record<string, Parameters<typeof settles>[0]> };
    const village = Object.keys(layouts).find((id) => settles(layouts[id]))!, wild = Object.keys(layouts).find((id) => !settles(layouts[id]))!;
    const ask = async (fits: string, structures: Array<Record<string, unknown>>, lots = 1, layout = village) => {
      const reserve = [{ ...siblings('Rosaura', 'Ludovico', { fits }), world: TITLE }];
      const { k } = await boot(withConfig(abroad({ ...bundledFiles, 'world/people.json': JSON.stringify({ people: [], reserve }) }), { complexes: true }));
      (k as unknown as { layoutOf(): unknown }).layoutOf = () => ({ result: { lots: Array(lots).fill({}) } });
      (k as unknown as { reusable(): unknown }).reusable = () => [{ concept: 'una fattoria', role: 'farm' }];
      const plan = { place: { name: 'Largo di Prova' }, layout, objects: [], ground: [], fresh: [], runes: [], structures };
      const composed = (k as unknown as { peopleComposed(ch: { cx: number; cy: number; key: string }, p: typeof plan, keep: boolean): { objects: Array<{ individual?: string }> } }).peopleComposed({ cx: 60, cy: 60, key: '60,60' }, plan, false);
      return composed.objects.map((o) => o.individual).filter(Boolean);
    };
    const complex = [{ concept: 'un isolato di case', seed: 1, complex: 'lot' }];
    expect(await ask('dwelling', complex)).toEqual(['Rosaura', 'Ludovico']);
    expect(await ask('craft', complex)).toEqual(['Rosaura', 'Ludovico']);
    // Its other lots are the world's common houses: a home, never a workshop; what fits nothing here stays in the reserve.
    expect(await ask('dwelling', [])).toEqual(['Rosaura', 'Ludovico']);
    expect(await ask('craft', [])).toEqual([]);
    expect(await ask('worship', complex)).toEqual([]);
    // A square without a house: nobody is born there to sleep on the pavement.
    expect(await ask('dwelling', [], 0)).toEqual([]);
    // Out of a settlement one lives in the building the place wishes: nobody where the ground gave it no lot.
    expect(await ask('farm', [{ concept: 'una fattoria', seed: 1 }], 1, wild)).toEqual(['Rosaura', 'Ludovico']);
    expect(await ask('farm', [{ concept: 'una fattoria', seed: 1 }], 0, wild)).toEqual([]);
  }, 120_000);

  it('i ricordi restano: le battute dette e i ricordi stanno nel registro, e aprono la conversazione dopo', async () => {
    // A world of the Council whose models are there (they answer `npc.reply`), then the same world offline.
    const files = withReserve(abroad(seedNoPlaces()), NAMES.map(([a, b]) => siblings(a, b)));
    const chunks = new MemoryChunks();
    const first = await settleAround(files, 3, chunks, TITLE);
    const [name, [key]] = [...first.where].find(([, at]) => at[0] !== '0,0') ?? [...first.where][0];
    const plan = first.plans.get(key)!;
    const origin = `${key}#o${plan.objects.findIndex((o) => o.individual === name)}`;
    const [cx, cy] = key.split(',').map(Number);
    await first.k.planAhead(cx, cy);
    const id = first.k.ecs.query('origin').find((e) => first.k.ecs.get(e, 'origin').key === origin)!;
    expect(id).toBeDefined();
    const reply = await first.k.talk(id, 'Prometto che tornerò.');
    expect(first.tasks()).toContain('npc.reply');
    expect(first.tasks()).not.toContain('npc.individuate');
    const saved = readPeople(first.k.files).people.find((p) => p.name === name)!;
    expect(saved.said?.map((s) => s.text)).toEqual([reply.say]);
    expect(saved.memories?.length).toBeGreaterThan(0);
    // Another session over the same universe: the same individual, the same memories and words; the next talk opens with them.
    const second = await boot({ ...first.k.files }, chunks, TITLE);
    await second.k.planAhead(cx, cy);
    const again = second.k.ecs.query('origin').find((e) => second.k.ecs.get(e, 'origin').key === origin)!;
    expect((await second.k.ensureIdentity(again))?.name).toBe(name);
    expect(second.k.individualOf(name)?.memories).toEqual(saved.memories);
    second.calls.length = 0;
    await second.k.talk(again, 'Eccomi.');
    const call = second.calls.find((c) => c.task === 'npc.reply')!;
    expect(JSON.stringify(call.data)).toContain(JSON.stringify(reply.say).slice(1, -1));
    // Without the Council (the local models over a world not theirs), «Parla» may say again what was said to this wanderer.
    const third = await boot({ ...second.k.files }, chunks);
    await third.k.planAhead(cx, cy);
    const there = third.k.ecs.query('origin').find((e) => third.k.ecs.get(e, 'origin').key === origin)!;
    const lines = new Set<string>();
    for (let i = 0; i < 24; i++) lines.add((await third.k.talk(there, '')).say);
    const said = readPeople(third.k.files).people.find((p) => p.name === name)!.said!.map((x) => x.text);
    expect([...lines].every((l) => LINES.some((x) => x.text === l) || said.includes(l))).toBe(true);
    expect([...lines].some((l) => said.includes(l))).toBe(true);
    expect([...lines].some((l) => LINES.some((x) => x.text === l))).toBe(true);
    expect(third.tasks().filter((t) => t?.startsWith('npc.'))).toEqual([]);
  }, 300_000);

  it('la Genesi scrive la riserva coi modelli del mondo: nuclei legati, nomi mai simili, il repertorio; ciò che non regge torna col motivo', async () => {
    const ai = new MockAiModels();
    const prompts: string[] = [];
    const text = ai.text.bind(ai);
    let n = 0;
    ai.text = (call: TextCall) => {
      if (call.task !== 'genesis.people') return text(call);
      prompts.push(call.prompt);
      // The first answer has an individual whose name begins as a region's.
      if (n++ === 0) {
        const region = `${readAtlas(k.repo.working).regions[0].name.split(' ')[0]} Neri`;
        return Promise.resolve(JSON.stringify({ nuclei: [{ members: [{ ...siblings(region, 'Ludovico').members[0], lines: LINES }, { ...siblings(region, 'Ludovico').members[1], lines: LINES }] }] }));
      }
      return text(call);
    };
    const k = await Kernel.boot({ files: bundledFiles, store: memoryStore(), ai });
    const written = await k.drawGenesisPeople();
    expect(written).toBeGreaterThan(3);
    expect(prompts.some((p) => /SOME NUCLEI WERE INVALID.*somiglia a/s.test(p))).toBe(true);
    // T743: four lands at once, each on first letters of its own; the lands after them hear every name those chose, before the places' names.
    const first = prompts.filter((p) => !p.includes('SOME NUCLEI WERE INVALID'));
    expect(first.slice(0, 4).map((p) => /begin with one of these letters: ([^.]+)\./.exec(p)?.[1].replace(/, /g, ''))).toEqual([...NAME_LANES]);
    const told = /Names already written[^:]*: (.+)/.exec(first[4])![1].split(', ');
    const place = readAtlas(k.repo.working).regions[1].name;
    expect(told.indexOf('Ludovico')).toBeGreaterThanOrEqual(0);
    expect(told.indexOf('Ludovico')).toBeLessThan(told.indexOf(place));
    const reserve = readPeople(k.files).reserve!;
    const names = reserve.flatMap((x) => x.members.map((m) => m.name));
    expect(new Set(names).size).toBe(names.length);
    for (const x of reserve) {
      expect(x.world).toBe(SEED_TITLE);
      expect(x.members.length).toBeGreaterThanOrEqual(2);
      for (const m of x.members) {
        expect(m.family.some((f) => x.members.some((o) => o.name === f.name))).toBe(true);
        expect(m.repertoire!.length).toBeGreaterThanOrEqual(4);
      }
    }
    const regions = new Set(readAtlas(k.files).regions.map((r) => r.id));
    for (const x of reserve) if (x.region) expect(regions.has(x.region)).toBe(true);
    expect(reserve.some((x) => x.region === undefined)).toBe(true);
  }, 120_000);

  it('senza il Concilio la Genesi non scrive nessuno', async () => {
    const { k, tasks } = await boot(abroad(bundledFiles));
    expect(await k.drawGenesisPeople()).toBe(0);
    expect(tasks()).not.toContain('genesis.people');
    expect(readPeople(k.files).reserve).toBeUndefined();
  }, 60_000);
});
