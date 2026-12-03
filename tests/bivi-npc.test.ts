// T245h (ADR-0341): the forks of the people. A task of a trade fails where two individuals would do different things; `sys.work` stops
// there and the kernel chooses among the closed options of the program: the seed weighed by the traits (grade 0, far from the wanderers, past
// the rhythm), or `npc.decide` (the Actor or the Narrator) near a wanderer within the knob `lives`. Traits and opinions are data of the
// individual, in people.json and in the sheet. The local models answer: no network.

import { describe, expect, it } from 'vitest';
import { MockAiModels } from '../src/kernel/ai/mock';
import type { TextCall } from '../src/kernel/ai/models';
import { bundledFiles } from '../src/kernel/bundle';
import { CENSUS, decisionKnob, FULL_DETAIL, hourlyEstimate } from '../src/kernel/coefficients';
import { Kernel } from '../src/kernel/kernel';
import { FORK_DAY, forkEvery, forkTasks, FORKS_PER_PHASE } from '../src/kernel/npc/forks';
import { DEFAULT_FORKS, forkFor, forkKind, readPeople, readTraits, seedFork, sheetFingerprint, traitsOf, traitWords, validateJobProgram, type ForkOption } from '../src/kernel/npc/model';
import { hashStr } from '../src/kernel/rng';
import { readConfig } from '../src/kernel/universe';
import { memoryStore } from '../src/kernel/repo';
import { developAll } from './espressivita/banco';

/** Local models that say they are not offline (only then does a model choose at a fork), and count what they are asked. */
class Online extends MockAiModels {
  readonly name = 'prova' as 'offline';
  calls: string[] = [];
  async text(call: TextCall): Promise<string> {
    this.calls.push(call.task);
    return super.text(call);
  }
}

const QUIET = { models: 0, sessions: 0, plots: 0, dialogues: 0, people: 0, packs: 0, entities: 0, inhabitants: 0, pieces: 0, reviews: 0, interiors: 0 };
const DAY = Kernel.DAY_SECONDS;
const at = (n: number, phase: 'morning' | 'day' | 'evening' | 'night') => (n + { morning: 0, day: 0.12, evening: 0.42, night: 0.58 }[phase] - 0.12) * DAY + 1;

async function world(lives: number): Promise<{ k: Kernel; ai: Online }> {
  const cfg = JSON.parse(bundledFiles['universe.json']);
  const files = { ...bundledFiles, 'universe.json': JSON.stringify({ ...cfg, ai: { ...cfg.ai, coefficients: { ...QUIET, lives } } }, null, 2) };
  const ai = new Online();
  const k = await Kernel.boot({ files, store: memoryStore(), ai });
  await developAll(k);
  for (const id of k.ecs.query('mind')) k.ecs.destroy(id);
  return { k, ai };
}

function spot(k: Kernel, dx: number, dy: number): { x: number; y: number } {
  const pc = k.wandererCarpet();
  for (let d = 0; d < 8; d++)
    for (let oy = -d; oy <= d; oy++)
      for (let ox = -d; ox <= d; ox++) {
        const q = { x: Math.floor(pc.x + dx) + ox + 0.5, y: Math.floor(pc.y + dy) + oy + 0.5 };
        if (k.free(q.x, q.y, 0.45)) return q;
      }
  return { x: pc.x + dx, y: pc.y + dy };
}

/** A cook near the wanderer, with nothing in the deposit of the place: the first task of the morning (take the grain) fails. */
function cook(k: Kernel, name = 'Ada Prova'): number {
  const p = spot(k, 2, 2);
  const id = k.spawnModuleEntity(k.modules.get('npc.villager')!, p.x, p.y)!;
  k.ecs.set(id, 'identity', { name, persona: 'Sei una cuoca.', look: '', carrying: [], job: 'cuoca' });
  k.ecs.set(id, 'mind', { mode: 'wander', mood: '', history: [] });
  return id;
}

const empty = (k: Kernel, id: number) => {
  const S = k.config.chunkSize;
  const p = k.ecs.get(id, 'pos');
  k.stores.set('sys.work', `deposit:${Math.floor(p.x / S)}:${Math.floor(p.y / S)}`, {});
};

