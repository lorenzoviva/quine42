// The reserve of the names (T662, ADR-0346; docs/design/mondo-dalla-libreria.md § 5, the L3 of its chain): whole proper names the Council
// writes ahead (`world/names.json`), which the kernel gives to the places it composes and never makes up. A name is never given twice; when
// the reserve runs out a place is called as its region or its environment, and takes its own name the first time the reserve has one for it;
// a name given stays at every load; a shop has its name on a sign one reads without a call; a name like one already written is refused.

import { describe, expect, it } from 'vitest';
import { MockAiModels } from '../src/kernel/ai/mock';
import type { TextCall } from '../src/kernel/ai/models';
import { readAtlas } from '../src/kernel/atlas';
import { bundledFiles } from '../src/kernel/bundle';
import { MemoryChunks } from '../src/kernel/chunks';
import { Kernel } from '../src/kernel/kernel';
import { memoryStore } from '../src/kernel/repo';
import { alikeNames, drawName, namePlace, NAMES_FILE, namesErrors, namesFileErrors, readNames, writeNames, type NameEntry } from '../src/kernel/names';
import { Validator } from '../src/kernel/validator';
import { ROLE_INTERIORS_FILE, writeRoleInteriors } from '../src/kernel/roleinteriors';
import type { ChunkPlan } from '../src/kernel/agents/cartography';
import type { FileMap } from '../src/kernel/types';

const withConfig = (files: FileMap, patch: Record<string, unknown>): FileMap => ({ ...files, 'universe.json': JSON.stringify({ ...JSON.parse(files['universe.json']), ...patch }, null, 2) + '\n' });
/** The seed's world with the knob of the new places at zero: the kernel composes every place (T660). */
const seedNoPlaces = (): FileMap => withConfig(bundledFiles, { ai: { ...JSON.parse(bundledFiles['universe.json']).ai, coefficients: { chunks: 0 } } });

/** The places of a square around the start, the nearest first. */
function around(r: number): Array<[number, number]> {
  const out: Array<[number, number]> = [];
  for (let cy = -r; cy <= r; cy++) for (let cx = -r; cx <= r; cx++) out.push([cx, cy]);
  return out.sort((a, b) => Math.max(Math.abs(a[0]), Math.abs(a[1])) - Math.max(Math.abs(b[0]), Math.abs(b[1])) || a[1] - b[1] || a[0] - b[0]);
}

/** A reserve for the seed's world: `per` place names for each region and for each free environment of the commons, and a water each. */
function reserveFor(files: FileMap, per: number): NameEntry[] {
  const regions = readAtlas(files).regions.filter((r) => !r.master && r.island === undefined);
  const layouts = Object.keys(JSON.parse(files['universe.json']).layouts ?? {});
  const envs = new Set<string>();
  for (const p of Object.keys(files)) {
    const m = /^modules\/([^/]+)\/manifest\.json$/.exec(p);
    if (!m) continue;
    try {
      for (const id of Object.keys(JSON.parse(files[p]).layouts ?? {})) envs.add(id);
    } catch {
      /* not a module */
    }
  }
  for (const l of layouts) envs.add(l);
  const heads = ['Poggio', 'Casale', 'Pieve', 'Fondo', 'Corte', 'Prato', 'Sasso', 'Borgo', 'Colle', 'Valle'];
  const tails = ['Ardengo', 'Bellosguardo', 'dei Gelsi', 'Marino', 'del Fico', 'Ombroso', 'Fiorito', 'delle Querce', 'Tondo', 'di Mezzo', 'Lungo', 'Quieto', 'Rovere', 'Sereno'];
  let n = 0;
  const next = () => {
    const i = n++;
    return `${heads[i % heads.length]} ${tails[Math.floor(i / heads.length) % tails.length]}${i >= heads.length * tails.length ? ` ${i}` : ''}`;
  };
  const out: NameEntry[] = [];
  for (const r of regions) {
    for (let i = 0; i < per; i++) out.push({ name: next(), kind: 'place', region: r.id, description: `Una riga del luogo ${n}.` });
    out.push({ name: `Rio ${tails[out.length % tails.length]} di ${r.id}`, kind: 'water', region: r.id });
  }
  for (const e of envs) for (let i = 0; i < per; i++) out.push({ name: next(), kind: 'place', fits: e });
  return out;
}

