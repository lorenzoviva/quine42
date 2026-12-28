// The people talk (T327, ADR-0166): two who meet greet each other with a line of their repertoire (T664), or truly talk when the wanderer can
// hear (`npc.dialogue`); a wanderer talks to one of them (`npc.reply`, the Actor from the sheet when it is on), and what is said becomes
// mood, memories, bonds, things given, quests accepted, and the words said are kept with the memories. Without the Council (T664, ADR-0348)
// nobody calls it: an individual says a line of their own, whole, or makes a gesture. Part of `npc/`.

import type { Id } from '../ecs';
import type { Identity } from '../agents/content';
import { npcDialogue, npcReply, type NpcReply } from '../agents/minds';
import { COMUNE } from '../cards';
import { stretch } from '../coefficients';
import { normName } from '../content';
import { takeFromSlot, type Inventory } from '../inventory';
import { SOLO } from '../wandererIds';
import type { Doings } from './doing';
import type { NpcHost } from './host';
import type { Mind, Relation } from './model';
import type { People } from './people';
import { handsOver, readPlots, secretsOf } from './plots';
import { occasionOf, pickLine } from './reserve';
import { bondWith, memoriesFor, memorySummary } from './society';
import type { Speech } from './speech';
import type { Stories } from './stories';

export class Talk {
  constructor(
    private readonly host: NpcHost,
    private readonly people: People,
    private readonly stories: Stories,
    private readonly speech: Speech,
    private readonly doings: Pick<Doings, 'of'>,
  ) {}

  private greeted = new Map<string, number>();

  private talking = false;

  private lastTalk = -1e9;

  /** How many times each wanderer talked to each individual in this session (T664): the line changes as one keeps talking. */
  private talks = new Map<string, number>();

  /**
   * The line an individual says now without the Council (T664, § 8 point 7): one of their repertoire for the moment (asleep or in the evening at
   * rest, at work at work, else a greeting; now and then a farewell), or one of the words they already said to this wanderer; undefined when
   * they have nothing of their own. The moment is what they are doing (T830), whatever the hour.
   */
  lineOf(id: Id, identity: Pick<Identity, 'name' | 'repertoire'>, wanderer: string, turn: number): string | undefined {
    const said = this.people.individualOf(identity.name)?.said;
    const occasion = occasionOf(this.doings.of(id), turn);
    return pickLine({ name: identity.name, repertoire: identity.repertoire, said, wanderer, occasion, seed: this.host.config.seed, turn: turn + this.host.day() * 7 });
  }

  /** Two who meet greet each other (T664): each a line of their own; who has none, a gesture (nothing said). */
  private greet(a: Id, b: Id, ia: Identity, ib: Identity): void {
    const la = this.lineOf(a, ia, ib.name, 0);
    const lb = this.lineOf(b, ib, ia.name, 0);
    if (la) this.host.speak(a, la);
    if (lb) this.speech.later(b, lb, this.host.time + 2.2);
  }

  /** Asleep, not on the way to bed (T830). */
  private asleep(id: Id): boolean {
    const a = this.host.ecs.get(id, 'activity');
    return a?.kind === 'sleep' && a.still === true;
  }

  /** People who meet talk: by their relation, what they remember, the plots they are in. */
  meetings(people: Id[], pc: { x: number; y: number }): void {
    const ids = people.filter((id) => this.host.ecs.has(id, 'identity'));
    for (let i = 0; i < ids.length; i++)
      for (let j = i + 1; j < ids.length; j++) {
        const a = ids[i];
        const b = ids[j];
        const pa = this.host.ecs.get(a, 'pos');
        const pb = this.host.ecs.get(b, 'pos');
        if (Math.hypot(pa.x - pb.x, pa.y - pb.y) > 2.4) continue;
        const ia: Identity = this.host.ecs.get(a, 'identity');
        const ib: Identity = this.host.ecs.get(b, 'identity');
        if (this.asleep(a) || this.asleep(b)) continue;
        const rel = ia.family?.find((f) => f.name === ib.name);
        const key = [ia.name, ib.name].sort().join('|');
        if ((this.greeted.get(key) ?? -1e9) > this.host.time - (rel ? 90 : 240)) continue;
        const near = Math.hypot(pa.x - pc.x, pa.y - pc.y) < 10;
        // A real conversation (the Narrator) when the wanderer can hear it, at most one at a time.
        if (near && !this.talking && this.host.time - this.lastTalk > stretch(40, this.host.coefficients().dialogues) && !this.host.generationHeld && !this.host.paused && !this.host.councilAbsent('npc.dialogue')) {
          this.greeted.set(key, this.host.time);
          void this.converse(a, b, ia, ib, rel);
          return;
        }
        if (!rel) continue;
        this.greeted.set(key, this.host.time);
        this.greet(a, b, ia, ib);
      }
  }

