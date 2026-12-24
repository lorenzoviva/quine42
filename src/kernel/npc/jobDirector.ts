// The Narrator writes the programs of the trades (T245g, ADR-0339; docs/design/comportamento-npc.md 1.2, 10.3.4): an individual whose trade
// has no program puts the trade in a queue; one at a time, at the pace of the knob `lives`, the Narrator writes its day once for the whole
// universe (`job.program`), or says it is another name of a program that exists. The kernel checks it as the seed's are checked
// (`validateJobProgram`, rule 2), sends back what does not hold once, reads the fourth wall in what it says (rule 0), and writes a `data`
// module of its own (rule 5). Until the program is there, or when the knob does not let the call through, the individual lives as before.
// Part of `npc/`: the world comes in through the port.

import { writeJobProgram, type JobProgramContext } from '../agents/minds';
import { COMUNE } from '../cards';
import { stretch } from '../coefficients';
import { slug } from '../graph';
import { SEED_SOCIETY } from '../societydata';
import type { NpcHost } from './host';
import { jobProgramText, matchJob, normalTrade, readJobAlias, validateJobProgram, type JobProgram } from './jobs';
import { readPeopleView } from './society';
import type { Trades } from './trades';

/** The task, its module's origin, the pace and the ceilings. */
export const JOB_TASK = 'job.program';
/** Seconds of the world between two programs at the knob's 1: twenty an hour at most (the design's «Teatro»), ten at 0,5. */
export const JOB_GAP = 180;
/** The programs the Narrator writes in the life of a universe (the design's forty trades), and the trades waiting at once. */
export const MAX_WRITTEN_JOBS = 40;
export const JOB_QUEUE = 8;

export class JobDirector {
  constructor(
    private readonly host: NpcHost,
    private readonly trades: Trades,
  ) {}

  /** The trades waiting, as the people say them (normalised), the oldest first. */
  private readonly queue: string[] = [];
  /** The trades already asked this session, whatever came of them: a trade the Narrator could not write is not asked again until the next. */
  private readonly asked = new Set<string>();
  private busy = false;
  private nextAt = 0;

  private writtenCache?: { files: unknown; n: number };

  /** How many programs the Narrator wrote in this universe (its modules say so), counted again only when the files change. */
  written(): number {
    const files = this.host.files();
    if (this.writtenCache?.files !== files) this.writtenCache = { files, n: [...this.host.modules.values()].filter((m) => m.manifest.origin === JOB_TASK).length };
    return this.writtenCache.n;
  }

  /** Why no program is asked now, or undefined. */
  blocked(): string | undefined {
    if (this.host.mirror) return 'uno specchio non scrive';
    if (this.host.offline || this.host.localModelsAbroad) return 'i modelli sono locali';
    if (this.host.generationHeld || this.host.paused) return 'la generazione è ferma';
    if (this.host.coefficients().lives <= 0) return 'Cronaca: solo i programmi del seme';
    if (this.written() >= MAX_WRITTEN_JOBS) return `il Narratore ha già scritto ${MAX_WRITTEN_JOBS} mestieri`;
    return undefined;
  }

  /** An individual's trade has no program: it waits its turn (once a session, never past the queue). */
  want(trade: string | undefined): void {
    const soc = this.host.society?.() ?? SEED_SOCIETY;
    const t = trade ? normalTrade(trade, soc) : '';
    if (!t || t.length > 60 || this.asked.has(t) || this.queue.includes(t) || this.queue.length >= JOB_QUEUE) return;
    if (this.blocked()) return;
    this.queue.push(t);
  }

  /** Once a second: the next trade, when its pace has come and nothing else is being written. */
  tick(): void {
    if (this.busy || !this.queue.length || this.host.time < this.nextAt || this.blocked()) return;
    const soc = this.host.society?.() ?? SEED_SOCIETY;
    const trade = this.queue.shift()!;
    // Another program may have come meanwhile (an alias, a trade of the seed): nothing to write.
    if (matchJob(trade, this.trades.jobPrograms(), soc)) return;
    this.asked.add(trade);
    this.busy = true;
    this.nextAt = this.host.time + stretch(JOB_GAP, this.host.coefficients().lives);
    void this.write(trade).finally(() => (this.busy = false));
  }

  /** What the Narrator knows: who has the trade, the terrains, the items, the tags, the programs that exist. */
  private context(trade: string): JobProgramContext {
    const soc = this.host.society?.() ?? SEED_SOCIETY;
    const people = readPeopleView(this.host.files(), soc).people.filter((p) => normalTrade(p.job ?? '', soc) === trade).slice(0, 3);
    const tags = new Set([...this.host.modules.values()].filter((m) => m.manifest.kind !== 'data').flatMap((m) => m.manifest.tags ?? []));
    return {
      trade,
      who: people.map((p) => `${p.name}${p.story ? `: ${p.story.slice(0, 160)}` : ''}`),
      terrains: Object.entries(this.host.palette).filter(([, t]) => (t.layer ?? 'ground') !== 'stratum').slice(0, 60).map(([c, t]) => `${c} — ${t.name}`),
      items: [...this.host.content.items.values()].slice(0, 120).map((i) => `${i.id} — ${i.name}`),
      tags: [...tags].slice(0, 60),
      programs: this.trades.jobPrograms().map((p) => `${p.id} — ${p.names.slice(0, 6).join(', ')}`),
    };
  }

