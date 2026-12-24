// The ventures the Narrator writes (T245g, ADR-0339; docs/design/comportamento-npc.md 3.2): a work of many born from a plot of the people
// (every few days, at the pace of the knob `lives`), from what the master asks the Referente in the corona, or from a wanderer's «Altro…»
// judged as the effect `venture`. The Narrator says what it is (`venture.plan`): its phases, the materials the trades bring, the hours of
// work and the roles; the kernel checks it (`validateVenturePlan`, rule 2), sends back what does not hold once, reads the fourth wall in its
// words (rule 0), and says where it stands, who works at it and how it rises, as for the ventures of its own rules (T245d). Part of `npc/`.

import { planVenture, type VenturePlanContext } from '../agents/minds';
import { COMUNE } from '../cards';
import { stretch } from '../coefficients';
import { hashStr } from '../rng';
import { SEED_SOCIETY } from '../societydata';
import type { NpcHost, NpcPlace } from './host';
import { producibleItems } from './jobs';
import { readPlots } from './plots';
import { readPeopleView } from './society';
import type { Trades } from './trades';
import { openVentures, validateVenturePlan, ventureId, venturePlanText, MAX_OPEN, type Venture } from './ventures';
import type { Worksites } from './worksites';

export const VENTURE_TASK = 'venture.plan';
/** Days between two ventures born from the plots at the knob's 1 (the design's «al più una ogni stretch(3, vite) giorni»). */
export const PLOT_VENTURE_DAYS = 3;
/**
 * Seconds of the world between two ventures asked by an action: «Altro…» has the pace of what calls the models (rule 8e), but an action
 * learned with the effect `venture` comes back from the menu, which has not.
 */
export const ACTION_VENTURE_GAP = 300;

export type VentureOutcome = { ok: true; venture: Venture } | { ok: false; reason: string };

export class VenturePlans {
  constructor(
    private readonly host: NpcHost,
    private readonly trades: Trades,
    private readonly worksites: Worksites,
  ) {}

  private busy = false;
  private dayDone = -1;
  private nextActionAt = 0;
  /** The plots already asked this session: a plot that gave no venture is not asked again. */
  private readonly asked = new Set<string>();

  /** Why the world asks nothing by itself now, or undefined. */
  blocked(): string | undefined {
    if (this.host.mirror) return 'uno specchio non scrive';
    if (this.host.offline || this.host.localModelsAbroad) return 'i modelli sono locali';
    if (this.host.generationHeld || this.host.paused) return 'la generazione è ferma';
    if (this.host.coefficients().lives <= 0) return 'Cronaca: solo le imprese delle regole';
    return undefined;
  }

  /**
   * Once a second: at a new day, every `stretch(3, lives)` days, the latest open plot with no venture yet, if its people belong to a place
   * that is planned and loaded, may become a venture of that place. Paid by everyone (`comune`): the world does it by itself.
   */
  tick(): void {
    const today = this.host.day();
    if (today === this.dayDone || this.busy) return;
    this.dayDone = today;
    if (this.blocked() || openVentures(this.worksites.ventureList).length >= MAX_OPEN) return;
    const every = stretch(PLOT_VENTURE_DAYS, this.host.coefficients().lives);
    const last = Math.max(-Infinity, ...this.worksites.ventureList.filter((v) => v.born_from.startsWith('trama:')).map((v) => v.start));
    if (!Number.isFinite(every) || today - last < every) return;
    const born = new Set(this.worksites.ventureList.map((v) => v.born_from));
    const soc = this.host.society?.() ?? SEED_SOCIETY;
    const people = readPeopleView(this.host.files(), soc).people;
    const plot = readPlots(this.host.files())
      .filter((p) => p.state === 'active' && !born.has(`trama:${p.id}`) && !this.asked.has(p.id))
      .sort((a, b) => b.start - a.start)[0];
    if (!plot) return;
    const ch = plot.involved
      .map((n) => people.find((p) => p.name === n)?.origin?.split('#')[0])
      .map((k) => (k ? this.host.chunks.get(k) : undefined))
      .find((c): c is NpcPlace => c?.stage === 'planned' && !!c.plan);
    if (!ch) return;
    this.asked.add(plot.id);
    const beats = plot.beats.map((b) => `${b.who}: ${b.what}`).slice(0, 6).join('; ');
    void this.plan({ ch, reason: `Una storia di questi giorni, «${plot.title}»: ${plot.mystery ?? ''} ${beats}`.trim(), born: `trama:${plot.id}`, chi: COMUNE, request: `un'impresa dalla trama «${plot.title}»` });
  }