/** The world goes on in ticks of a twentieth, letting the answers of the models come, until `done`. */
const until = async (k: Kernel, done: () => boolean, seconds = 40) => {
  for (let i = 0; i < seconds * 20 && !done(); i++) {
    k.tick(1 / 20);
    if (i % 20 === 0) await new Promise((r) => setTimeout(r, 5));
  }
};

const forked = (k: Kernel, id: number): number => Number(k.ecs.get(id, 'job')?.forked) || 0;

describe('i bivi come dati', () => {
  it('ciò che fallisce è un bivio: manca una cosa, la via è chiusa, il deposito è pieno', () => {
    expect(forkKind('failed:missing:item.grano')).toBe('missing:item.grano');
    expect(forkKind('failed:no_place:tile:m')).toBe('blocked');
    expect(forkKind('failed:no_way')).toBe('blocked');
    expect(forkKind('failed:unreachable')).toBe('blocked');
    expect(forkKind('failed:deposit_full')).toBe('full');
    expect(forkKind('failed:unknown_behaviour')).toBeUndefined();
    expect(forkKind('done')).toBeUndefined();
    // The fork of a thing first, then the general one; a program that says none has the kernel's.
    const p = { forks: [{ when: 'missing:item.grano', options: ['pray'] as ForkOption[] }, { when: 'missing', options: ['wait'] as ForkOption[] }] };
    expect(forkFor(p, 'missing:item.grano')?.options).toEqual(['pray']);
    expect(forkFor(p, 'missing:item.pesce')?.options).toEqual(['wait']);
    expect(forkFor({}, 'blocked')).toEqual(DEFAULT_FORKS[1]);
    expect(forkFor({ forks: [] }, 'blocked')).toBeUndefined();
  });

  it('il validatore tiene i bivi di un programma nel vocabolario chiuso', () => {
    const w = { codes: new Set(['g', 'm']), items: new Set(['item.grano']) };
    const day = { morning: [{ does: 'go', where: 'work' }], day: [], evening: [], night: [] };
    const ok = validateJobProgram({ id: 'x', names: ['x'], day, forks: [{ when: 'missing:item.grano', options: ['buy', 'pray'] }, { when: 'blocked', options: ['go_home'] }] }, w);
    expect(ok.errors).toEqual([]);
    expect(ok.program?.forks).toHaveLength(2);
    const bad = (forks: unknown) => validateJobProgram({ id: 'x', names: ['x'], day, forks }, w).errors.join(' ');
    expect(bad([{ when: 'rain', options: ['wait'] }])).toMatch(/non è un bivio/);
    expect(bad([{ when: 'missing:item.oro', options: ['wait'] }])).toMatch(/non è un oggetto/);
    expect(bad([{ when: 'blocked', options: ['buy'] }])).toMatch(/solo quando manca/);
    expect(bad([{ when: 'full', options: ['fly'] }])).toMatch(/non è fra/);
    expect(bad([{ when: 'full', options: [] }])).toMatch(/opzioni/);
    expect(bad('wait')).toMatch(/elenco/);
  });

  it('il seme sceglie sempre lo stesso, pesato dai tratti: chi è devoto prega più spesso', () => {
    const options: ForkOption[] = ['wait', 'pray', 'give_up', 'ask_wanderer'];
    const key = (name: string, step = 1) => ({ seed: 42, name, day: 3, phase: 'morning', step, kind: 'missing:item.grano' });
    expect(seedFork(options, {}, key('Ada'))).toBe(seedFork(options, {}, key('Ada')));
    const count = (faith: number) => Array.from({ length: 400 }, (_, i) => seedFork(options, { faith }, key(`N${i}`))).filter((o) => o === 'pray').length;
    expect(count(1)).toBeGreaterThan(count(-1) * 3);
    // A suspicious one asks nobody, or almost.
    const asks = (distrust: number) => Array.from({ length: 400 }, (_, i) => seedFork(options, { distrust }, key(`N${i}`))).filter((o) => o === 'ask_wanderer').length;
    expect(asks(1)).toBeLessThan(asks(-1) / 2);
    expect(seedFork([], {}, key('Ada'))).toBeUndefined();
  });

  it('una scelta diventa pochi compiti del vocabolario: chi aspetta riprova, chi torna a casa lascia il resto della fase', () => {
    const failed = { does: 'produce' as const, item: 'item.pane', with: 'item.grano' };
    expect(forkTasks('continue', failed, 'item.grano').tasks).toEqual([]);
    expect(forkTasks('wait', failed, 'item.grano').tasks.map((t) => t.does)).toEqual(['wait', 'produce']);
    expect(forkTasks('go_home', failed, 'item.grano')).toMatchObject({ drop: true, tasks: [{ does: 'go', where: 'home' }, { does: 'rest' }] });
    expect(forkTasks('buy', failed, 'item.grano').tasks).toEqual([{ does: 'take', item: 'item.grano', where: 'square', count: 1 }, failed]);
    // What failed was taking it: once one has it, there is nothing to take again.
    expect(forkTasks('buy', { does: 'take', item: 'item.grano' }, 'item.grano').tasks).toHaveLength(1);
    expect(forkTasks('ask_wanderer', failed, 'item.grano', 'Ehi!').tasks).toEqual([{ does: 'go', where: 'spot' }, { does: 'chat', duration: 8, says: 'Ehi!' }]);
  });

  it('il ritmo dei bivi dei modelli: uno a fase a 1, uno al giorno a 0,5, mai a 0; il giorno è quello del kernel', () => {
    expect(FORK_DAY).toBe(Kernel.DAY_SECONDS);
    expect(forkEvery(1)).toBe(DAY / 4);
    expect(forkEvery(0.5)).toBe(DAY);
    expect(forkEvery(0)).toBe(Infinity);
  });
});

