import { describe, expect, it } from 'vitest';
import { MockAiModels } from '../../src/kernel/ai/mock';
import { bundledFiles } from '../../src/kernel/bundle';
import { CENSUS, taskMayWrite } from '../../src/kernel/coefficients';
import { Kernel } from '../../src/kernel/kernel';
import { councilMayWrite, inLane, inLanes } from '../../src/kernel/paths';
import { memoryStore, type Commit, type Writer } from '../../src/kernel/repo';
import { SHORTFALLS_FILE } from '../../src/kernel/shortfalls';
import { playerFiles, publicFiles } from '../../src/session/files';

// What a task of the Council writes stays in its lanes (T771, ADR-0417): V-064. Rule 8f said that a commit of the Council changes only
// what `councilMayWrite` admits; now a write the kernel says is of a task goes only where the census says that task writes (`writes`).

const boot = () => Kernel.boot({ files: bundledFiles, store: memoryStore(), ai: new MockAiModels() });
const refusals = (k: Kernel) => k.feed().filter((e) => e.kind === 'scarta' && e.text.includes('non scrive qui'));
/** The commit of generated content, as the kernel makes it after the writes of a task. */
const commitContent = (k: Kernel, message: string, task: string): Commit => (k as unknown as { commitContent(m: string, t: string, a: string): Commit }).commitContent(message, task, 'narrator');