  /**
   * Writes a trade's program: the Narrator's answer checked, sent back once with the reasons, then written as a module of its own and
   * committed as content of the Narrator, paid by everyone (`comune`: the world does it by itself, rule 8i). What still does not hold is a
   * shortfall. The program, or the program it is another name of; undefined when nothing came.
   */
  async write(trade: string): Promise<JobProgram | undefined> {
    const world = { codes: new Set(Object.keys(this.host.palette)), items: new Set(this.host.content.items.keys()) };
    const ctx = this.context(trade);
    const programs = this.trades.jobPrograms();
    const lacking = (outcome: 'invalid' | 'error', reason: string) => this.host.noteShortfall({ request: `il mestiere «${trade}»`, who: COMUNE, agent: 'narrator', task: JOB_TASK, outcome, reason });
    let feedback = '';
    for (let attempt = 0; attempt < 2; attempt++) {
      let raw: unknown;
      try {
        raw = await writeJobProgram(this.host.council, ctx, feedback, COMUNE);
      } catch (e) {
        this.host.council.say('narrator', 'errore', `il mestiere «${trade}»: ${(e as Error).message}`, undefined, JOB_TASK);
        lacking('error', (e as Error).message);
        return undefined;
      }
      const soc = this.host.society?.() ?? SEED_SOCIETY;
      // Another name of a program that exists: its words join that program, in a module of their own.
      const alias = readJobAlias(raw);
      const same = alias && programs.find((p) => p.id === alias.same_as);
      if (same) {
        const names = [...new Set([trade, ...alias.names.map((n) => normalTrade(n, soc))].filter(Boolean))];
        this.writeModule(`${same.id}-${slug(trade)}`.slice(0, 48), trade, { id: `${same.id}-${slug(trade)}`.slice(0, 40), names, same_as: same.id });
        this.host.council.say('narrator', 'propone', `«${trade}» è un altro nome di «${same.names[0] ?? same.id}»: la stessa giornata`, undefined, JOB_TASK);
        return this.trades.jobPrograms().find((p) => p.id === same.id);
      }
      const { program, errors } = validateJobProgram(raw, world);
      const problems = [...errors];
      if (alias && !same) problems.push(`«${alias.same_as}» non è un programma che esiste`);
      if (program) {
        const wall = await this.host.council.fourthWall(jobProgramText(program), COMUNE);
        if (wall) problems.push(`ciò che dicono rompe la quarta parete (${wall}): dentro il mondo nessuno sa di essere in un gioco`);
      }
      if (!program || problems.length) {
        feedback = `il programma di «${trade}» non torna: ${problems.slice(0, 8).join('; ')}.`;
        this.host.council.say('kernel', 'scarta', feedback, 'narrator', JOB_TASK);
        continue;
      }
      // The trade that asked always takes it; the id is its own (a clash with a program that exists takes a number).
      program.names = [...new Set([trade, ...program.names])].slice(0, 16);
      let id = program.id;
      for (let n = 2; programs.some((p) => p.id === id) || this.host.modules.has(`job.${id}`); n++) id = `${program.id}-${n}`;
      program.id = id;
      this.writeModule(id, trade, program);
      this.host.council.say('narrator', 'propone', `la giornata di «${trade}»: ${(['morning', 'day', 'evening', 'night'] as const).map((f) => program.day[f].map((t) => t.does).join(' ') || '—').join(' · ')}`, undefined, JOB_TASK);
      return this.trades.jobPrograms().find((p) => p.id === id);
    }
    lacking('invalid', feedback);
    return undefined;
  }

  /** The module of a program (or of another name of one): assembled by the kernel (rule 5), written, read at once and committed. */
  private writeModule(id: string, trade: string, entry: object): void {
    const moduleId = `job.${id}`;
    const manifest = {
      id: moduleId,
      name: `Il mestiere: ${trade}`,
      kind: 'data',
      version: '0.1.0',
      description: `La giornata di chi fa ${trade}, scritta dal Narratore.`,
      origin: JOB_TASK,
      jobs: [entry],
    };
    this.host.write(`modules/${moduleId}/manifest.json`, JSON.stringify(manifest, null, 2) + '\n', JOB_TASK);
    this.host.applyWorking();
    this.host.commitContent(`mestiere: ${trade}`, JOB_TASK, 'narrator', COMUNE);
  }
}