describe('tratti e opinioni', () => {
  it('si leggono entro i loro limiti; un asse non detto viene dal seme, lieve e sempre lo stesso', () => {
    expect(readTraits({ courage: 3, faith: -0.456, nonsense: 1, greed: 'x' })).toEqual({ courage: 1, faith: -0.46 });
    expect(readTraits('coraggioso')).toBeUndefined();
    const a = traitsOf({ name: 'Ada' }, 7);
    expect(a).toEqual(traitsOf({ name: 'Ada' }, 7));
    expect(Object.values(a).every((v) => Math.abs(v) <= 0.3)).toBe(true);
    expect(traitsOf({ name: 'Ada', traits: { courage: 0.9 } }, 7).courage).toBe(0.9);
    expect(traitWords({ courage: 0.9, distrust: 0.5, faith: 0.1 })).toBe('molto coraggioso, diffidente');
    // people.json written by hand: what is not a trait or an opinion goes.
    const p = readPeople({ 'world/people.json': JSON.stringify({ people: [{ name: 'Giovanni', kind: 'npc.villager', job: 'impiegato', family: [], routine: [], traits: { distrust: 0.8, openness: -0.6 }, opinions: [{ about: 'i signori del catasto', text: 'mentono', strength: 9 }, { about: '', text: 'niente' }] }] }) }).people[0];
    expect(p.traits).toEqual({ distrust: 0.8, openness: -0.6 });
    expect(p.opinions).toEqual([{ about: 'i signori del catasto', text: 'mentono', strength: 3 }]);
  });

  it("l'impronta della scheda non cambia per chi non ha tratti (nessuna scheda si riscrive), cambia per chi li ha", () => {
    const p = { name: 'Ada', persona: 'Sei Ada', job: 'cuoca', story: 's', family: [{ name: 'Tano', bond: 'sorella' }], age: 'adulta', gender: 'female' as const };
    expect(sheetFingerprint(p)).toBe(String(hashStr('Ada|Sei Ada|cuoca|s|adulta|female|Tano=sorella')));
    expect(sheetFingerprint({ ...p, traits: { courage: 0.8 } })).not.toBe(sheetFingerprint(p));
    expect(sheetFingerprint({ ...p, opinions: [{ about: 'x', text: 'y', strength: 2 }] })).not.toBe(sheetFingerprint(p));
  });

  it('il Narratore li scrive con un individuo nuovo, e stanno in people.json', async () => {
    const { k } = await world(0);
    const p = spot(k, 3, 1);
    const id = k.spawnModuleEntity(k.modules.get('npc.villager')!, p.x, p.y)!;
    const identity = await k.npc.ensureIdentity(id);
    expect(identity?.traits && Object.keys(identity.traits).length).toBeGreaterThan(0);
    const saved = readPeople(k.files).people.find((x) => x.name === identity!.name);
    expect(saved?.traits).toEqual(identity!.traits);
    expect(saved?.opinions?.[0]?.about).toBe('i forestieri');
  }, 120_000);
});