  /** A loaded, planned place: the one named, or the one with this point, or the nearest to it. */
  placeFor(name: string | undefined, at: { x: number; y: number } | undefined): NpcPlace | undefined {
    const planned = [...this.host.chunks.values()].filter((c) => c.stage === 'planned' && !!c.plan);
    const n = name?.trim().toLowerCase();
    const named = n ? planned.find((c) => c.plan?.place?.name && (c.plan.place.name.toLowerCase().includes(n) || n.includes(c.plan.place.name.toLowerCase()))) : undefined;
    if (named || !at) return named;
    const S = this.host.config.chunkSize;
    return planned.map((c) => ({ c, d: Math.hypot((c.cx + 0.5) * S - at.x, (c.cy + 0.5) * S - at.y) })).sort((a, b) => a.d - b.d)[0]?.c;
  }

  /**
   * A venture asked for (the Referente, a wanderer's action): in the place named or where they are, paid by whoever asked. One at a time.
   */
  async request(text: string, chi: string, born: 'referente' | 'azione', where: { name?: string; at?: { x: number; y: number } }): Promise<VentureOutcome> {
    if (this.host.mirror) return { ok: false, reason: 'uno specchio non scrive' };
    if (this.busy) return { ok: false, reason: 'il Narratore sta già pensando a un lavoro comune' };
    if (born === 'azione' && this.host.time < this.nextActionAt) return { ok: false, reason: 'se ne è appena parlato' };
    if (born === 'azione') this.nextActionAt = this.host.time + ACTION_VENTURE_GAP;
    const ch = this.placeFor(where.name, where.at);
    if (!ch) return { ok: false, reason: 'nessun luogo pronto qui attorno' };
    return this.plan({ ch, reason: `Lo chiede ${born === 'referente' ? 'chi guida il mondo' : 'un viandante'}: «${text}»`, born, chi, request: text });
  }

  /** What the Narrator knows of the place and of the trades. */
  private context(ch: NpcPlace, reason: string): VenturePlanContext {
    const soc = this.host.society?.() ?? SEED_SOCIETY;
    const programs = this.trades.jobPrograms();
    const people = readPeopleView(this.host.files(), soc).people.filter((p) => p.origin?.startsWith(`${ch.key}#`) && !this.host.consumed.has(p.origin));
    return {
      place: ch.plan?.place?.name ?? ch.key,
      people: people.slice(0, 20).map((p) => `${p.name}, ${p.job}`),
      reason: reason.slice(0, 1200),
      materials: [...producibleItems(programs)].map((id) => `${id} — ${this.host.itemInfo(id).name}`),
      jobs: programs.map((p) => `${p.id} — ${p.names.slice(0, 4).join(', ')}`),
      open: openVentures(this.worksites.ventureList, ch.key).map((v) => v.title),
    };
  }

