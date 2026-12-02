// T245g (ADR-0339): the Narrator writes the programs of the trades (`job.program`, the director of the trades) and the ventures
// (`venture.plan`, from the plots, the Referente and the effect `venture`). The kernel checks what it writes as it checks the seed's, sends back
// what does not hold once, and does nothing of it at the knob `lives` 0. The local models answer: no network.

import { describe, expect, it } from 'vitest';
import { MockAiModels } from '../src/kernel/ai/mock';
import type { TextCall } from '../src/kernel/ai/models';
import { bundledFiles } from '../src/kernel/bundle';
import { CENSUS, hourlyEstimate, FULL_DETAIL } from '../src/kernel/coefficients';
import { readConfig } from '../src/kernel/universe';
import { Kernel } from '../src/kernel/kernel';
import { matchJob, readJobAlias, validateVenturePlan, ventureState, type Venture } from '../src/kernel/npc/model';
import { memoryStore } from '../src/kernel/repo';
import { validateEffects } from '../src/kernel/validator';
import { developAll } from './espressivita/banco';

/** Local models that say they are not offline (the Narrator's parts write only with models), and count what they are asked. */
class Online extends MockAiModels {
  readonly name = 'prova' as 'offline';
  calls: string[] = [];
  async text(call: TextCall): Promise<string> {
    this.calls.push(call.task);
    return super.text(call);
  }
}

/** Only the lives of the people on: the rest of the world asks nothing (the other knobs at 0 go to the same local models). */
const QUIET = { lives: 1, models: 0, sessions: 0, plots: 0, dialogues: 0, people: 0, packs: 0, entities: 0, inhabitants: 0, pieces: 0, reviews: 0, interiors: 0 };

async function world(coefficients: Record<string, number> = QUIET): Promise<{ k: Kernel; ai: Online }> {
  const cfg = JSON.parse(bundledFiles['universe.json']);
  const files = { ...bundledFiles, 'universe.json': JSON.stringify({ ...cfg, ai: { ...cfg.ai, coefficients } }, null, 2) };
  const ai = new Online();
  const k = await Kernel.boot({ files, store: memoryStore(), ai });
  await developAll(k);
  for (const id of k.ecs.query('mind')) k.ecs.destroy(id);
  return { k, ai };
}

const S = (k: Kernel) => k.config.chunkSize;
const here = (k: Kernel) => {
  const pc = k.wandererCarpet();
  const key = `${Math.floor(pc.x / S(k))},${Math.floor(pc.y / S(k))}`;
  return { key, x: pc.x, y: pc.y };
};

function setPeople(k: Kernel, list: Array<{ name: string; job: string; origin: string }>): void {
  const src = JSON.stringify({ people: list.map((p) => ({ kind: 'npc.villager', routine: [], family: [], ...p })), awaited: [] }, null, 2) + '\n';
  (k as unknown as { repo: { write(p: string, s: string): void } }).repo.write('world/people.json', src);
  (k as unknown as { files: Record<string, string> }).files = { ...k.files, 'world/people.json': src };
}

function worker(k: Kernel, name: string, job: string, x: number, y: number): number {
  const id = k.spawnModuleEntity(k.modules.get('npc.villager')!, x, y)!;
  k.ecs.set(id, 'identity', { name, persona: '', look: '', carrying: [], job });
  k.ecs.set(id, 'mind', { mode: 'wander', mood: '', history: [] });
  return id;
}

const ventures = (k: Kernel): Venture[] => k.npc.ventures();
/** The world goes on in ticks of a twentieth (the society beats every 60), letting the answers of the models come, until `done`. */
const until = async (k: Kernel, done: () => boolean, seconds = 30) => {
  for (let i = 0; i < seconds * 20 && !done(); i++) {
    k.tick(1 / 20);
    if (i % 20 === 0) await new Promise((r) => setTimeout(r, 5));
  }
};