describe('un bivio nel mondo', () => {
  it('a Cronaca (vite 0) sceglie il seme, senza nessuna chiamata, e la giornata prende la strada scelta', async () => {
    const { k, ai } = await world(0);
    k.time = at(4, 'morning');
    const id = cook(k);
    empty(k, id);
    await until(k, () => forked(k, id) > 0);
    expect(forked(k, id)).toBe(1);
    expect(k.npc.forkCounts().seed).toBeGreaterThan(0);
    expect(ai.calls).not.toContain('npc.decide');
    const job = k.ecs.get(id, 'job');
    expect(job.tasks[0]).toMatchObject({ does: 'take', item: 'item.grano' });
    // The task after the one that failed is the choice's (or the next of the day, when they go on).
    expect(k.ecs.get(id, 'work').fork).toBeUndefined();
    expect(k.ecs.get(id, 'work').step).toBeGreaterThanOrEqual(2);
  }, 120_000);

  it('a Teatro (vite 1), con il viandante vicino, sceglie chi recita: una chiamata npc.decide, la battuta, il posto a cui andare', async () => {
    const { k, ai } = await world(1);
    k.time = at(4, 'morning');
    const id = cook(k);
    empty(k, id);
    // The square of the place is where the grain is taken: here, next to the wanderer, so that the fork is seen.
    await until(k, () => !!k.ecs.get(id, 'job'), 5);
    const near = spot(k, 1, 1);
    k.ecs.set(id, 'job', { ...k.ecs.get(id, 'job'), square: near });
    await until(k, () => forked(k, id) > 0);
    expect(ai.calls.filter((t) => t === 'npc.decide')).toHaveLength(1);
    expect(k.npc.forkCounts().model).toBe(1);
    // The local Narrator asks whoever is there: the wanderer, near; the line is said on arriving.
    const job = k.ecs.get(id, 'job');
    expect(job.tasks.slice(1, 3)).toEqual([{ does: 'go', where: 'spot' }, { does: 'chat', duration: 8, says: 'Ehi, forestiero!' }]);
    const pc = k.wandererCarpet();
    expect(Math.hypot(job.spot.x - pc.x, job.spot.y - pc.y)).toBeLessThan(1.5);
    expect(k.feed().some((e) => e.task === 'npc.decide' && /al bivio/.test(e.text))).toBe(true);
    // A second fork at once: the rhythm (20 s, a phase for the same individual) leaves it to the seed.
    const w = k.ecs.get(id, 'work');
    k.ecs.set(id, 'work', { ...w, fork: { reason: 'missing:item.grano', step: w.step, at: k.time } });
    await until(k, () => forked(k, id) > 1, 5);
    expect(forked(k, id)).toBe(2);
    expect(ai.calls.filter((t) => t === 'npc.decide')).toHaveLength(1);
    // Past the forks of a phase, sys.work is told none: the day goes on as before.
    expect(FORKS_PER_PHASE).toBe(2);
    expect(k.ecs.get(id, 'job').forks).toEqual([]);
  }, 120_000);
});

describe('il censimento e la stima', () => {
  it('npc.decide e npc.choose sono sulla manopola delle vite; la stima conta i bivi solo sopra 0', () => {
    expect(CENSUS.find((c) => c.compito === 'npc.decide')).toMatchObject({ agente: 'narrator', modo: 'diretta', coefficiente: 'lives' });
    expect(decisionKnob('npc.choose')).toBe('lives');
    const ai = readConfig(bundledFiles).config.ai;
    const row = (lives: number) => hourlyEstimate({ ...ai, coefficients: { ...FULL_DETAIL, lives } }).righe.find((r) => r.voce === 'Vite degli individui')!;
    expect(row(0).chiamate).toBe(0);
    expect(row(1).chiamate).toBeGreaterThan(row(0.5).chiamate);
    expect(row(1).dollari).toBeGreaterThan(0);
  });
});
