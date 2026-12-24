// The long lives of the people at work (T245i, ADR-0343; docs/design/comportamento-npc.md, section 8): the kernel's calendar lives a day at a
// time (`calendarDay`: at most one event a day in the universe, with no call), carries the event out on the registry and in the loaded world
// (a body that dies or moves away leaves it, a newborn is awaited where the mother lives, a new trade is worked the next phase), writes a line
// in the chronicle of whoever it touches and, when the knob `lives` lets it, has the Narrator tell it (`npc.life`). An individual a wanderer
// meets, with three new lines of chronicle, thinks them over now and then (`npc.reflect`): the story folds them in, an opinion or a trait
// may move a little, within what `settleReflection` holds. Paid by everyone (`comune`, ADR-0113); at `lives` 0 nothing is asked of the models.
// Part of `npc/`: the world comes in through the port.

import type { Id } from '../ecs';
import { npcLife, npcReflect, type ReflectContext } from '../agents/minds';
import { wordsOf } from '../agents/council';
import { COMUNE } from '../cards';
import { stretch } from '../coefficients';
import { hashStr } from '../rng';
import { SEED_SOCIETY } from '../societydata';
import type { NpcHost } from './host';
import { applyLifeEvent, calendarDay, chronicleLine, colleaguesOf, LIFE_FILE, lifeWeight, markLife, neighboursOf, readLife, settleReflection, writeLife, type LifeEvent, type LifeState } from './life';
import { readPlots } from './plots';
import type { People } from './people';
import { addChronicle, alive, memorySummary, newLines, readPeople, remember, repairSociety, traitsOf, traitWords, type Individual } from './society';
import type { Trades } from './trades';
import type { Worksites } from './worksites';

/** A wanderer this near sees an individual: nothing of their life happens to them now (it happens at the change of the day, unseen). */
export const LIFE_SIGHT = 16;
/** Seconds of the world between two reflections, in all the world; one at a time. */
export const REFLECT_GAP = 30;
/** Days the calendar catches up in a tick, at most (the clock stops with the world: a jump is a bench or a console). */
const CATCH_UP = 1;

export class Lifetimes {
  constructor(
    private readonly host: NpcHost,
    private readonly people: People,
    private readonly trades: Trades,
    private readonly worksites: Worksites,
  ) {}

  /** The day the calendar starts from when the universe has no `world/life.json` yet: the day it was first seen. */
  private firstDay?: number;
  private reflecting = false;
  private nextReflect = 0;
  /** How many events and reflections, for the tests and the bench. */
  readonly counts = { events: 0, told: 0, reflections: 0, refused: 0 };

  /** The files were read again (a rollback, another universe): the calendar starts again from what they say. */
  reset(): void {
    this.firstDay = undefined;
  }

  /** Why no model is asked for the lives now, or undefined. */
  blocked(): string | undefined {
    if (this.host.mirror) return 'uno specchio non scrive';
    if (this.host.offline || this.host.localModelsAbroad) return 'i modelli sono locali';
    if (this.host.generationHeld || this.host.paused) return 'la generazione è ferma';
    if ((this.host.coefficients().lives ?? 0) <= 0) return 'Cronaca: le vite si scrivono senza chiamate';
    return undefined;
  }

  /** Once a second: the day the calendar has not lived yet, and a reflection when one is due. */
  tick(): void {
    if (this.host.mirror || this.host.paused || this.host.localModelsAbroad || this.host.generationHeld) return;
    this.liveDays(CATCH_UP);
    this.reflectTick();
  }

  private state(): LifeState | undefined {
    return readLife(this.host.files()[LIFE_FILE]);
  }

  /**
   * The days of the world the calendar has not lived, up to today, at most `cap`: the events. A universe with no calendar yet starts from the
   * day it is first seen (nothing of before is lived again); `force` lives today at once (a world made older by the console or a bench).
   */
  liveDays(cap = Infinity, force = false): LifeEvent[] {
    const today = this.host.day();
    const s = this.state();
    if (!s && this.firstDay === undefined) this.firstDay = force ? today - 1 : today;
    const last = s?.day ?? this.firstDay!;
    const out: LifeEvent[] = [];
    for (let d = last + 1, n = 0; d <= today && n < cap; d++, n++) {
      const e = this.live(d);
      if (e) out.push(e);
    }
    return out;
  }

