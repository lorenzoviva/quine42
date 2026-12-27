// What one is doing now (T830): one answer for the label over their head, their lines and the two requests to the models (`npc.reply`, `npc.dialogue`), read
// from what the body does (`activity`: the gesture, still or not), from the way they are on and from the task of their trade, never from the hour. The
// words of their day («dorme ai piedi del letto») are said only while they are at it: before, the label said them of a cat strolling in the street.
// The other words are the world's (`world.society`, `doing`). A mirror, which knows the gesture only, says the gesture. Part of `npc/`.

import type { Id } from '../ecs';
import type { Identity } from '../agents/content';
import { SEED_SOCIETY, type WayId } from '../societydata';
import type { NpcHost } from './host';
import type { JobTask } from './jobs';
import type { Mind } from './model';
import { inferActivity, type Activity, type RoutineStep } from './society';
import type { Walks } from './walks';

export interface Doing {
  /** What they are at; on the way somewhere, `stroll`. */
  activity?: Activity;
  /** Whether they stand at it, visibly (asleep, hoeing), or move. */
  still: boolean;
  /** In the words of the world, in the third person. */
  text: string;
  /** Whether those are the words of their day: they are doing just that. */
  planned: boolean;
}

/** Beyond this from the place of their task (tiles) who works at a trade is not at what their day says there. */
const AT_PLACE = 6;
/** Within this one talks with somebody (tiles), as when two meet. */
const COMPANY = 3;

/** Whether somebody may be seen at a step of their day while they walk about: what says they rest does not go with a walk. */
const onTheMove = (a: Activity) => a === 'stroll' || a === 'patrol' || a === 'graze';

export class Doings {
  constructor(
    private readonly host: NpcHost,
    private readonly walks: Walks,
    /** The step of their day they are at, whatever they do of it. */
    private readonly stepOf: (id: Id, identity: Identity | undefined) => RoutineStep | undefined,
  ) {}

  of(id: Id): Doing {
    const { ecs } = this.host;
    const soc = this.host.society?.() ?? SEED_SOCIETY;
    const words = soc.doing;
    const mode = (ecs.get(id, 'mind') as Partial<Mind> | undefined)?.mode;
    // On what carries them they are aboard; on the seat of a thing (T832: a chair, their bed) they are at what they do there.
    const held = ecs.get(id, 'carrier');
    if (held && (!held.seat || ecs.has(held.by, 'vehicle'))) return { still: true, text: words.aboard, planned: false };
    if (mode === 'follow') return { activity: 'stroll', still: false, text: words.follow, planned: false };
    if (mode === 'stay') return { still: true, text: words.stay, planned: false };
    const at = ecs.get(id, 'activity') as { kind?: Activity; still?: boolean } | undefined;
    const step = this.stepOf(id, ecs.get(id, 'identity'));
    const planned = step && (step.activity ?? inferActivity(step.does, step.where, soc));
    if (at?.still && at.kind) {
      if (step && planned === at.kind && this.atTheirPlace(id, step)) return { activity: at.kind, still: true, text: step.does, planned: true };
      return { activity: at.kind, still: true, text: at.kind === 'chat' && !this.inCompany(id) ? words.alone : words.activities[at.kind], planned: false };
    }
    const way = this.wayOf(id, step, planned);
    if (way) return { activity: 'stroll', still: false, text: words.ways[way], planned: false };
    // Walking about: what their day says, where it is said of who walks («trotta dietro al carro»), and is true of them (not of who found no way).
    const busy = this.taskOf(id)?.does === 'patrol' ? 'patrol' : planned;
    const lost = this.walks.stateOf(id) === 'lost';
    if (step && busy === planned && planned && onTheMove(planned) && !lost && inferActivity(step.does, step.where, soc) !== 'sleep') return { activity: planned, still: false, text: step.does, planned: true };
    const activity = busy === 'patrol' && !lost ? 'patrol' : 'stroll';
    return { activity, still: false, text: words.activities[activity], planned: false };
  }

  /** The task of their trade who has a program is at (`sys.work`). */
  private taskOf(id: Id): JobTask | undefined {
    const job = this.host.ecs.get(id, 'job'), work = this.host.ecs.get(id, 'work');
    return job && work && work.phase === job.phase ? job.tasks?.[(work.step ?? 1) - 1] : undefined;
  }

  /** Where they are going, on a way: undefined for who walks about. */
  private wayOf(id: Id, step: RoutineStep | undefined, planned: Activity | undefined): WayId | undefined {
    const job = this.host.ecs.get(id, 'job');
    if (job) {
      const task = this.taskOf(id);
      if (!task || task.does === 'patrol') return undefined;
      const next = task.does === 'go' ? job.tasks[(this.host.ecs.get(id, 'work')?.step ?? 1)] : task;
      if (next?.does === 'rest' && (next.pose ?? 'sleep') === 'sleep') return 'bed';
      const where: unknown = task.where ?? 'work';
      if (where === 'home' || where === 'square') return where;
      return where === 'spot' ? 'about' : 'work';
    }
    if (this.walks.stateOf(id) !== 'going') return undefined;
    return planned === 'sleep' ? 'bed' : (step?.where ?? 'about');
  }

  /** Whether who stands at a gesture stands where that step of their day is: the walk said so (`npc/walks.ts`); at a trade, near its place. */
  private atTheirPlace(id: Id, step: RoutineStep): boolean {
    const job = this.host.ecs.get(id, 'job');
    if (!job || step.where === 'about') return this.walks.stateOf(id) !== 'lost';
    const to = job[step.where], p = this.host.ecs.get(id, 'pos');
    return !to || !p || Math.hypot(to.x - p.x, to.y - p.y) <= AT_PLACE;
  }

  private inCompany(id: Id): boolean {
    const { ecs } = this.host, p = ecs.get(id, 'pos');
    return !!p && ecs.query('mind', 'pos').some((o) => o !== id && Math.hypot(ecs.get(o, 'pos').x - p.x, ecs.get(o, 'pos').y - p.y) < COMPANY);
  }
}