describe('i piani delle imprese, come dati', () => {
  const w = { items: new Set(['item.ciocco', 'item.grano', 'item.oro']), producible: new Set(['item.ciocco', 'item.grano']), jobs: new Set(['farmer', 'woodcutter']) };

  it('un piano buono passa: le fasi in ore, gli stadi di un edificio che salgono fino a 1, i ruoli entro la squadra', () => {
    const r = validateVenturePlan(
      {
        title: 'Il ponte sul guado',
        type: 'costruzione',
        building: true,
        concept: 'un ponte di legno',
        phases: [{ name: 'pali', materials: [{ item: 'item.ciocco', count: 6 }], hours: 8 }, { name: 'assi', materials: [{ item: 'item.ciocco', count: 10 }], hours: 16 }, { name: 'parapetto', hours: 4 }],
        roles: [{ role: 'capomastro', job: 'woodcutter', count: 1 }, { role: 'manovale', job: 'any', count: 9 }],
      },
      w,
    );
    expect(r.errors).toEqual([]);
    expect(r.plan!.type).toBe('construction');
    expect(r.plan!.phases.map((f) => f.stage)).toEqual([0.2, 0.6, 1]);
    expect(r.plan!.phases[1].work).toBe(16 * 25);
    expect(r.plan!.roles.reduce((n, x) => n + x.count, 0)).toBe(6);
  });

  it('ciò che non torna torna al Narratore col motivo: il raccolto, un oggetto che nessuno porta, un mestiere che non esiste, troppe fasi', () => {
    const r = validateVenturePlan(
      {
        title: 'Tutto',
        type: 'harvest',
        phases: Array.from({ length: 7 }, (_, i) => ({ name: `f${i}`, materials: [{ item: i ? 'item.oro' : 'item.piuma', count: 2 }], hours: 2 })),
        roles: [{ role: 'mago', job: 'wizard', count: 1 }],
      },
      w,
    );
    expect(r.plan).toBeUndefined();
    const all = r.errors.join(' | ');
    expect(all).toMatch(/raccolto lo porta il calendario/);
    expect(all).toMatch(/più di 6 fasi/);
    expect(all).toMatch(/«item\.piuma» non è un oggetto del registro/);
    expect(all).toMatch(/«item\.oro» non lo porta nessun mestiere/);
    expect(all).toMatch(/«wizard», che non è un mestiere/);
    expect(validateVenturePlan({ none: true }, w)).toEqual({ none: true, errors: [] });
  });

  it('un altro nome di un programma è un alias; chi lo ferma è fermo finché non riprende', () => {
    expect(readJobAlias({ id: 'x', names: ['Bracciantessa'], same_as: 'farmer' })).toEqual({ same_as: 'farmer', names: ['bracciantessa'] });
    expect(readJobAlias({ id: 'x', names: ['x'], day: {} })).toBeUndefined();
    const v = { team: [{ name: 'Ada', role: 'x' }], phases: [{ name: 'a', materials: {}, work: 10, stage: 1 }], brought: {}, worked: 0, halted: true } as unknown as Venture;
    expect(ventureState(v, 0, () => 0)).toBe('stopped');
    delete v.halted;
    expect(ventureState(v, 0, () => 0)).toBe('active');
  });

  it('i due compiti sono nel censimento, sulla manopola delle vite, e la stima li conta solo sopra Cronaca', () => {
    for (const t of ['job.program', 'venture.plan']) expect(CENSUS.find((c) => c.compito === t)).toMatchObject({ agente: 'narrator', modo: 'diretta', coefficiente: 'lives' });
    const ai = readConfig(bundledFiles).config.ai;
    const row = (lives: number) => hourlyEstimate({ ...ai, coefficients: { ...FULL_DETAIL, lives } }).righe.find((r) => r.voce === 'Vite degli individui')!;
    expect(row(0).chiamate).toBe(0);
    expect(row(0.5).chiamate).toBeGreaterThan(0);
    expect(row(1).chiamate).toBeGreaterThan(row(0.5).chiamate);
    expect(row(1).dollari).toBeGreaterThan(0);
  });

  it("l'effetto impresa: il validatore lo prende anche in italiano, e un'azione ignota diventa start", () => {
    const ctx = { palette: {}, item: () => undefined, module: () => undefined };
    expect(validateEffects([{ tipo: 'impresa', azione: 'stop' }, { type: 'venture', action: 'boh', text: ' una  festa ' }], ctx as never).effects).toEqual([
      { type: 'venture', action: 'stop' },
      { type: 'venture', action: 'start', text: 'una festa' },
    ]);
  });
});