const withNames = (files: FileMap, names: NameEntry[]): FileMap => ({ ...files, [NAMES_FILE]: writeNames(names) });

async function boot(files: FileMap, chunks = new MemoryChunks()) {
  const ai = new MockAiModels();
  const calls: string[] = [];
  const text = ai.text.bind(ai);
  ai.text = (call: TextCall) => (calls.push(call.task ?? ''), text(call));
  const k = await Kernel.boot({ files, store: memoryStore(), ai, chunks });
  calls.length = 0;
  return { k, calls, chunks };
}

/** What a place may be called when it has no proper name: its region's name, or one of the environments'. */
function commonNames(k: Kernel): Set<string> {
  return new Set([...readAtlas(k.files).regions.map((r) => r.name), ...Object.values(k.content.layouts).map((l) => l.name)]);
}

describe('la riserva dei nomi, pura (T662)', () => {
  const entries: NameEntry[] = [
    { name: 'Poggio Ardengo', kind: 'place', region: 'r1' },
    { name: 'Casale del Fico', kind: 'place', region: 'r1', fits: 'woods' },
    { name: 'Molo Vecchio', kind: 'place', region: 'r1', fits: 'harbour' },
    { name: 'Osteria della Luna', kind: 'shop', region: 'r1', fits: 'inn' },
    { name: 'Lago Quieto', kind: 'water', region: 'r1' },
    { name: 'Prato Tondo', kind: 'place' },
  ];
  const plan = (): ChunkPlan => ({ place: { name: 'Bosco', description: 'Alberi.' }, layout: 'woods', objects: [], ground: [], fresh: [], runes: [], unnamed: true });

  it('si legge senza fidarsi: ciò che non è un nome di un genere noto resta fuori, come un nome che somiglia a uno prima', () => {
    const files = { [NAMES_FILE]: JSON.stringify({ names: [{ name: 'Poggio Ardengo', kind: 'place' }, { name: 'Poggio Ardenga', kind: 'place' }, { name: '', kind: 'place' }, { name: 'X<b>', kind: 'place' }, { name: 'Riva', kind: 'planet' }, 7, { name: 'Fonte Chiara', kind: 'water', at: 'water:r1', region: '../x' }] }) };
    expect(readNames(files)).toEqual([{ name: 'Poggio Ardengo', kind: 'place' }, { name: 'Fonte Chiara', kind: 'water', at: 'water:r1' }]);
    expect(readNames({ [NAMES_FILE]: '{non è json' })).toEqual([]);
    expect(readNames({})).toEqual([]);
    // The validator says why a file is written badly (rule 2).
    expect(namesFileErrors(writeNames([{ name: 'Poggio Ardengo', kind: 'place' }]))).toEqual([]);
    expect(namesFileErrors('{"names":[{"name":"Riva","kind":"planet"}]}').join()).toMatch(/names\[0\]/);
    expect(namesFileErrors('[]').join()).toMatch(/«names»/);
    expect(new Validator({ check: () => undefined } as never).validateFile(NAMES_FILE, '{"names": 3}').length).toBe(1);
  });

  it('un nome che somiglia a uno scritto è rifiutato, col motivo; così uno fuori dal mondo, o di una regione che non c’è', () => {
    const { kept, errors } = namesErrors(
      [
        { name: 'Borgo Ardenga', kind: 'place', region: 'r1' },
        { name: 'Borgo Pietra', kind: 'place', region: 'r1' },
        { name: 'Borgo Pietra', kind: 'place' },
        { name: 'La Simulazione', kind: 'place' },
        { name: 'Fonte Chiara', kind: 'water', region: 'r9' },
        { name: 'Fucina del Gallo', kind: 'shop', fits: 'craft' },
        { name: 'Fucina Vuota', kind: 'shop', fits: 'mulino' },
      ],
      { regions: new Set(['r1']), fits: new Set(['woods', 'craft']), taken: ['Borgo Ardengo'], meta: (t) => (/simulazione/i.test(t) ? 'rompe la quarta parete' : undefined) },
    );
    expect(kept.map((k) => k.name)).toEqual(['Borgo Pietra', 'Fucina del Gallo']);
    expect(errors.join('\n')).toMatch(/«Borgo Ardenga»: somiglia a «Borgo Ardengo»/);
    expect(errors.join('\n')).toMatch(/«Borgo Pietra»: somiglia a «Borgo Pietra»/);
    expect(errors.join('\n')).toMatch(/quarta parete/);
    expect(errors.join('\n')).toMatch(/regione «r9»/);
    expect(errors.join('\n')).toMatch(/fits «mulino»/);
    expect(alikeNames('Borgo Ardengo', 'Borgo Pietra')).toBe(false);
    expect(alikeNames('Città Alta', 'citta alta')).toBe(true);
  });

  it('si estrae fra i nomi liberi di quel genere e di quella regione: quelli che stanno a ciò che si chiede, poi quelli generici; mai uno d’altro', () => {
    const a = drawName(entries, { kind: 'place', region: 'r1', fits: ['woods'] }, 5);
    expect(a?.name).toBe('Casale del Fico');
    expect(drawName([...entries].reverse(), { kind: 'place', region: 'r1', fits: ['woods'] }, 5)).toEqual(a);
    expect(drawName(entries, { kind: 'place', region: 'r1', fits: ['fields'] }, 3)?.name).toBe('Poggio Ardengo');
    expect(drawName(entries, { kind: 'place', fits: ['fields'] }, 3)?.name).toBe('Prato Tondo');
    expect(drawName(entries.map((e) => ({ ...e, at: '1,1' })), { kind: 'place', region: 'r1', fits: [] }, 1)).toBeUndefined();
  });

  it('il nome del luogo, l’insegna e l’acqua dalla riserva; finita la riserva nessun nome proprio', () => {
    const named = namePlace({ plan: plan(), entries, seed: 1, cx: 2, cy: 3, region: 'r1', fits: ['inn'], shop: { role: 'inn', sign: 'object.sign' }, water: { key: 'water:r1' } });
    expect(named.plan.place.name).toBe('Poggio Ardengo');
    expect(named.plan.unnamed).toBeUndefined();
    expect(named.plan.objects).toEqual([{ module: 'object.sign', where: 'outside', sign: 'Osteria della Luna' }]);
    expect(named.plan.place.water).toBe('Lago Quieto');
    expect(named.taken).toEqual([{ name: 'Poggio Ardengo', at: '2,3' }, { name: 'Osteria della Luna', at: '2,3' }, { name: 'Lago Quieto', at: 'water:r1' }]);
    // The water already given is the same for every place of its region.
    expect(namePlace({ plan: plan(), entries, seed: 1, cx: 4, cy: 3, region: 'r1', fits: [], water: { key: 'water:r1', given: 'Lago Quieto' } }).taken.map((t) => t.name)).not.toContain('Lago Quieto');
    const spent = namePlace({ plan: plan(), entries: entries.map((e) => ({ ...e, at: '0,0' })), seed: 1, cx: 2, cy: 3, region: 'r1', fits: ['inn'], shop: { role: 'inn', sign: 'object.sign' }, water: { key: 'water:r1' } });
    expect(spent.plan).toEqual(plan());
    expect(spent.taken).toEqual([]);
  });
});