  /** The Narrator's plan, checked, sent back once, placed and born; what still does not hold is a shortfall. */
  private async plan(o: { ch: NpcPlace; reason: string; born: string; chi: string; request: string }): Promise<VentureOutcome> {
    this.busy = true;
    try {
      const programs = this.trades.jobPrograms();
      const world = { items: new Set(this.host.content.items.keys()), producible: producibleItems(programs), jobs: new Set(programs.map((p) => p.id)) };
      const ctx = this.context(o.ch, o.reason);
      const lacking = (outcome: 'invalid' | 'error', reason: string) => this.host.noteShortfall({ request: o.request, who: o.chi, agent: 'narrator', task: VENTURE_TASK, outcome, reason });
      let feedback = '';
      for (let attempt = 0; attempt < 2; attempt++) {
        let raw: unknown;
        try {
          raw = await planVenture(this.host.council, ctx, feedback, o.chi);
        } catch (e) {
          this.host.council.say('narrator', 'errore', `un lavoro comune: ${(e as Error).message}`, undefined, VENTURE_TASK);
          lacking('error', (e as Error).message);
          return { ok: false, reason: (e as Error).message };
        }
        const r = validateVenturePlan(raw, world, this.host.daySeconds?.() ?? 600);
        if (r.none) {
          this.host.council.say('narrator', 'info', `a «${ctx.place}» nessun lavoro comune, per ora (${o.request})`, undefined, VENTURE_TASK);
          return { ok: false, reason: 'per ora nessuno ci mette mano' };
        }
        const problems = [...r.errors];
        if (r.plan) {
          const wall = await this.host.council.fourthWall(venturePlanText(r.plan), o.chi === COMUNE ? undefined : o.chi);
          if (wall) problems.push(`rompe la quarta parete (${wall}): dentro il mondo nessuno sa di essere in un gioco`);
        }
        if (!r.plan || problems.length) {
          feedback = `il lavoro comune non torna: ${problems.slice(0, 8).join('; ')}.`;
          this.host.council.say('kernel', 'scarta', feedback, 'narrator', VENTURE_TASK);
          continue;
        }
        const v = this.place(o.ch, r.plan, o.born, o.chi);
        if (!v) {
          lacking('invalid', 'nessun terreno libero per un edificio nuovo');
          return { ok: false, reason: 'non c’è terreno libero per costruirlo' };
        }
        if (!this.worksites.startVenture(v)) return { ok: false, reason: 'ci sono già troppi lavori aperti' };
        this.host.council.say('narrator', 'propone', `«${v.title}» a «${ctx.place}»: ${v.phases.map((f) => f.name).join(' → ')}`, undefined, VENTURE_TASK);
        return { ok: true, venture: v };
      }
      lacking('invalid', feedback);
      return { ok: false, reason: feedback };
    } finally {
      this.busy = false;
    }
  }

  /**
   * Where a plan stands: a new building on free ground (the common house's way, T245d), in its place or, when that one is full, in a place
   * beside it that is planned and loaded (they build just outside); else a free tile of the place.
   */
  private place(home: NpcPlace, plan: NonNullable<ReturnType<typeof validateVenturePlan>['plan']>, born: string, chi: string): Venture | undefined {
    const soc = this.host.society?.() ?? SEED_SOCIETY;
    const side = soc.ventures.commonHouse.side;
    const S = this.host.config.chunkSize;
    const today = this.host.day();
    const beside = plan.building
      ? [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, 1], [1, -1], [-1, -1]].map(([dx, dy]) => this.host.chunks.get(`${home.cx + dx},${home.cy + dy}`)).filter((c): c is NpcPlace => c?.stage === 'planned' && !!c.plan)
      : [];
    let ch = home;
    let area = this.worksites.freeArea(home, plan.building ? side : 1);
    for (const c of beside) {
      if (area) break;
      area = this.worksites.freeArea(c, side);
      if (area) ch = c;
    }
    if (plan.building && !area) return undefined;
    const spot = area ? { x: ch.cx * S + (area.x0 + area.x1 + 1) / 2, y: ch.cy * S + (area.y0 + area.y1 + 1) / 2 } : { x: (ch.cx + 0.5) * S, y: (ch.cy + 0.5) * S };
    const key = `${born}|${ch.key}|${today}|${plan.title}`;
    const v: Venture = {
      id: ventureId(key),
      title: plan.title,
      type: plan.type,
      state: 'active',
      chunk: ch.key,
      spot,
      phases: plan.phases,
      roles: plan.roles.length ? plan.roles : structuredClone(soc.ventures.house.roles),
      brought: {},
      worked: 0,
      team: [],
      start: today,
      last: today,
      born_from: born,
      card: { author: 'narrator', payer: chi },
    };
    if (plan.building && area) {
      const origin = `${ch.key}#v${today}-${(hashStr(key) >>> 0).toString(36).slice(0, 4)}`;
      const model = this.host.forms.resolve(undefined, 'building');
      Object.assign(v, { area, origin, concept: plan.concept ?? soc.words.ventures.fallbackConcept, class: 'building', model, seed: this.host.forms.seedFor(model, origin), yaw: 0 });
    }
    return v;
  }
}