describe('i percorsi dei compiti del Concilio', () => {
  it('V-064 una scrittura detta di un compito non avviene fuori dai suoi percorsi, e il commit di quel compito non la porta', async () => {
    const k = await boot();
    const core = 'modules/core.effects/logic.lua';
    const before = k.repo.working[core];
    // A trade's program belongs in `modules/job.*`: never in a module of the seed, never in the bible.
    expect(k.repo.write(core, 'return {}', 'job.program')).toBe(false);
    expect(k.repo.write('world/bible.json', '{}', 'job.program')).toBe(false);
    expect(k.repo.write('modules/sys.needs/manifest.json', '{}', 'job.program')).toBe(false);
    expect(k.repo.working[core]).toBe(before);
    // Where it belongs it is written, and its commit brings that and nothing of the rest.
    const own = 'modules/job.prova/manifest.json';
    expect(k.repo.write(own, JSON.stringify({ id: 'job.prova', name: 'Prova', kind: 'data', jobs: [] }), 'job.program')).toBe(true);
    const c = commitContent(k, 'mestiere: prova', 'job.program');
    expect(c.files[own]).toBeDefined();
    expect(c.files[core]).toBe(before);
    expect(c.files['world/bible.json']).toBe(bundledFiles['world/bible.json']);
    expect(refusals(k).map((e) => e.text)).toEqual([`«job.program» non scrive qui: ${core}`, '«job.program» non scrive qui: world/bible.json', '«job.program» non scrive qui: modules/sys.needs/manifest.json']);
  });

  it('V-064 ciò che era in sospeso non è toccato: i dati del kernel viaggiano col commit che passa', async () => {
    const k = await boot();
    // A register the kernel keeps by itself, written without a task, waits for the next commit as it always did.
    const people = JSON.stringify({ people: [], reserve: [] }) + '\n';
    k.repo.write('world/people.json', people);
    expect(k.repo.write('modules/core.carpet/logic.lua', 'return {}', 'plot.weave')).toBe(false);
    const c = commitContent(k, 'trama: prova', 'plot.weave');
    expect(c.files['world/people.json']).toBe(people);
    expect(c.files['modules/core.carpet/logic.lua']).toBe(bundledFiles['modules/core.carpet/logic.lua']);
  });

  it('V-064 un file fatto da più risposte vuole che ognuna possa scriverci', async () => {
    const k = await boot();
    const manifest = 'modules/npc.prova/manifest.json';
    expect(k.repo.write(manifest, '{}', ['forge.concept', 'forge.physics', 'forge.code'])).toBe(true);
    expect(k.repo.write(manifest, '{"x":1}', ['forge.concept', 'job.program'])).toBe(false);
    expect(k.repo.working[manifest]).toBe('{}');
    expect(refusals(k).at(-1)?.text).toBe(`«job.program» non scrive qui: ${manifest}`);
  });

  it('V-064 un compito che il censimento non nomina non scrive da nessuna parte, e una cancellazione è una scrittura', async () => {
    const k = await boot();
    expect(k.repo.write('world/bible.json', '{}', 'un.compito.inventato')).toBe(false);
    expect(k.repo.write('modules/job.clerk/manifest.json', null, 'un.compito.inventato')).toBe(false);
    expect(k.repo.working['modules/job.clerk/manifest.json']).toBe(bundledFiles['modules/job.clerk/manifest.json']);
    // A task whose answer goes to a client, to the memory of the kernel or into what another writes has no lane.
    for (const c of CENSUS.filter((x) => !x.writes.length)) expect(k.repo.write('world/bible.json', '{}', c.compito), c.compito).toBe(false);
    expect(taskMayWrite('__proto__', 'world/bible.json')).toBe(false);
    expect(taskMayWrite('constructor', 'world/bible.json')).toBe(false);
  });

  it('V-064 nessun percorso esce da ciò che il Concilio può cambiare, comunque sia scritto', () => {
    const everyTask = CENSUS.map((c) => c.compito);
    const outside = ['universe.json', 'seed.json', 'prompts/agents/engineer.md', 'prompts/agents/narrator.md', '.git/config', 'altro/x.json', ''];
    const disguised = [
      'modules/job.x/../core.effects/logic.lua',
      'modules/job.x/../../universe.json',
      'modules/job.x\\..\\core.effects\\logic.lua',
      'modules/job.x/manifest.json::$DATA',
      'modules/job.x/manifest.json.',
      'modules/job.x/nul',
      'modules/job.x /manifest.json',
      'modules//job.x/manifest.json',
      '/modules/job.x/manifest.json',
      'modules/job.x/',
    ];
    for (const t of everyTask) for (const p of [...outside, ...disguised]) expect(taskMayWrite(t, p), `${t} → ${p}`).toBe(false);
    for (const c of CENSUS) for (const lane of c.writes) expect(lane.startsWith('modules/') || lane.startsWith('models/') || lane.startsWith('world/'), `${c.compito}: ${lane}`).toBe(true);
    // A lane is read as it is written: a family is not another one, in any letter case, and a star stays inside its segment.
    expect(inLane('modules/job.*/manifest.json', 'modules/job.fabbro/manifest.json')).toBe(true);
    expect(inLane('modules/job.*/manifest.json', 'modules/JOB.fabbro/manifest.json')).toBe(false);
    expect(inLane('modules/job.*/manifest.json', 'modules/jobs.fabbro/manifest.json')).toBe(false);
    expect(inLane('modules/job.*/manifest.json', 'modules/job.fabbro/logic.lua')).toBe(false);
    expect(inLane('modules/job.*/manifest.json', 'modules/job.a/b/manifest.json')).toBe(false);
    expect(inLane('modules/npc.*/**', 'modules/npc.fabbro/logic.lua')).toBe(true);
    expect(inLane('modules/npc.*/**', 'modules/npc.fabbro')).toBe(false);
    expect(inLane('modules/npc.*/**', 'modules/core.effects/npc.x/logic.lua')).toBe(false);
    expect(inLane('models/*.xml', 'models/pino.xml')).toBe(true);
    expect(inLane('models/*.xml', 'models/index.json')).toBe(false);
    expect(inLane('models/*.xml', 'models/a/b.xml')).toBe(false);
    expect(inLanes(['world/**'], 'universe.json')).toBe(false);
    expect(inLanes(['**'], 'universe.json')).toBe(false);
    expect(councilMayWrite('modules/job.x/manifest.json')).toBe(true);
  });

  it('V-064 il rifiuto resta nel registro del Concilio e nelle mancanze, mai in ciò che esce a un client', async () => {
    const k = await boot();
    expect(k.repo.write('modules/core.items/logic.lua', 'return {}', 'forge.code')).toBe(false);
    expect(k.shortfalls.list().some((s) => s.task === 'forge.code' && s.outcome === 'invalid' && s.request === 'modules/core.items/logic.lua')).toBe(true);
    k.repo.commit('il kernel salva', 'kernel');
    const kept = k.repo.working[SHORTFALLS_FILE];
    expect(kept).toContain('modules/core.items/logic.lua');
    expect(playerFiles(k.repo.working)[SHORTFALLS_FILE]).toBeUndefined();
    expect(publicFiles(k.repo.working)[SHORTFALLS_FILE]).toBeUndefined();
  });

  it('V-064 una Genesi coi modelli locali resta verde: ogni scrittura detta di un compito è accettata, nei suoi percorsi', async () => {
    const k = await boot();
    const said: Array<{ path: string; by: Writer; ok: boolean }> = [];
    const write = k.repo.write.bind(k.repo);
    k.repo.write = (path, content, by) => {
      const ok = write(path, content, by);
      if (by !== undefined) said.push({ path, by, ok });
      return ok;
    };
    expect(await k.runGenesis('un regno di pastori sulle colline')).toBe(true);
    expect(refusals(k)).toEqual([]);
    expect(said.filter((s) => !s.ok)).toEqual([]);
    const tasks = new Set(said.flatMap((s) => (typeof s.by === 'string' ? [s.by] : [...s.by])));
    // What a Genesis always writes: its plan, the things of its cast with their code, the packs, the geography, the people of the world.
    for (const t of ['genesis.bible', 'genesis.style', 'genesis.terrain', 'genesis.layouts', 'genesis.atlas', 'genesis.names', 'forge.concept', 'forge.code', 'content.items']) expect(tasks.has(t), t).toBe(true);
    for (const s of said) for (const t of typeof s.by === 'string' ? [s.by] : s.by) expect(taskMayWrite(t, s.path), `${t} → ${s.path}`).toBe(true);
    // And no content of the new world was written outside a lane: every module the Genesis made is of a family some task writes.
    const made = Object.keys(k.repo.working).filter((p) => p.startsWith('modules/') && k.repo.working[p] !== bundledFiles[p]);
    const lanes = CENSUS.flatMap((c) => c.writes);
    for (const p of made) expect(lanes.some((l) => inLane(l, p)), p).toBe(true);
  }, 240_000);
});