  /** A day of the calendar: the marks of the bonds, and the event, carried out. */
  private live(day: number): LifeEvent | undefined {
    const soc = this.host.society?.() ?? SEED_SOCIETY;
    const files = this.host.files();
    const registry = this.people.registry();
    const life: LifeState = this.state() ?? { day: day - 1, since: {}, events: [] };
    const bodies = this.people.bodyOfName();
    const sight = this.host.wanderersInWorld();
    const watched = (name: string) => {
      const id = bodies.get(name);
      const p = id !== undefined ? this.host.ecs.get(id, 'pos') : undefined;
      return !!p && sight.some((w) => Math.hypot(w.x - p.x, w.y - p.y) < LIFE_SIGHT);
    };
    const busy = new Set(readPlots(files).filter((p) => p.state === 'active').flatMap((p) => p.involved ?? []));
    const { since, event } = calendarDay({
      people: registry.people,
      life,
      day,
      seed: this.host.config.seed,
      ventures: this.worksites.venturesNow(),
      programs: this.trades.jobPrograms(),
      watched,
      busy,
      gone: (p) => !!p.origin && this.host.consumed.has(p.origin),
      speciesOf: (p) => this.people.speciesOf(p.kind),
      society: soc,
    });
    const next: LifeState = { day, since: event ? markLife(since, event) : since, events: event ? [...life.events, event] : life.events };
    this.host.write(LIFE_FILE, writeLife(next));
    this.host.keepFile(LIFE_FILE);
    if (event) this.carryOut(event, bodies);
    return event;
  }

  /** An event carried out: the registry, the chronicle and the memories of whoever it touches, the bodies of the loaded world, the tale. */
  private carryOut(e: LifeEvent, bodies: Map<string, Id>): void {
    const soc = this.host.society?.() ?? SEED_SOCIETY;
    this.counts.events++;
    const before = this.people.registry();
    // Who moves to another place leaves the body they had here (their old origin is taken: that place no longer makes them).
    const mover = e.kind === 'move' ? before.people.find((p) => p.name === e.who[0]) : undefined;
    const fixed = repairSociety(applyLifeEvent(before, e, soc), (t) => this.people.speciesOf(t), soc).people;
    const touched = new Set(e.who);
    if (e.kind === 'death') for (const f of before.people.find((p) => p.name === e.who[0])?.family ?? []) if (!f.wanderer) touched.add(f.name);
    const told = this.tells(e);
    for (const p of fixed.people) {
      if (!touched.has(p.name)) continue;
      const weight = e.kind === 'death' && p.name !== e.who[0] ? 3 : lifeWeight(e.kind, soc);
      p.chronicle = addChronicle(p.chronicle, { day: e.day, text: chronicleLine(e, p.name, fixed.people, soc), weight });
      // The memory: the kernel's words, or the Narrator's when it tells it (written when it answers).
      if (!told && alive(p) && !(e.kind === 'birth' && p.name === e.to)) p.memories = remember(p.memories, { when: `giorno ${e.day + 1}`, text: e.text, weight });
    }
    this.people.writeRegistry(fixed);
    if (mover?.origin && !fixed.people.find((p) => p.name === mover.name)?.origin) {
      this.host.consumed.add(mover.origin);
      const id = bodies.get(mover.name);
      if (id !== undefined) this.host.ecs.destroy(id);
    }
    this.people.syncBodies();
    // The newborn, or who moved, comes into a loaded place now (as a declared one does: the plan of the place takes them in).
    if (e.kind === 'birth' || e.kind === 'move') this.host.settleDeclared();
    this.host.log('vita', e.text);
    this.host.council.say('kernel', 'info', `${e.text} (giorno ${e.day + 1}${e.place ? `, ${e.place}` : ''})`, undefined, 'npc.life');
    const commitWorthy = e.kind === 'birth' || e.kind === 'death';
    if (told) void this.tell(e, commitWorthy);
    else if (commitWorthy) this.host.commit(`persone: ${e.text}`);
  }

  /** Whether the Narrator tells this event: the knob lets one through in `lives` (all at 1, half at 0.5), when the models may be asked. */
  private tells(e: LifeEvent): boolean {
    if (this.blocked()) return false;
    const lives = this.host.coefficients().lives ?? 0;
    return hashStr(`${this.host.config.seed}|${e.day}|racconta`) / 0xffffffff < lives;
  }

