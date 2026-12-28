// The director of the library (T666, ADR-0350; docs/design/mondo-dalla-libreria.md § 11.1): a director as those of the models, the interiors and
// the trades. Every few seconds it measures what the library lacks (`libraryDeficits`, pure, on the state the kernel measures) and asks the
// Council one thing at a time, in the order of `orderDeficits`: the promises, then what is nearest a wanderer, then the rest. It works only when
// somebody pays for the world (`comune`, rule 8i), within «Contenuti nuovi all'ora» times the knob of the new places (ADR-0133, ADR-0247: fixed
// in the lobby), never while the world is held or paused, never without the Council (`Council.absent`, ADR-0349: the local models over a
// world not theirs, a universe read only, a knob at zero); it never stops the game: what does not come is a shortfall (ADR-0130), and the
// world stays as it was. The deferred generation (`npm run genera`) uses it without the ceiling, over the whole world (`deficits(Infinity)`).

import { COMUNE } from './cards';
import { contentsCeiling, LIBRARY_NEAR, LIBRARY_TASKS, libraryDeficits, orderDeficits, type Deficit } from './library';
import { StructureHour } from './reuse';
import type { Kernel } from './kernel';

/** The rhythms of before (T666): a kind, a pack, a session, each with its own cap a session. */
const RHYTHMS: ReadonlySet<string> = new Set(['cast', 'things', 'items', 'session']);

export class LibraryDirector {
  private busy = false;
  /** What did not come this session: not asked again until the next (a land whose names keep failing does not take the whole hour). */
  private readonly skip = new Set<string>();
  /** The contents asked in the hour of the world (the window of the structures' ceiling, ADR-0247). */
  readonly hour = new StructureHour();
  /** Contents asked this session, and those that entered the library. */
  asked = 0;
  written = 0;

  constructor(private readonly k: Kernel) {}

  /** Whether a content is being written now. */
  get working(): boolean {
    return this.busy;
  }

  /** The deferred generation (ADR-0143): no ceiling, the whole world. */
  private get deferred(): boolean {
    return this.k.deferred;
  }

  /**
   * The contents the enrichment may ask an hour now: the lobby's ceiling times the knob of the new places; none for a ceiling at 0. In a world
   * the master slowed (`slow`, ADR-0196) half of it (T668: the places cost nothing, what the pace slows is this).
   */
  ceiling(): number {
    const most = contentsCeiling(this.k.newContentsPerHour(), this.k.coefficients().chunks, this.deferred);
    return Number.isFinite(most) && most > 1 && this.k.worldPace().mode === 'slow' ? Math.max(1, Math.floor(most / 2)) : most;
  }

  /** Why the director asks nothing now, or undefined. */
  blocked(): string | undefined {
    const k = this.k;
    if (k.mirror) return 'uno specchio non scrive la libreria: la scrive il suo server';
    if (k.ai.name === 'offline' || k.localModelsAbroad()) return 'i modelli sono locali: la libreria non cresce da sé';
    if (k.readOnly() !== undefined) return 'l’universo si legge soltanto';
    if (k.generationHeld || k.paceHeld()) return 'il mondo è fermo';
    if (k.coefficients().chunks <= 0) return 'il master ha fermato l’arricchimento («Luoghi nuovi» a zero)';
    if (k.council.hasCredits && !k.council.hasCredits(COMUNE)) return 'nessuno paga per il mondo';
    if (this.ceiling() <= 0) return '«Contenuti nuovi all’ora» è a zero';
    return undefined;
  }

  /** Whether the hour of the world has no room left. */
  overHour(): boolean {
    return this.hour.count(this.k.time) >= this.ceiling();
  }

  /** What the library lacks now, in the order it is asked: near the wanderers while one plays, the whole world for the deferred generation. */
  deficits(near?: number): Deficit[] {
    return orderDeficits(libraryDeficits(this.k.libraryState(), near ?? (this.deferred ? Infinity : LIBRARY_NEAR)));
  }

  /** Whether a deficit can be written now: a writer for its genre, the Council there for its task, its own caps; never one that failed this session. */
  askable(d: Deficit): boolean {
    if (this.skip.has(d.key)) return false;
    switch (d.genre) {
      // The promises (T667, ADR-0351): what they need, the Council there for it.
      case 'promise':
        return this.k.promiseAskable(d.target);
      case 'structure':
        return this.k.structureAskable();
      case 'openings':
        return this.k.openingAskable();
      // A precinct, a delve (T795): the Council there for it, and room among the new structures of the hour (ADR-0247).
      case 'precincts':
      case 'delves':
        return this.k.groundAskable(d.genre);
      // The great work of a land (T846): the Architect there for it, and the same room.
      case 'works':
        return this.k.workAskable();
      case 'cast':
      case 'rides':
      case 'furniture':
      case 'things':
      case 'items':
      case 'session':
        return this.k.rhythmLeft(d.genre);
      default:
        return !this.k.councilAbsent(LIBRARY_TASKS[d.genre], COMUNE);
    }
  }

  /** The next thing to ask, or undefined; `except` are keys already taken (the deferred generation's steps). */
  next(except: ReadonlySet<string> = new Set(), near?: number): Deficit | undefined {
    return this.deficits(near).find((d) => !except.has(d.key) && this.askable(d));
  }

  /** Called every few seconds: the next content, if idle and within the hour. */
  pump(): void {
    if (this.busy || this.blocked() !== undefined || this.overHour()) return;
    const d = this.next();
    if (d) void this.make(d);
  }

  /** Writes one deficit now (it counts in the hour whatever comes of it). True if something entered the library. */
  async make(d: Deficit): Promise<boolean> {
    this.busy = true;
    this.hour.note(this.k.time);
    this.asked++;
    try {
      const ok = await this.k.enrich(d);
      if (ok) this.written++;
      else this.skip.add(d.key);
      // What was written and still lacks (names of other kinds than a place's, fewer nuclei than wanted) is not asked again this session: the
      // hour does not go on one land. The rhythms of before have their own caps a session.
      if (ok && !RHYTHMS.has(d.genre) && this.deficits(this.deferred ? Infinity : undefined).some((x) => x.key === d.key)) this.skip.add(d.key);
      return ok;
    } catch (e) {
      // A writer notes its own shortfalls; what it did not foresee is one too, and the world goes on.
      this.skip.add(d.key);
      this.k.noteShortfall({ request: `la libreria: ${d.key}`, who: COMUNE, agent: 'kernel', task: d.genre === 'promise' ? 'library.promise' : LIBRARY_TASKS[d.genre], outcome: 'error', reason: (e as Error).message });
      return false;
    } finally {
      this.busy = false;
    }
  }
}