  /** The weather where one stands (T813), if there is any there. */
  private weatherOver(id: Id): string | undefined {
    const p = this.host.ecs.get(id, 'pos');
    return p && this.host.weatherAt?.(p);
  }

  private async converse(a: Id, b: Id, ia: Identity, ib: Identity, rel?: Relation): Promise<void> {
    this.talking = true;
    this.lastTalk = this.host.time;
    const plots = readPlots(this.host.files());
    const day = this.host.day();
    const as = (id: Id, who: Identity, other: Identity, sheet: string | undefined, l?: Relation) => ({
      name: who.name,
      job: who.job ?? '',
      sheet,
      bond: l?.bond ?? who.family?.find((f) => f.name === other.name)?.bond,
      does: this.host.ecs.alive.has(id) ? this.doings.of(id).text : '',
      memories: memorySummary(this.people.individualOf(who.name)?.memories?.filter((m) => !m.with || m.with === other.name || m.weight >= 3), 6),
      secrets: secretsOf(plots, who.name, day),
    });
    try {
      // The Actor plays both from their sheets (T157); a dialogue is common, and so are the sheets it needs.
      const by = this.host.interpreter();
      const [sa, sb] = by.agent === 'actor' ? await Promise.all([this.people.ensureSheet(ia.name, COMUNE), this.people.ensureSheet(ib.name, COMUNE)]) : [undefined, undefined];
      const r = await npcDialogue(this.host.council, as(a, ia, ib, sa, rel), as(b, ib, ia, sb), this.host.chunkAt(this.host.ecs.get(a, 'pos')?.x ?? 0, this.host.ecs.get(a, 'pos')?.y ?? 0)?.place?.name ?? 'qui', this.host.focusOn([ia.name, ib.name], this.host.ecs.get(a, 'pos')), by, this.weatherOver(a));
      r.lines.forEach((l, i) => this.speech.later(l.who === 'a' ? a : b, l.say, this.host.time + i * 2.6));
      if (r.memoryA) this.people.rememberAbout(ia.name, r.memoryA, ib.name, 1);
      if (r.memoryB) this.people.rememberAbout(ib.name, r.memoryB, ia.name, 1);
      this.host.council.say(by.agent, 'info', `${ia.name} e ${ib.name}: ${r.lines.map((l) => `«${l.say}»`).join(' ')}`, undefined, 'npc.dialogue');
    } catch {
      if (rel) this.greet(a, b, ia, ib);
    } finally {
      this.talking = false;
    }
  }