describe('la riserva dei nomi nel mondo (T662)', () => {
  it('un nome non è mai dato due volte; finita la riserva i luoghi si chiamano come la regione o l’ambiente, senza chiamate', async () => {
    const files = withNames(seedNoPlaces(), reserveFor(seedNoPlaces(), 2));
    const { k, calls } = await boot(files);
    const given = new Map<string, string>();
    let unnamed = 0;
    for (const [cx, cy] of around(6)) {
      await k.planAhead(cx, cy);
      const plan = k.chunks.get(`${cx},${cy}`)?.plan;
      if (!plan?.layout || plan.block) continue;
      if (plan.unnamed) {
        unnamed++;
        expect(commonNames(k).has(plan.place.name), plan.place.name).toBe(true);
        continue;
      }
      if (plan.card) continue;
      expect(given.has(plan.place.name), `${plan.place.name} a ${cx},${cy} e a ${given.get(plan.place.name)}`).toBe(false);
      given.set(plan.place.name, `${cx},${cy}`);
    }
    expect(given.size).toBeGreaterThan(5);
    expect(unnamed).toBeGreaterThan(0);
    // The reserve marks where each went.
    const reserve = readNames(k.files);
    for (const [name, at] of given) expect(reserve.find((e) => e.name === name)?.at).toBe(at);
    expect(calls.filter((t) => t === 'chunk.plan')).toEqual([]);
  }, 300_000);

  it('il nome dato resta a ogni caricamento, e arriva dopo a un luogo che non l’aveva', async () => {
    const chunks = new MemoryChunks();
    const plain = seedNoPlaces();
    // First without a reserve: every place is called as its region or its environment.
    const first = await boot(plain, chunks);
    const keys: string[] = [];
    for (const [cx, cy] of around(3)) {
      await first.k.planAhead(cx, cy);
      const plan = first.k.chunks.get(`${cx},${cy}`)?.plan;
      if (plan?.layout && !plan.block && !plan.card) {
        expect(plan.unnamed, `${cx},${cy}`).toBe(true);
        keys.push(`${cx},${cy}`);
      }
    }
    expect(keys.length).toBeGreaterThan(5);
    // Then the reserve comes (the Genesis of another day, the enrichment): the places loaded again take their names, and keep them.
    const reserve = reserveFor(plain, 4);
    const second = await boot(withNames(plain, reserve), chunks);
    const named = new Map<string, string>();
    for (const key of keys) {
      const [cx, cy] = key.split(',').map(Number);
      await second.k.planAhead(cx, cy);
      const plan = second.k.chunks.get(key)!.plan!;
      if (!plan.unnamed) named.set(key, plan.place.name);
    }
    expect(named.size).toBeGreaterThan(3);
    for (const name of named.values()) expect(reserve.some((e) => e.name === name)).toBe(true);
    expect(new Set(named.values()).size).toBe(named.size);
    const saved = second.k.files[NAMES_FILE];
    // A third load over the same store: the same names, nothing taken again.
    const third = await boot({ ...withNames(plain, reserve), [NAMES_FILE]: saved }, chunks);
    for (const [key, name] of named) {
      const [cx, cy] = key.split(',').map(Number);
      await third.k.planAhead(cx, cy);
      expect(third.k.chunks.get(key)!.plan!.place.name).toBe(name);
    }
    expect(readNames(third.k.files)).toEqual(readNames({ [NAMES_FILE]: saved }));
  }, 300_000);

  it('l’insegna di una bottega sul cartello del seme: «Leggi» la dice senza chiamate', async () => {
    // Every structure of the library is a shop.
    const base = seedNoPlaces();
    const index = JSON.parse(base['models/index.json']);
    for (const [id, info] of Object.entries(index as Record<string, { class?: string; role?: string }>)) if (id.startsWith('struttura-') && (info.class === 'structure' || info.class === 'building')) info.role = 'shop';
    const shops: NameEntry[] = Array.from({ length: 40 }, (_, i) => ({ name: `Bottega numero ${['Uno', 'Due', 'Tre', 'Quattro', 'Cinque', 'Sei', 'Sette', 'Otto'][i % 8]} ${['del Fico', 'della Luna', 'del Gallo', 'della Rosa', 'del Ponte'][Math.floor(i / 8)]}`, kind: 'shop' as const, fits: 'shop' }));
    const regions = readAtlas(base).regions.filter((r) => !r.master && r.island === undefined);
    for (const r of regions) for (let i = 0; i < 6; i++) shops.push({ name: `Insegna ${r.id} ${['Alfa', 'Beta', 'Gamma', 'Delta', 'Epsilon', 'Zeta'][i]}`, kind: 'shop', region: r.id, fits: 'shop' });
    // With the interior of their role (T663, ADR-0347): a structure with a role enters the composer's draw only whole.
    const interiors = writeRoleInteriors(new Map([['shop' as const, { rules: [{ room: 'hall', furniture: ['banco'], count: 2 }] }]]));
    const files = withNames({ ...base, 'models/index.json': JSON.stringify(index, null, 1) + '\n', [ROLE_INTERIORS_FILE]: interiors }, shops);
    const { k, calls } = await boot(files);
    let found: { key: string; text: string } | undefined;
    for (const [cx, cy] of around(5)) {
      await k.planAhead(cx, cy);
      const plan = k.chunks.get(`${cx},${cy}`)?.plan;
      const sign = plan?.objects.find((o) => o.sign);
      if (sign) {
        found = { key: `${cx},${cy}`, text: sign.sign! };
        break;
      }
    }
    expect(found, 'un luogo con una bottega e la sua insegna').toBeDefined();
    const id = k.ecs.query('sign').find((e) => k.ecs.get(e, 'sign').text === found!.text);
    expect(id).toBeDefined();
    expect(k.ecs.get(id!, 'module').id).toBe(Kernel.SIGN_MODULE);
    let said = '';
    k.bus.on('ui:dialog', ({ text }: { text: string }) => (said = text));
    calls.length = 0;
    await k.perform(id!, 'leggi');
    expect(said).toBe(`«${found!.text}»`);
    expect(calls).toEqual([]);
    expect(readNames(k.files).find((e) => e.name === found!.text)?.at).toBe(found!.key);
  }, 300_000);

  it('la Genesi scrive la riserva: ciò che somiglia a un nome scritto torna col motivo', async () => {
    const ai = new MockAiModels();
    const prompts: string[] = [];
    const text = ai.text.bind(ai);
    let n = 0;
    ai.text = (call: TextCall) => {
      if (call.task !== 'genesis.names') return text(call);
      prompts.push(call.prompt);
      const regions = readAtlas(k.repo.working).regions.filter((r) => !r.master && r.island === undefined);
      // The first answer has a name like a region's; the second the local models' own.
      return n++ === 0 ? Promise.resolve(JSON.stringify({ names: [{ name: `${regions[0].name}a`, kind: 'place', region: regions[0].name }, { name: 'Poggio dei Mandorli', kind: 'place', region: 'commons' }] })) : text(call);
    };
    const k = await Kernel.boot({ files: bundledFiles, store: memoryStore(), ai });
    await k.drawGenesisNames();
    expect(prompts).toHaveLength(2);
    expect(prompts[1]).toMatch(/SOME NAMES WERE INVALID.*somiglia a/s);
    const reserve = readNames(k.files);
    expect(reserve.some((e) => e.name === 'Poggio dei Mandorli')).toBe(true);
    expect(reserve.filter((e) => e.kind === 'place').length).toBeGreaterThan(5);
    expect(reserve.some((e) => e.kind === 'shop')).toBe(true);
    for (const e of reserve) for (const r of readAtlas(k.files).regions) expect(alikeNames(e.name, r.name), `${e.name} ~ ${r.name}`).toBe(false);
    const ids = new Set(readAtlas(k.files).regions.map((r) => r.id));
    for (const e of reserve) if (e.region) expect(ids.has(e.region)).toBe(true);
  }, 120_000);
});