describe('il Narratore scrive i mestieri (job.program)', () => {
  it('un mestiere senza programma va in coda; il Narratore lo scrive una volta, il kernel lo valida e lo scrive in un modulo suo', async () => {
    const { k, ai } = await world();
    expect(matchJob('tessitrice', k.npc.jobPrograms())).toBeUndefined();
    const p = here(k);
    worker(k, 'Ada', 'tessitrice', p.x + 1, p.y + 1);
    worker(k, 'Bice', 'tessitrice', p.x - 1, p.y + 1);
    await until(k, () => !!k.files['modules/job.tessitrice/manifest.json']);
    const m = JSON.parse(k.files['modules/job.tessitrice/manifest.json']);
    expect(m).toMatchObject({ id: 'job.tessitrice', kind: 'data', origin: 'job.program' });
    expect(matchJob('tessitrice', k.npc.jobPrograms())?.id).toBe('tessitrice');
    // Once, for both: the same trade is one program.
    expect(ai.calls.filter((t) => t === 'job.program')).toHaveLength(1);
    expect(k.repo.head().files['modules/job.tessitrice/manifest.json']).toBeDefined();
    expect(k.feed().some((e) => e.task === 'job.program' && e.from === 'narrator')).toBe(true);
    // And they work it: the kernel gives them the day of the program.
    await until(k, () => k.ecs.query('job').length >= 2, 5);
    expect(k.ecs.query('job').map((id) => k.ecs.get(id, 'job').id)).toContain('tessitrice');
  });

  it('un altro nome di un mestiere che esiste si aggiunge ai suoi nomi, senza toccare il modulo del seme', async () => {
    const { k } = await world();
    const seed = k.files['modules/job.farmer/manifest.json'];
    const got = await k.npc.writeJob('bracciantessa');
    expect(got?.id).toBe('farmer');
    expect(matchJob('bracciantessa', k.npc.jobPrograms())?.id).toBe('farmer');
    expect(k.files['modules/job.farmer/manifest.json']).toBe(seed);
  });

  it('ciò che non torna torna una volta al Narratore col motivo; poi entra', async () => {
    const { k, ai } = await world();
    const got = await k.npc.writeJob('tintore storto');
    expect(got).toBeDefined();
    expect(ai.calls.filter((t) => t === 'job.program')).toHaveLength(2);
    expect(k.feed().some((e) => e.task === 'job.program' && e.from === 'kernel' && /non è un comportamento/.test(e.text))).toBe(true);
  });

  it('a Cronaca (vite a 0) nessuna chiamata: chi non ha programma vive come prima', async () => {
    const { k, ai } = await world({ ...QUIET, lives: 0 });
    const p = here(k);
    worker(k, 'Ada', 'tessitrice', p.x + 1, p.y + 1);
    await until(k, () => false, 8);
    expect(ai.calls).not.toContain('job.program');
    expect(k.npc.jobsBlocked()).toMatch(/Cronaca/);
  });
});