  /** The Narrator tells an event (`npc.life`): its tale in the calendar, its memory to whoever it touches; the kernel's words if it fails. */
  private async tell(e: LifeEvent, commit: boolean): Promise<void> {
    const soc = this.host.society?.() ?? SEED_SOCIETY;
    const people = this.people.registry().people;
    const seed = this.host.config.seed;
    const who = e.who
      .map((n) => people.find((p) => p.name === n))
      .filter((p): p is Individual => !!p)
      .map((p) => `${p.name}, ${p.job}${traitWords(traitsOf(p, seed), soc) ? ` (${traitWords(traitsOf(p, seed), soc)})` : ''}`);
    let memory = e.text;
    let tale: string | undefined;
    try {
      const r = await npcLife(this.host.council, { kind: e.kind, text: e.text, place: e.place ?? '', who }, COMUNE);
      const wall = await this.host.council.fourthWall(`${r.tale}\n${r.memory}`, COMUNE);
      if (wall || !r.tale) this.host.council.say('kernel', 'scarta', `il racconto di «${e.text}» ${wall ? `rompe la quarta parete (${wall})` : 'è vuoto'}: vale il testo del calendario`, 'narrator', 'npc.life');
      else {
        tale = r.tale;
        if (r.memory) memory = r.memory;
        this.counts.told++;
      }
    } catch (err) {
      this.host.council.say('narrator', 'errore', `il racconto di «${e.text}»: ${(err as Error).message}`, undefined, 'npc.life');
    }
    const registry = readPeople(this.host.files(), soc);
    const touched = new Set(e.who);
    if (e.kind === 'death') for (const f of registry.people.find((p) => p.name === e.who[0])?.family ?? []) if (!f.wanderer) touched.add(f.name);
    for (const p of registry.people) if (touched.has(p.name) && alive(p) && !(e.kind === 'birth' && p.name === e.to)) p.memories = remember(p.memories, { when: `giorno ${e.day + 1}`, text: memory, weight: lifeWeight(e.kind, soc) });
    this.people.writeRegistry(registry, tale ? 'npc.life' : undefined);
    if (tale) {
      const s = this.state();
      if (s) {
        const i = s.events.findIndex((x) => x.day === e.day && x.kind === e.kind && x.who.join('|') === e.who.join('|'));
        if (i >= 0) s.events[i] = { ...s.events[i], tale };
        this.host.write(LIFE_FILE, writeLife(s), 'npc.life');
        this.host.keepFile(LIFE_FILE);
      }
      this.host.council.say('narrator', 'propone', tale, undefined, 'npc.life');
    }
    if (commit) {
      if (tale) this.host.commitContent(`persone: ${e.text}`, 'npc.life', 'narrator', COMUNE);
      else this.host.commit(`persone: ${e.text}`);
    }
  }

  // --- The reflections --------------------------------------------------------------------------

  /** One at a time and one every `REFLECT_GAP` seconds: the individual in the loaded world with most new lines, whose turn has come. */
  private reflectTick(): void {
    if (this.reflecting || this.host.time < this.nextReflect || this.blocked()) return;
    const due = this.due();
    if (!due) return;
    this.nextReflect = this.host.time + REFLECT_GAP;
    this.reflecting = true;
    void this.reflect(due).finally(() => (this.reflecting = false));
  }

  /** A person, not an animal: only a person reflects. */
  private person(p: Individual): boolean {
    return (this.people.speciesOf(p.kind) ?? p.species ?? 'person') === 'person';
  }

  /** Who may reflect now: a person alive, met (their body walks the loaded world), new lines, their days past. */
  due(): string | undefined {
    const soc = this.host.society?.() ?? SEED_SOCIETY;
    const every = stretch(soc.life.reflect.days, this.host.coefficients().lives ?? 0);
    if (!Number.isFinite(every)) return undefined;
    const day = this.host.day();
    const bodies = this.people.bodyOfName();
    const ready = this.people
      .registry()
      .people.filter((p) => alive(p) && this.person(p) && bodies.has(p.name) && newLines(p).length >= soc.life.reflect.lines && (p.reflected === undefined || day - p.reflected >= every))
      .sort((a, b) => newLines(b).length - newLines(a).length);
    return ready[0]?.name;
  }

