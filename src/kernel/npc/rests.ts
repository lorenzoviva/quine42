// How the people rest (T832, ADR-0450). Who slept stood beside their bed, tipped over like a plank, and who dined, read or chatted did it on their feet with a
// free chair a step away. Now who sleeps lies on the mattress of their bed (on the floor where they have none, turned where there is room; an animal curls up
// there), and who eats, reads or chats sits down if somebody's seat is free beside them. Where the seats are, and that one is of one body, the kernel says
// (`NpcHost.takeSeat`); here only who wants to be how, once a second, from what they are at (`activity`): the same for who has a trade with a program (`sys.work`)
// and for who lives the day of their card. Only who was put down here is got up here: a module of the world may seat them too. Part of `npc/`.

import type { Id } from '../ecs';
import type { NpcHost } from './host';
import type { Activity } from './society';

/** What one does seated, where a seat is beside. */
export const SEATED: ReadonlySet<Activity> = new Set(['eat', 'read', 'chat']);

/** How far from where one stands a free seat is beside one (tiles). */
const BESIDE = 1.7;
/** How long who found no place does not look for another (ticks, a multiple of the society's second). */
const AGAIN = 240;
/** How many seats are tried at a look: the nearest may be behind a wall. */
const TRIES = 3;

export class Rests {
  constructor(
    private readonly host: NpcHost,
    private readonly animal: (id: Id) => boolean,
    /** The bed one has at home, if any (`Places.bedOf`). */
    private readonly bedOf: (id: Id) => Id | undefined,
  ) {}

  private readonly down = new Set<Id>();
  /** Who found no place, for what, and until when they do not look again (ticks). */
  private readonly waits = new Map<Id, { want: 'sit' | 'lie'; until: number }>();

  /** Nobody is down any more: the world was read again. */
  reset(): void {
    this.down.clear();
    this.waits.clear();
  }

  /** The look of the second at one of the people: down where they rest, up when they do something else. */
  look(id: Id): void {
    const { ecs, ticks } = this.host;
    const held = ecs.get(id, 'carrier');
    // On what carries them (a beast, a cart) they are as it holds them.
    if (held && !held.seat) return void this.down.delete(id);
    const at = ecs.get(id, 'activity') as { kind?: Activity; still?: boolean } | undefined;
    const want = !at?.still ? undefined : at.kind === 'sleep' ? 'lie' : at.kind && SEATED.has(at.kind) ? 'sit' : undefined;
    const now: string | undefined = ecs.get(id, 'posture')?.kind;
    if (!want) {
      this.waits.delete(id);
      if (this.down.delete(id) && now) this.host.standUp?.(id);
      return;
    }
    if (now === want) return;
    // From the bed to the breakfast table: up first, and at the next beat their chair. Who somebody else put down stays as they are.
    if (now) return void (this.down.delete(id) && this.host.standUp?.(id));
    const wait = this.waits.get(id);
    if (wait && wait.want === want && wait.until > ticks) return;
    if (want === 'lie' ? this.lie(id) : this.sit(id)) this.down.add(id), this.waits.delete(id);
    else this.waits.set(id, { want, until: ticks + AGAIN });
    if (this.waits.size > 400) for (const [e, w] of this.waits) if (w.until <= ticks) this.waits.delete(e);
  }

  /** On their bed, if it has room; else on the floor where they are. */
  private lie(id: Id): boolean {
    const bed = this.animal(id) ? undefined : this.bedOf(id);
    if (bed !== undefined && this.host.ecs.alive.has(bed) && this.host.takeSeat && this.host.takeSeat(id, bed, 'lie') === undefined) return true;
    return !!this.host.restHere && this.host.restHere(id, 'lie') === undefined;
  }

  /** On the nearest free seat beside them; an animal goes on standing. */
  private sit(id: Id): boolean {
    const p = this.host.ecs.get(id, 'pos');
    if (this.animal(id) || !this.host.seatsNear || !this.host.takeSeat) return false;
    const z = Number.isFinite(p.z) ? p.z : this.host.floorAt(p.x, p.y);
    return this.host.seatsNear(p.x, p.y, z, BESIDE, 'sit').slice(0, TRIES).some((s) => this.host.takeSeat!(id, s.id, 'sit', s.seat.n) === undefined);
  }
}