describe('il Narratore scrive le imprese (venture.plan)', () => {
  it('il master la chiede al Referente: il Narratore la pianifica, il kernel la mette su terreno libero con la sua squadra', async () => {
    const { k, ai } = await world();
    const p = here(k);
    setPeople(k, [
      { name: 'Baldo', job: 'fabbro', origin: `${p.key}#1` },
      { name: 'Ivo', job: 'boscaiolo', origin: `${p.key}#2` },
      { name: 'Nives', job: 'contadina', origin: `${p.key}#3` },
    ]);
    const r = await k.talkToAgent('liaison', 'Fate costruire una casa per i forestieri');
    expect(r.forged).toMatch(/^Nasce «/);
    expect(ai.calls).toContain('venture.plan');
    const v = ventures(k).find((x) => x.born_from === 'referente')!;
    expect(v).toMatchObject({ type: 'construction', class: 'building', card: { author: 'narrator' } });
    expect(v.area).toBeDefined();
    expect(v.phases.at(-1)!.stage).toBe(1);
    expect(v.team.length).toBeGreaterThan(0);
  });

  it('un viandante propone una festa con «Altro…» (effetto venture); la ferma e la fa riprendere', async () => {
    const { k } = await world();
    const p = here(k);
    const at = k.wandererAt(k.wanderer().id) ?? { x: p.x, y: p.y };
    expect(k.applyEffects([{ type: 'venture', action: 'start', text: 'una festa per il santo' }], undefined, at)).toEqual(['Ne parli in giro: si vedrà chi ci sta.']);
    await until(k, () => ventures(k).some((v) => v.born_from === 'azione'), 5);
    const v = ventures(k).find((x) => x.born_from === 'azione')!;
    expect(v.type).toBe('feast');
    expect(k.applyEffects([{ type: 'venture', action: 'stop' }], undefined, v.spot)).toEqual([`«${v.title}» si ferma.`]);
    await until(k, () => ventures(k).find((x) => x.id === v.id)!.state === 'stopped', 5);
    expect(ventures(k).find((x) => x.id === v.id)!.state).toBe('stopped');
    expect(k.applyEffects([{ type: 'venture', action: 'resume' }], undefined, v.spot)).toEqual([`«${v.title}» riprende.`]);
    expect(ventures(k).find((x) => x.id === v.id)!.halted).toBeUndefined();
  });

  it('da una trama aperta, una volta ogni tre giorni del mondo al più; il Narratore può dire che non c’è niente da fare', async () => {
    const { k, ai } = await world();
    const p = here(k);
    setPeople(k, [
      { name: 'Baldo', job: 'fabbro', origin: `${p.key}#1` },
      { name: 'Ivo', job: 'boscaiolo', origin: `${p.key}#2` },
    ]);
    const plot = (id: string, mystery: string) => ({ id, title: `Trama ${id}`, mystery, involved: ['Baldo', 'Ivo'], beats: [], start: 0, state: 'active' });
    const write = (list: unknown[]) => {
      const src = JSON.stringify({ plots: list }) + '\n';
      (k as unknown as { repo: { write(p: string, s: string): void } }).repo.write('world/plots.json', src);
      (k as unknown as { files: Record<string, string> }).files = { ...k.files, 'world/plots.json': src };
    };
    write([plot('t-1', 'Il pozzo è crollato: Baldo vuole costruire un pozzo nuovo, Ivo porta il legno.')]);
    const plans = (k.npc as unknown as { plans: { dayDone: number } }).plans;
    plans.dayDone = -1;
    await until(k, () => ventures(k).some((v) => v.born_from === 'trama:t-1'), 8);
    expect(ventures(k).find((v) => v.born_from === 'trama:t-1')?.type).toBe('construction');
    // The next day, another plot: not yet (three days).
    write([plot('t-1', 'x'), plot('t-2', 'Niente da fare, solo chiacchiere.')]);
    const asked = ai.calls.filter((t) => t === 'venture.plan').length;
    plans.dayDone = -1;
    (k as unknown as { time: number }).time += Kernel.DAY_SECONDS;
    await until(k, () => false, 5);
    expect(ai.calls.filter((t) => t === 'venture.plan').length).toBe(asked);
  });
});