  /**
   * Talks to an NPC: the Narrator plays the individual; the chosen action is validated and applied. `wanderer`
   * is who talks (T34; the one acting now by default): the individual knows their name, their bond, what they did together.
   */
  async talk(id: Id, text: string, wanderer?: string): Promise<NpcReply> {
    const me = (wanderer ? this.host.wandererById(wanderer) : undefined) ?? this.host.wanderer();
    const m = this.host.modules.get(this.host.ecs.get(id, 'module')?.id)?.manifest;
    if (!m?.persona || !this.host.ecs.alive.has(id)) return { say: '…', action: 'none', mood: '' };
    const identity = await this.people.ensureIdentity(id);
    let mind: Mind = this.host.ecs.get(id, 'mind');
    if (!mind) mind = this.host.ecs.set(id, 'mind', { mode: 'wander', mood: 'tranquillo', history: [] });
    mind.history ??= [];
    const name0 = identity?.name ?? m.name;
    const turnKey = `${name0}|${me.id}`;
    const turn = this.talks.get(turnKey) ?? 0;
    this.talks.set(turnKey, turn + 1);
    // Without the Council (T664, ADR-0348): no call; a line of their own, whole, or a gesture. Nothing is remembered: nothing new was said.
    if (this.host.councilAbsent('npc.reply', me.id)) {
      const line = this.lineOf(id, { name: name0, repertoire: identity?.repertoire }, me.id, turn);
      if (line) this.host.speak(id, line);
      return { say: line ?? `(${name0} ti fa un cenno.)`, action: 'none', mood: mind.mood };
    }
    // The words they said to this wanderer before (T664), kept with the memories: a new session opens with them.
    if (!mind.history.some((t) => (t.con ?? SOLO) === me.id)) for (const l of this.people.individualOf(name0)?.said?.filter((x) => x.wanderer === me.id) ?? []) mind.history.push({ who: 'npc', text: l.text, con: me.id });
    const inv: Inventory | undefined = this.host.ecs.get(id, 'inventory');
    const carrying = inv ? inv.slots.filter(Boolean).map((s) => this.host.itemInfo(s!.item).name) : [];
    const name = identity?.name ?? m.name;
    let reply: NpcReply;
    try {
      const social = identity
        ? `\nIl tuo mestiere: ${identity.job ?? '—'}. La tua famiglia: ${(identity.family ?? []).map((f) => `${f.bond} ${f.name}`).join(', ') || 'nessuno'}.${identity.story ? ` La tua storia: ${identity.story}` : ''} Adesso (${this.host.phase()}): ${this.doings.of(id).text}.`
        : '';
      // Who lives there says the way (T835): what the signposts say, from where they stand.
      const at = this.host.ecs.get(id, 'pos'), waysFromHere = at && this.host.waysFrom(at.x, at.y);
      // The Actor plays from the Narrator's sheet (T157): written at the first line, paid by who talks.
      const by = this.host.interpreter();
      const scheda = by.agent === 'actor' ? await this.people.ensureSheet(name, me.id) : undefined;
      const individual = this.people.individualOf(name);
      reply = await npcReply(this.host.council, {
        chi: me.id,
        name,
        wanderer: me.name,
        introduction: this.host.profileOf(me.id)?.introduction,
        memories: memorySummary(memoriesFor(individual?.memories, me.id), 12),
        bond: individual ? bondWith(individual, me.id) : undefined,
        secrets: secretsOf(readPlots(this.host.files()), name, this.host.day()),
        sheet: scheda,
        persona: (identity?.persona ?? m.persona) + social, mood: mind.mood, mode: mind.mode, carrying, place: this.host.chunkHere()?.name ?? '', history: mind.history.filter((t) => (t.con ?? SOLO) === me.id), facts: { ...this.host.worldFacts(at), ...(waysFromHere ? { waysFromHere } : {}) }, weather: this.weatherOver(id) }, text, this.host.focusOn([name], this.host.ecs.get(id, 'pos')), by);
      this.host.council.say(by.agent, 'info', `${name} a ${me.name}: «${reply.say}»`, undefined, 'npc.reply');
    } catch (e) {
      return { say: `(${name} ti guarda in silenzio — ${(e as Error).message})`, action: 'none', mood: mind.mood };
    }
    mind.history.push({ who: 'player', text, con: me.id }, { who: 'npc', text: reply.say, con: me.id });
    this.people.rememberSaid(name, me.id, reply.say);
    if (mind.history.length > 16) mind.history.splice(0, mind.history.length - 16);
    mind.mood = reply.mood;
    if (reply.action === 'follow' || reply.action === 'stay' || reply.action === 'wander') mind.mode = reply.action;
    // What follows happens to the wanderer who talked (synchronous: `as` never spans an await).
    const carry = this.host.as(me.id, () => {
      if (reply.action === 'give') {
        const wantedName = normName(reply.item ?? '');
        const slot = inv?.slots.find((s) => s && normName(this.host.itemInfo(s.item).name) === wantedName) ?? inv?.slots.find((s) => s && wantedName && normName(this.host.itemInfo(s.item).name).includes(wantedName));
        // That very thing, with what it knows of itself (T856).
        if (slot && inv && this.host.receive({ ...slot, count: 1 })) {
          takeFromSlot(inv, inv.slots.indexOf(slot), 1);
          this.host.message(`${name} ti dà: ${this.host.itemInfo(slot.item).name}`, 'good');
        } else reply.action = 'none';
      }
      if (reply.mentioned?.length) void this.host.noteMentions(reply.mentioned, `di cui si parla con ${name}`);
      if (reply.memory) this.people.rememberWanderer(name, reply.memory, reply.weight ?? 1);
      if (reply.bond && reply.bond !== this.people.bondOf(name)) this.people.setBond(name, reply.bond, reply.bondKind);
      let given = '';
      let carry: string | undefined;
      if (reply.action === 'quest') {
        this.stories.updatePlots((plots) => {
          const p = plots.find((x) => x.state === 'active' && x.quest?.from === name && x.quest.state === 'offered');
          if (!p?.quest) return false;
          p.quest.state = 'accepted';
          p.quest.wanderer = me.id;
          given = p.quest.text;
          // Only a delivery (to someone else) is handed over: what is to be brought back to the giver is to be found, or the quest
          // would be done as soon as it is accepted (T501).
          if (p.quest.goal.type === 'bring' && handsOver(p.quest.goal.to, name)) carry = p.quest.goal.item;
          return true;
        });
        if (given) this.host.message(`Nuova missione da ${name}: ${given}`, 'good');
      }
      return carry && !this.host.carriedByName(carry) ? carry : undefined;
    });
    // "Take this to…": whoever asks hands over what is to be carried.
    if (carry) {
      const d = this.host.content.byName(carry) ?? (await this.host.introduceItems([carry], `affidato da ${name} a ${this.people.wandererWord(me)}`, undefined, { keep: true }))[0];
      if (d && this.host.as(me.id, () => this.host.give(d.id, 1))) this.host.message(`${name} ti affida: ${d.name}`, 'good');
    }
    this.host.as(me.id, () => this.stories.questsOnTalk(name));
    this.host.speak(id, reply.say);
    return reply;
  }
}