  /**
   * An individual reflects (`npc.reflect`): the Narrator's answer held by `settleReflection`, checked against the bonds of the registry and
   * the fourth wall, sent back once with the reasons; then written in the registry (their sheet is written again at the next line: its
   * fingerprint has changed) and committed as content of the Narrator, paid by everyone. What changed, or undefined.
   */
  async reflect(name: string): Promise<{ changes: string[] } | undefined> {
    const soc = this.host.society?.() ?? SEED_SOCIETY;
    const seed = this.host.config.seed;
    const people = this.people.registry().people;
    const p = people.find((x) => x.name === name);
    if (!p || !alive(p) || !this.person(p)) return undefined;
    const axes = traitsOf(p, seed);
    const ctx: ReflectContext = {
      name: p.name,
      job: p.job,
      persona: p.persona ?? '',
      story: p.story ?? '',
      traits: traitWords(axes, soc),
      axes,
      opinions: (p.opinions ?? []).map((o) => ({ ...o })),
      lines: newLines(p).map((l) => `giorno ${l.day + 1}: ${l.text}`),
      // The memories of the world, never those with a wanderer (rule 9: what a wanderer said goes nowhere else).
      memories: memorySummary(p.memories?.filter((m) => !m.wanderer), 8),
      bonds: p.family.filter((f) => !f.wanderer).map((f) => `${f.bond} di ${f.name}`),
      neighbours: neighboursOf(people, p.name).slice(0, 8),
      colleagues: colleaguesOf(people, p.name, this.worksites.venturesNow(), soc).slice(0, 6),
    };
    let feedback = '';
    for (let attempt = 0; attempt < 2; attempt++) {
      let raw: unknown;
      try {
        raw = await npcReflect(this.host.council, ctx, feedback, COMUNE);
      } catch (e) {
        this.host.council.say('narrator', 'errore', `la riflessione di ${name}: ${(e as Error).message}`, undefined, 'npc.reflect');
        return undefined;
      }
      const now = this.people.registry();
      const current = now.people.find((x) => x.name === name);
      if (!current || !alive(current)) return undefined;
      const settled = settleReflection(current, raw, { seed, people: now.people, day: this.host.day(), words: wordsOf(this.host.files()), society: soc });
      const problems = [...settled.problems];
      if (settled.individual && !problems.length) {
        const wall = await this.host.council.fourthWall([settled.individual.story ?? '', ...(settled.individual.opinions ?? []).map((o) => o.text)].join('\n'), COMUNE);
        if (wall) problems.push(`rompe la quarta parete (${wall})`);
      }
      if (!settled.individual || problems.length) {
        feedback = `la riflessione di ${name} non torna: ${problems.slice(0, 6).join('; ')}.`;
        this.counts.refused++;
        this.host.council.say('kernel', 'scarta', feedback, 'narrator', 'npc.reflect');
        continue;
      }
      const latest = readPeople(this.host.files(), soc);
      const i = latest.people.findIndex((x) => x.name === name);
      if (i < 0) return undefined;
      // What came meanwhile (a line, a memory) stays: the reflection writes only what it may change.
      const { story, opinions, traits, reflected } = settled.individual;
      const kept = latest.people[i];
      const key = (l: { day: number; text: string }) => `${l.day}|${l.text}`;
      const folded = new Set((current.chronicle ?? []).map(key));
      const stays = new Set((settled.individual.chronicle ?? []).map(key));
      const chronicle = (kept.chronicle ?? []).filter((l) => stays.has(key(l)) || !folded.has(key(l)));
      latest.people[i] = { ...kept, ...(story ? { story } : {}), ...(traits ? { traits } : {}), reflected, ...(chronicle.length ? { chronicle } : {}) };
      if (opinions?.length) latest.people[i].opinions = opinions;
      else delete latest.people[i].opinions;
      this.people.writeRegistry(latest, 'npc.reflect');
      this.host.commitContent(`riflessione: ${name}`, 'npc.reflect', 'narrator', COMUNE);
      this.counts.reflections++;
      this.host.council.say('narrator', 'info', `${name} ci ha pensato su: ${settled.changes.slice(0, 4).join('; ') || 'niente di nuovo'}`, undefined, 'npc.reflect');
      return { changes: settled.changes };
    }
    this.host.noteShortfall({ request: `la riflessione di ${name}`, who: COMUNE, agent: 'narrator', task: 'npc.reflect', outcome: 'invalid', reason: feedback });
    return undefined;
  }
}
