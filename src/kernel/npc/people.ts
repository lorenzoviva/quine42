// Who the people are (T327, ADR-0166): the individual behind every character (`npc.individuate`), the Actor's sheet (`npc.sheet`),
// their species, their memories and bonds with the wanderers, the society and the plots kept coherent at boot, a child born. Writes
// `world/people.json` through the port (`host.ts`); the format is `society.ts`. Part of `npc/`.

import type { Id } from '../ecs';
import { individuate, type Identity } from '../agents/content';
import { wordsOf } from '../agents/council';
import { metaBreak } from '../fourthwall';
import { npcSheet } from '../agents/minds';
import { slug as nodeSlug } from '../graph';
import { italianName } from '../internalNames';
import { addItem, newInventory, type Inventory } from '../inventory';
import { guessClass } from '../../mj/classes';
import { LUA_LIMITS } from '../contract';
import { hash32, hashStr } from '../rng';
import type { Writer } from '../repo';
import { fillTemplate, SEED_SOCIETY, type SocietyData } from '../societydata';
import type { ItemDef } from '../types';
import { SOLO, WANDERER_NAME, wandererOf } from '../wandererIds';
import { dressInventory, WORN_ZONES, type WornZone } from '../wearing';
import { animalKind, fitAnimal, type AnimalKind } from './animals';
import type { NpcHost, NpcWanderer } from './host';
import { fitDressPayload, outfitOf, type Garment, type Outfit } from './outfits';
import { PLOTS_FILE, readPlots, reviewPlot, writePlots, type Plot } from './plots';
import { addSaid } from './reserve';
import { promisedPeople } from '../promises';
import { addChronicle, addIndividual, alive, applyRenames, type DeclaredPlace, bondWith, defaultRoutine, freshName, guessGender, opinionLines, readPeople, readPeopleView, remember, repairSociety, sheetFingerprint, similarNames, societySummary, traitWords, type DayPhase, type Individual, type People as Registry, type Species } from './society';

/** Maximum JSON bytes kept for a `people:dress` event payload (leaves room for `time` inside `LUA_LIMITS.events.dataSize`). */
const DRESS_EVENT_MAX_JSON = 1900;

interface PendingDressOffer {
  offer: string;
  at: number;
  allowed: Record<WornZone, Set<string>>;
  fallback: () => Outfit;
  resolve: (outfit: Outfit) => void;
}

export class People {
  constructor(private readonly host: NpcHost) {}

  /** How many individuals are being written now (the society starts at most two at a time). */
  get pending(): number {
    return this.individuating.size;
  }

  private individuating = new Map<Id, Promise<Identity | undefined>>();

  private sheeting = new Map<string, Promise<string | undefined>>();

  private indexCache?: { raw: string | undefined; soc: SocietyData; registry: Readonly<Registry>; byName: Map<string, Individual> };

  private offerSeq = 0;

  private pendingOffer?: PendingDressOffer;

  reset(): void {
    this.pendingOffer = undefined;
  }

  hasOffer(offer: string): boolean {
    return this.pendingOffer?.offer === offer;
  }

  offerFree(offer: string): boolean {
    return this.pendingOffer?.offer === offer;
  }

  /**
   * Answers an open `people:dress` offer from a Lua module (`world.choose`, T791, ADR-0431): accepts `"none"`, `false`, `{}` (empty
   * outfit) or a map `{ head?, torso?, back? }` where every item id belongs to `offer.allowed[zone]`; rejects anything else without
   * closing the offer.
   */
  chooseOffer(offer: string, choice: unknown, by: string): true | 'offer' | 'choice' | 'listen' {
    const p = this.pendingOffer;
    if (!p || p.offer !== offer) return 'offer';
    if (this.host.listensEvent && !this.host.listensEvent(by, 'people:dress')) return 'listen';
    const outfit: Outfit = {};
    if (choice === 'none' || choice === false) {
      // Explicit empty outfit.
    } else if (Array.isArray(choice)) {
      if (choice.length !== 0) return 'choice';
    } else if (choice && typeof choice === 'object') {
      for (const [k, v] of Object.entries(choice as Record<string, unknown>)) {
        if (!(WORN_ZONES as readonly string[]).includes(k)) return 'choice';
        const zone = k as WornZone;
        if (typeof v !== 'string' || !p.allowed[zone].has(v)) return 'choice';
        outfit[zone] = v;
      }
    } else {
      return 'choice';
    }
    this.pendingOffer = undefined;
    p.resolve(outfit);
    return true;
  }

  /** Settles an open `people:dress` offer with the kernel's fallback (`outfitOf`). */
  settleOffer(opts: { force?: boolean; offer?: string } = {}): void {
    const p = this.pendingOffer;
    if (!p) return;
    const due = opts.force === true || (opts.offer !== undefined && opts.offer === p.offer) || this.host.time - p.at >= LUA_LIMITS.offers.timeout.value;
    if (!due) return;
    this.pendingOffer = undefined;
    p.resolve(p.fallback());
  }

  private soc(): SocietyData {
    return this.host.society?.() ?? SEED_SOCIETY;
  }

  /** Cached read-only registry and O(1) name index, refreshed only when `world/people.json` text or `world.society` changes. */
  private cachedIndex(): { registry: Readonly<Registry>; byName: Map<string, Individual> } {
    const files = this.host.files();
    const raw = files['world/people.json'];
    const soc = this.soc();
    if (this.indexCache && this.indexCache.raw === raw && this.indexCache.soc === soc) return this.indexCache;
    const registry = readPeopleView(files, soc);
    const byName = new Map<string, Individual>();
    for (const p of registry.people) if (!byName.has(p.name)) byName.set(p.name, p);
    this.indexCache = { raw, soc, registry, byName };
    return this.indexCache;
  }

  /** Read-only view of `world/people.json` (never re-parses when unchanged). */
  registry(): Readonly<Registry> {
    return this.cachedIndex().registry;
  }

  /**
   * Behind every character there is an individual: name, story, own pockets, a job, a family among the
   * people already known, a daily routine (written once, cheap text, kept in world/people.json: met
   * again, they are the same individual).
   */
  async ensureIdentity(id: Id): Promise<Identity | undefined> {
    const existing: Identity | undefined = this.host.ecs.get(id, 'identity');
    if (existing) return existing;
    const pending = this.individuating.get(id);
    if (pending) return pending;
    const job = this.individuate(id);
    this.individuating.set(id, job);
    try {
      return await job;
    } finally {
      this.individuating.delete(id);
    }
  }

  /** An individual as the Narrator wrote them, with what one sees of them as it holds (T838, `Council.glance`): mended, or none. */
  private seen(identity: Identity): Identity {
    const { glance, ...rest } = identity;
    return { ...rest, ...this.host.council.glance(glance) };
  }

  private async individuate(id: Id): Promise<Identity | undefined> {
    const soc = this.soc();
    const modId: string | undefined = this.host.ecs.get(id, 'module')?.id;
    const m = (modId ? this.host.modules.get(modId)?.manifest : undefined);
    if (!m?.persona) return undefined;
    const origin: string | undefined = this.host.ecs.get(id, 'origin')?.key;
    const people = this.registry();
    const known = origin ? people.people.find((p) => p.origin === origin && p.kind === modId) : undefined;
    let identity: Identity;
    if (!known && this.host.councilAbsent('npc.individuate')) {
      // Without the Council (T664, ADR-0348; the local models over a world that is not theirs, T433: a newcomer would be one of Valmora's trades,
      // saved as the Narrator's): the character stays its archetype (the name of its module, no call), and nothing is written. Nobody is born
      // offline: the Narrator of the world makes them later, or the reserve brings them to the places the kernel composes.
      identity = { name: m.name, persona: m.persona, look: '', carrying: [], wearing: [], routine: defaultRoutine('', soc) };
    } else if (known) {
      identity = { name: known.name, persona: known.persona ?? m.persona, look: known.look ?? '', ...(known.glance ? { glance: known.glance } : {}), carrying: known.carries ?? [], wearing: known.wears ?? [], job: known.job, gender: known.gender, age: known.age, family: known.family, routine: known.routine, story: known.story, ...(known.traits ? { traits: known.traits } : {}), ...(known.opinions ? { opinions: known.opinions } : {}), ...(known.livesWith ? { livesWith: known.livesWith } : {}), ...(known.repertoire ? { repertoire: known.repertoire } : {}) };
    } else {
      const specie = this.speciesOf(modId!) ?? 'person';
      // Names already taken (people met, people around): a newcomer's name is unlike all of them,
      // unless they are someone named and awaited.
      // The reserve's too (T664): an individual written ahead keeps their name, whoever comes first.
      const taken = () => { const r = this.registry(); return [...r.people.map((p) => p.name), ...(r.reserve ?? []).flatMap((n) => n.members.map((m) => m.name)), ...this.host.ecs.query('identity').map((e) => this.host.ecs.get(e, 'identity').name as string)]; };
      const awaited = (n: string) => this.registry().expected.some((a) => a.name.toLowerCase() === n.toLowerCase());
      const alike = (n: string) => (awaited(n) && !taken().includes(n) ? [] : taken().filter((t) => similarNames(t, n, soc)));
      try {
        const ask = (avoid?: string[], feedback?: string) => individuate(this.host.council, { name: m.name, description: m.description ?? '', persona: m.persona!, specie }, { place: this.host.chunkHere()?.name ?? '', common: [...this.host.content.items.values()].map((d) => d.name), society: societySummary(this.registry()), avoid, ...(feedback ? { feedback } : {}), focus: this.host.focusOn([`kind:${nodeSlug(modId!)}`], this.host.ecs.get(id, 'pos')) });
        identity = await ask();
        // An individual of the world, not of the Council's table: once more if the fourth wall breaks,
        // or if the name is like someone else's.
        if (await this.host.council.fourthWall(`${identity.persona} ${identity.story ?? ''} ${identity.job ?? ''}`)) identity = await ask();
        else if (alike(identity.name).length) {
          this.host.council.say('kernel', 'scarta', `il nome «${identity.name}» è troppo simile a ${alike(identity.name).join(', ')}`, 'narrator', 'npc.individuate');
          identity = await ask([...alike(identity.name), identity.name]);
        } else {
          // What one sees of them (T838) that speaks of how they are drawn, or is long, goes back once too; after, the local rule mends it.
          const unseen = this.host.council.glanceFault(identity.glance);
          if (unseen) {
            this.host.council.say('kernel', 'scarta', `${identity.name}: ${unseen}`, 'narrator', 'npc.individuate');
            const again = await ask(undefined, unseen);
            if (!alike(again.name).length) identity = again;
          }
        }
      } catch {
        identity = { name: m.name, persona: m.persona, look: '', carrying: [], wearing: [], routine: defaultRoutine('', soc) };
      }
      identity = this.seen(identity);
      identity.gender ??= guessGender({ name: identity.name, job: identity.job ?? '', family: identity.family ?? [] }, soc);
      // Still alike: a name the kernel picks (and the persona says it).
      if (identity.name !== m.name && alike(identity.name).length) {
        const old = identity.name;
        const fresh = freshName(specie, identity.gender, taken(), origin ?? old, soc);
        // None left (T662: no name is coined): not an individual of their own, as when the Narrator does not answer.
        if (fresh) {
          identity.name = fresh;
          identity.persona = applyRenames(identity.persona, [[old, fresh]], soc);
        } else identity = { name: m.name, persona: m.persona, look: '', carrying: [], wearing: [], routine: defaultRoutine('', soc), gender: identity.gender };
      }
    }
    if (!this.host.ecs.alive.has(id)) return identity;
    this.host.ecs.set(id, 'identity', identity);
    // What they carry and what they wear (T353): the things of the world by name; those the world does not have yet, the Narrator
    // defines in one call for both lists (the same call that defined what they carried before).
    const byName = (n: string) => this.host.content.byName(n);
    const unknown = [...new Set([...identity.carrying, ...identity.wearing].filter((n) => !byName(n)))];
    // Without the Council (T664) nothing new is defined: what the world does not have yet stays in their words only.
    const introduced = unknown.length && !this.host.councilAbsent('content.define') ? await this.host.introduceItems(unknown, `portati da ${identity.name}`) : [];
    const defs = [...identity.carrying.map(byName).filter((d): d is ItemDef => !!d), ...introduced.filter((d) => !identity.wearing.some((n) => byName(n)?.id === d.id))];
    let inv: Inventory | undefined = this.host.ecs.get(id, 'inventory');
    if (!inv) inv = this.host.ecs.set(id, 'inventory', newInventory(10));
    if (!inv.slots.some(Boolean)) for (const d of defs) addItem(inv, d.id, 1, this.host.itemSpec(d.id));
    const worn = this.dress(id, identity, inv, [...identity.wearing.map(byName).filter((d): d is ItemDef => !!d), ...introduced]);
    if (!known && identity.name !== m.name) {
      const individual: Individual = {
        name: identity.name, kind: modId!, species: this.speciesOf(modId!) ?? 'person', gender: identity.gender, job: identity.job || m.name, age: identity.age, family: identity.family ?? [], routine: identity.routine ?? defaultRoutine(identity.job ?? '', soc),
        story: identity.story, place: this.host.chunkAt(this.host.ecs.get(id, 'pos')?.x ?? 0, this.host.ecs.get(id, 'pos')?.y ?? 0)?.place?.name, origin: origin, persona: identity.persona, look: identity.look, ...(identity.glance ? { glance: identity.glance } : {}), carries: identity.carrying,
        ...(identity.wearing.length ? { wears: identity.wearing } : {}),
        ...(identity.traits ? { traits: identity.traits } : {}),
        ...(identity.opinions?.length ? { opinions: identity.opinions } : {}),
        ...(identity.repertoire?.length ? { repertoire: identity.repertoire } : {}),
      };
      // The kernel makes the society coherent: the other side of each relation, what this species can be.
      const next = addIndividual(this.registry(), individual, (t) => this.speciesOf(t), soc);
      this.host.write('world/people.json', JSON.stringify(next, null, 2) + '\n', 'npc.individuate');
      this.host.applyWorking();
      this.host.commitContent(`persone: ${identity.name}, ${individual.job}`, 'npc.individuate', 'narrator');
      // Relatives already met learn about the newcomer too (and the newcomer's relations may be corrected).
      for (const other of this.host.ecs.query('identity')) {
        const oi: Identity = this.host.ecs.get(other, 'identity');
        const back = next.people.find((p) => p.name === oi.name);
        if (back) oi.family = back.family;
      }
      const fam = (identity.family ?? []).map((f) => `${f.bond} di ${f.name}`).join(', ');
      const dressed = Object.values(worn).map((item) => this.host.itemInfo(item).name);
      this.host.council.say('narrator', 'propone', `${m.name} → ${identity.name}, ${individual.job}${fam ? `; ${fam}` : ''}: ${identity.look} (porta ${defs.map((d) => d.name).join(', ') || 'niente'}${dressed.length ? `; indossa ${dressed.join(', ')}` : ''})`, undefined, 'npc.individuate');
    }
    return identity;
  }

  /**
   * Resolves an individual's outfit via the `people:dress` policy event (`world.outfits`, T791, ADR-0431), falling back to the kernel's
   * `outfitOf` when no module listens, when the module is silent or broken, or on a mirror.
   */
  chooseOutfitFor(wears: readonly string[], job: string | undefined, who: string): Outfit {
    const garments: Garment[] = [];
    for (const d of this.host.content.items.values()) {
      const zone = this.host.wornZone(d.id);
      if (zone) garments.push({ id: d.id, name: d.name, description: d.description, tags: d.tags, zone });
    }
    const soc = this.soc();
    if (!garments.length) return {};
    if (this.host.hearsEvent?.('people:dress') && this.host.offerPolicy && this.host.deliverOfferNow) {
      const offer = `d${(++this.offerSeq).toString(36)}${(hash32(this.host.config.seed, this.offerSeq, hashStr(who), 791) >>> 0).toString(36)}`;
      const { allowed, payload } = fitDressPayload(offer, who, job, wears, garments, LUA_LIMITS.offers.garments.value, DRESS_EVENT_MAX_JSON, soc);
      let picked: Outfit | undefined;
      this.pendingOffer = {
        offer,
        at: this.host.time,
        allowed,
        fallback: () => outfitOf(wears, job, garments, who, soc),
        resolve: (outfit) => {
          picked = outfit;
        },
      };
      this.host.offerPolicy('people:dress', payload);
      this.host.deliverOfferNow(offer);
      if (this.pendingOffer?.offer === offer) this.settleOffer({ force: true, offer });
      if (picked !== undefined) return picked;
    }
    return outfitOf(wears, job, garments, who, soc);
  }

  /**
   * Dresses an individual (T353, ADR-0181; Lua policy in T791, ADR-0431): delegates the choice to listening modules (`world.outfits`)
   * with the kernel's `outfitOf` as fallback, validates every garment against its zone, and puts the marks in their inventory
   * (`dressInventory`), as the wanderer's. An animal wears nothing.
   */
  private dress(id: Id, identity: Identity, inv: Inventory, named: ItemDef[]): Outfit {
    const kind: string | undefined = this.host.ecs.get(id, 'module')?.id;
    if (kind && this.speciesOf(kind) === 'animal') return {};
    const outfit = this.chooseOutfitFor(named.map((d) => d.id), identity.job, identity.name);
    const on = dressInventory(inv, outfit, (item) => this.host.itemSpec(item));
    return Object.fromEntries(on.map((zone) => [zone, outfit[zone]!])) as Outfit;
  }

  /**
   * The sheet of an individual for the Actor (T157): the Narrator writes it once, at their first line, and again only when what
   * it was written from changed (their bonds, their story: `sheetFingerprint`), never at every line. Saved with the individual in
   * world/people.json. Paid by whoever pays the line (`chi`). Nothing is written when the Actor is off, nor by the local models over a world
   * that is not theirs (T433): the Actor plays from the persona.
   */
  async ensureSheet(name: string, chi?: string): Promise<string | undefined> {
    if (!this.host.actorOn() || this.host.localModelsAbroad) return undefined;
    const soc = this.soc();
    const p = this.individualOf(name);
    if (!p) return undefined;
    const stamp = sheetFingerprint(p, soc);
    if (p.sheet?.text && p.sheet.fingerprint === stamp) return p.sheet.text;
    const pending = this.sheeting.get(name);
    if (pending) return pending;
    const job = (async () => {
      try {
        const text = await npcSheet(
          this.host.council,
          {
            name: p.name,
            persona: p.persona ?? '',
            job: p.job,
            gender: p.gender,
            age: p.age,
            look: p.look,
            story: p.story,
            bonds: (p.family ?? []).map((f) => `${f.bond} ${f.name}`),
            routine: (p.routine ?? []).map((r) => `${italianName('momenti', r.when)}: ${r.does} (${italianName('dove', r.where)})`).join('; '),
            carries: p.carries ?? [],
            ...(p.traits ? { traits: traitWords(p.traits, soc) } : {}),
            ...(p.opinions?.length ? { opinions: opinionLines(p.opinions, soc) } : {}),
          },
          this.host.focusOn([name]),
          chi,
        );
        if (!text || (await this.host.council.fourthWall(text, chi))) {
          this.host.council.say('kernel', 'scarta', `la scheda di ${name} ${text ? 'rompe la quarta parete' : 'è vuota'}: l'Attore recita dalla persona`, 'narrator', 'npc.sheet');
          return undefined;
        }
        this.updateIndividual(name, (x) => (x.sheet = { text: text, fingerprint: stamp }), 'npc.sheet');
        this.host.commitContent(`scheda: ${name}`, 'npc.sheet', 'narrator', chi);
        this.host.council.say('narrator', 'info', `la scheda di ${name} è scritta, per l'Attore`, 'actor', 'npc.sheet');
        return text;
      } catch (e) {
        this.host.council.say('narrator', 'errore', `scheda di ${name}: ${(e as Error).message}`, undefined, 'npc.sheet');
        return undefined;
      }
    })();
    this.sheeting.set(name, job);
    try {
      return await job;
    } finally {
      this.sheeting.delete(name);
    }
  }

  /** What the routine says this individual does now. */
  routineNow(identity: Identity | undefined): { when: DayPhase; does: string; where: string } | undefined {
    if (!identity?.routine?.length) return undefined;
    const q = this.host.phase();
    return identity.routine.find((r) => r.when === q);
  }

  private when(): string {
    return `giorno ${this.host.day() + 1}, ${italianName('momenti', this.host.phase())}`;
  }

  /** A person or an animal, from the archetype's class (a cat, a dog, a horse are animals). */
  speciesOf(tipo: string): Species | undefined {
    const man = this.host.modules.get(tipo)?.manifest;
    if (!man) return undefined;
    const app = man.appearance;
    const classe = app?.class ?? (app?.model === 'animal' || app?.model === 'beast' ? app.model : guessClass(`${man.name} ${man.description ?? ''} ${app?.look ?? ''}`, man.persona ? 'figure' : undefined).id);
    return classe === 'animal' || classe === 'beast' ? 'animal' : 'person';
  }

  /** The animals an individual of this world may be (T830): its kinds with a sheet, the world's and the seed's stock. */
  private animalKinds(): AnimalKind[] {
    const soc = this.soc();
    return [...this.host.modules.values()]
      .map((m) => m.manifest)
      .filter((m) => m.kind === 'entity' && !!m.persona && this.speciesOf(m.id) === 'animal')
      .sort((a, b) => (a.id < b.id ? -1 : 1))
      .map((m) => animalKind(m, soc));
  }

  /** An individual about to be written, with the kind of their species (T830): a person, or an animal that has it already, as they are. */
  fitted<T extends Individual>(p: T): T {
    return this.speciesOf(p.kind) === 'animal' ? fitAnimal(p, this.animalKinds(), this.soc()) : p;
  }

  /**
   * The society is kept coherent (npc/society.ts): at boot the registry is checked and, if
   * something is wrong (relations impossible for the species or the gender, one side only, names
   * alike), repaired and committed; renamed people are renamed in the plots too. No model calls.
   */
  reviewSociety(): string[] {
    const soc = this.soc();
    const read = readPeopleView(this.host.working(), soc);
    // The animals first (T830): each with a kind of its species, in the registry and in the reserve; the places bring them as the registry says.
    const kinds = this.animalKinds();
    const wrong: string[] = [];
    const fit = (p: Individual): Individual => {
      const q = fitAnimal(p, kinds, soc);
      if (q !== p) wrong.push(`${p.name}: ${p.kind} → ${q.kind}`);
      return q;
    };
    const people = { ...read, people: read.people.map(fit), ...(read.reserve ? { reserve: read.reserve.map((n) => ({ ...n, members: n.members.map(fit) })) } : {}) };
    if (!people.people.length && !wrong.length) return [];
    const { people: fixed, fixes: found, renames } = repairSociety(people, (t) => this.speciesOf(t), soc);
    const fixes = [...wrong, ...found];
    if (!fixes.length) return [];
    this.host.write('world/people.json', JSON.stringify(fixed, null, 2) + '\n');
    if (renames.length && this.host.working()[PLOTS_FILE]) this.host.write(PLOTS_FILE, writePlots(applyRenames(readPlots(this.host.working()), renames, soc)));
    this.host.applyWorking();
    this.host.commit(`società: ${fixes.length} correzioni${renames.length ? ` (${renames.length} nomi nuovi)` : ''}`);
    this.host.council.say('arbiter', 'approva', `società: ${fixes.length} correzioni — ${fixes.slice(0, 6).join('; ')}${fixes.length > 6 ? '…' : ''}`, undefined, 'review.society');
    return fixes;
  }

  /**
   * The open plots are kept coherent with the society and the rune canon (reviewPlot): at boot what
   * can be repaired is (beats of people who do not exist, animals that talk, impossible quests), what
   * contradicts the registry or the canon is dropped (the history keeps it). No model calls.
   */
  reviewPlots(): string[] {
    const plots = readPlots(this.host.working());
    if (!plots.length) return [];
    const soc = this.soc();
    const people = readPeopleView(this.host.working(), soc);
    const fixes: string[] = [];
    const kept: Plot[] = [];
    for (const p of plots) {
      if (p.state !== 'active') {
        kept.push(p);
        continue;
      }
      const r = reviewPlot(p, people, wordsOf(this.host.files()), promisedPeople(this.host.files()), soc);
      if (!r.problems.length) kept.push(p);
      else if (r.plot) kept.push(r.plot), fixes.push(`«${p.title}»: ${r.problems.join('; ')}`);
      else fixes.push(`«${p.title}» ritirata: ${r.problems.join('; ')}`);
    }
    if (!fixes.length) return [];
    this.host.write(PLOTS_FILE, writePlots(kept));
    this.host.applyWorking();
    this.host.commit(`trame: ${fixes.length} corrette o ritirate`);
    this.host.council.say('arbiter', 'corregge', `trame: ${fixes.join(' — ')}`.slice(0, 600), 'narrator', 'review.plots');
    return fixes;
  }

  /** The registry entry of an individual, by name (O(1) cached lookup). */
  individualOf(name: string): Individual | undefined {
    return this.cachedIndex().byName.get(name);
  }

  /**
   * An individual the master declares (T376, ADR-0188 §5.2): the Narrator writes them from the archetype `kind`, like `npc.individuate`,
   * with the master's facts as statements to keep (`facts`, a text already clean); the name the master gave is theirs whatever the answer
   * says. What breaks the fourth wall does not go in (the local filter only: the master's words never go to Jev, D54.5). They go in
   * `world/people.json` with where they are (`declared`) and no origin: awaited, until the kernel puts them in the plan of that place
   * (`placeDeclared`). One call of the Narrator, paid by `chi`.
   */
  async declare(d: { facts: string; name?: string; kind: string; place: DeclaredPlace; chi?: string }): Promise<{ ok: true; individual: Individual } | { ok: false; reason: string }> {
    const soc = this.soc();
    const m = this.host.modules.get(d.kind)?.manifest;
    if (!m?.persona) return { ok: false, reason: `«${d.kind}» non è un tipo di abitante` };
    const taken = (n: string) => this.registry().people.some((p) => p.name.toLowerCase() === n.toLowerCase());
    if (d.name && taken(d.name)) return { ok: false, reason: `nel mondo c'è già qualcuno che si chiama ${d.name}` };
    const specie = this.speciesOf(d.kind) ?? 'person';
    let identity: Identity;
    try {
      identity = await individuate(
        this.host.council,
        { name: m.name, description: m.description ?? '', persona: m.persona, specie },
        { place: d.place.place, common: [...this.host.content.items.values()].map((x) => x.name), society: societySummary(this.registry()), facts: d.facts, name: d.name, focus: this.host.focusOn([`kind:${nodeSlug(d.kind)}`]) },
        d.chi,
      );
    } catch (e) {
      return { ok: false, reason: `il Narratore non ha scritto l'individuo: ${(e as Error).message}` };
    }
    identity = this.seen(identity);
    if (d.name && identity.name !== d.name) {
      identity.persona = applyRenames(identity.persona, [[identity.name, d.name]], soc);
      identity.name = d.name;
    }
    if (!d.name && taken(identity.name)) return { ok: false, reason: `nel mondo c'è già qualcuno che si chiama ${identity.name}` };
    const wall = metaBreak(`${identity.persona}\n${identity.story ?? ''}\n${identity.job ?? ''}\n${identity.look}`, wordsOf(this.host.files()), soc.language);
    if (wall) return { ok: false, reason: `l'individuo scritto rompe la quarta parete («${wall}»)` };
    identity.gender ??= guessGender({ name: identity.name, job: identity.job ?? '', family: identity.family ?? [] }, soc);
    const individual: Individual = this.fitted({
      name: identity.name, kind: d.kind, species: specie, gender: identity.gender, job: identity.job || m.name, age: identity.age, family: identity.family ?? [], routine: identity.routine ?? defaultRoutine(identity.job ?? '', soc),
      story: identity.story, place: d.place.place, persona: identity.persona, look: identity.look, ...(identity.glance ? { glance: identity.glance } : {}), carries: identity.carrying,
      ...(identity.wearing.length ? { wears: identity.wearing } : {}),
      declared: d.place,
    });
    const next = addIndividual(this.registry(), individual, (t) => this.speciesOf(t), soc);
    this.host.write('world/people.json', JSON.stringify(next, null, 2) + '\n', 'npc.individuate');
    this.host.applyWorking();
    this.host.commitContent(`persone: ${individual.name}, ${individual.job} (dichiarato dal master)`, 'npc.individuate', 'narrator', d.chi);
    const fam = individual.family.map((f) => `${f.bond} di ${f.name}`).join(', ');
    this.host.council.say('narrator', 'propone', `${individual.name}, ${individual.job}${fam ? `; ${fam}` : ''}: dichiarato dal master, a «${d.place.place}»`, undefined, 'npc.individuate');
    return { ok: true, individual: next.people.find((p) => p.name === individual.name) ?? individual };
  }

  /** A declared individual taken in by a place (T376): the origin of the character of that plan that is them, and the place's name. */
  placeDeclared(name: string, origin: string, place: string): void {
    this.updateIndividual(name, (p) => {
      p.origin = origin;
      p.place = place;
    });
  }

  private updateIndividual(name: string, fn: (p: Individual) => void, by?: Writer): void {
    const people = readPeople(this.host.files(), this.soc());
    const p = people.people.find((x) => x.name === name);
    if (!p) return;
    fn(p);
    this.host.write('world/people.json', JSON.stringify(people, null, 2) + '\n', by);
    this.host.keepFile('world/people.json');
  }

  /**
   * People remember: promises, favours, betrayals, what they saw. Memories are written in the society
   * registry (committed with the next save) and read back whenever they speak.
   */
  rememberAbout(name: string, testo: string, con?: string, peso = 1, viandante?: string): void {
    if (!testo.trim()) return;
    this.updateIndividual(name, (p) => (p.memories = remember(p.memories, { when: this.when(), text: testo.slice(0, 200), ...(con ? { with: con } : {}), ...(viandante ? { wanderer: viandante } : {}), weight: Math.max(1, Math.min(3, peso)) })));
  }

  /**
   * A line an individual said to a wanderer (T664, § 8 point 6): kept with the memories, the last few, so the words said do not go with the
   * session; «Parla» without the Council may say one of them again, and with the Council they open the next talk. Nothing for someone the
   * registry does not know.
   */
  rememberSaid(name: string, wanderer: string, text: string): void {
    if (!text.trim() || !this.individualOf(name)) return;
    this.updateIndividual(name, (p) => (p.said = addSaid(p.said, { wanderer, text, day: this.host.day() })));
  }

  /**
   * A line of an individual's chronicle (T245i, ADR-0343): what they did today, in the world's words and without the subject, written by the
   * kernel with no call. Nothing for someone the registry does not know or who is dead.
   */
  chronicle(name: string, text: string, weight = 1): void {
    if (!text.trim() || !this.individualOf(name) || !alive(this.individualOf(name)!)) return;
    this.updateIndividual(name, (p) => (p.chronicle = addChronicle(p.chronicle, { day: this.host.day(), text, weight })));
  }

  /** The registry written whole (T245i: a day of the calendar), read by the world at once; committed with the next commit. */
  writeRegistry(next: Registry, by?: Writer): void {
    this.host.write('world/people.json', JSON.stringify(next, null, 2) + '\n', by);
    this.host.keepFile('world/people.json');
  }

  /**
   * The bodies of the loaded world take what the registry says of them now (T245i): bonds, trade and day, whose home they share. Who the
   * registry says is dead leaves the world (their origin is taken: the place no longer makes them).
   */
  syncBodies(): void {
    const byName = this.cachedIndex().byName;
    for (const id of this.host.ecs.query('identity')) {
      const identity: Identity = this.host.ecs.get(id, 'identity');
      const p = byName.get(identity.name);
      if (!p) continue;
      if (!alive(p)) {
        const origin = this.host.ecs.get(id, 'origin')?.key;
        if (origin) this.host.consumed.add(origin);
        this.host.ecs.destroy(id);
        continue;
      }
      identity.family = p.family;
      if (p.job && p.job !== identity.job) {
        identity.job = p.job;
        identity.routine = p.routine;
      }
      if (p.livesWith) identity.livesWith = p.livesWith;
      else delete identity.livesWith;
    }
  }

  /** A memory of the wanderer acting now: only they hear of it again (T34). */
  rememberWanderer(name: string, testo: string, peso: number): void {
    const w = this.host.wanderer();
    this.rememberAbout(name, testo, w.name, peso, w.id);
  }

  /** How the world speaks of a wanderer: «il viandante» when alone, their name otherwise. */
  wandererWord(w: NpcWanderer): string {
    return w.id === SOLO && w.name === WANDERER_NAME ? 'il viandante' : w.name;
  }

  /** What someone becomes to the wanderer acting now (friend, sweetheart, spouse, child…): a fact of the world; its kind as an id when who said it knows it (T310b). */
  setBond(name: string, legame: string, kind?: string): void {
    const w = this.host.wanderer();
    this.updateIndividual(name, (p) => {
      // As everywhere in the registry: what this individual is to the other one.
      p.family = [...p.family.filter((f) => wandererOf(f) !== w.id), { name: w.name, bond: legame, ...(kind ? { kind } : {}), wanderer: w.id }];
    });
    const who = this.wandererWord(w);
    this.host.recordRule({ key: `legame|${name}${w.id === SOLO ? '' : `|${w.id}`}`, text: `${name} e ${who}`, possible: true, story: `${name} ora è ${legame} ${who === 'il viandante' ? 'del viandante' : `di ${who}`}.`, effects: ['bond'] }, false);
    this.host.message(`${name} ora è: ${legame}.`, 'good');
  }

  /** What an individual is to the wanderer acting now, if anything. */
  bondOf(name: string): string | undefined {
    const p = this.individualOf(name);
    return p ? bondWith(p, this.host.wanderer().id) : undefined;
  }

  /** The entity of an individual, if they walk the loaded world. */
  entityOf(name: string): Id | undefined {
    return this.host.ecs.query('identity').find((id) => this.host.ecs.get(id, 'identity').name === name);
  }

  /** The entity of a living individual of the loaded world, by name. */
  bodyOfName(): Map<string, Id> {
    const out = new Map<string, Id>();
    for (const id of this.host.ecs.query('identity', 'pos')) {
      const n = this.host.ecs.get(id, 'identity')?.name;
      if (typeof n === 'string' && !out.has(n)) out.set(n, id);
    }
    return out;
  }

  /**
   * A child is born to someone and the wanderer (the Council allowed it): a new individual of the same
   * kind, with the family already written, who will grow up in the same place.
   */
  async birth(parentId: Id, name?: string): Promise<Id | undefined> {
    const soc = this.soc();
    const nb = soc.words.life.newborn;
    const parent: Identity | undefined = this.host.ecs.get(parentId, 'identity');
    const entry = this.host.modules.get(this.host.ecs.get(parentId, 'module')?.id);
    const p = this.host.ecs.get(parentId, 'pos');
    if (!parent || !entry || !p) return undefined;
    const origin = `${this.host.ecs.get(parentId, 'origin')?.key ?? parent.name}#figlio${this.host.worldStamp()}`;
    const gender = name ? guessGender({ name: name, job: '', family: [] }, soc) : hashStr(origin) % 2 ? 'female' : 'male';
    // A name of their own, unlike anyone else's (not "Piccola Berta" beside Berta); none left, nobody is born (T662: no name is coined).
    const taken = this.registry().people.map((x) => x.name);
    const nome = name && !taken.some((t) => similarNames(t, name, soc)) ? name : freshName(this.speciesOf(entry.manifest.id) ?? 'person', gender, taken, origin, soc);
    if (!nome) return undefined;
    const child = this.host.spawnModuleEntity(entry, p.x + 0.7, p.y + 0.4, this.host.ecs.get(parentId, 'chunk')?.key, origin);
    const childRel = soc.words.relations.child ?? SEED_SOCIETY.words.relations.child;
    const child_ = gender === 'female' ? childRel.f : childRel.m;
    const w = this.host.wanderer();
    const other = this.wandererWord(w);
    const ofOther = other === 'il viandante' ? 'del viandante' : `di ${other}`;
    const routine = soc.words.routines.wandererChild.map((r) => ({ when: r.when, does: r.does, where: r.where, ...(r.activity ? { activity: r.activity } : {}) }));
    const identity: Identity = {
      name: nome,
      persona: fillTemplate(gender === 'female' ? nb.wandererPersona.f : nb.wandererPersona.m, { child: nome, parent: parent.name, ofOther }),
      look: nb.look,
      carrying: [],
      wearing: [],
      job: nb.wandererJob,
      age: nb.wandererAge,
      gender,
      family: [{ name: parent.name, bond: child_ }, { name: w.name, bond: child_, wanderer: w.id }],
      routine,
    };
    this.host.ecs.set(child, 'identity', identity);
    const glyph = this.host.ecs.get(child, 'glyph');
    if (glyph) glyph.scale = (glyph.scale ?? 1.1) * 0.6;
    const next = addIndividual(this.registry(), { name: nome, kind: entry.manifest.id, species: this.speciesOf(entry.manifest.id) ?? 'person', gender: gender, job: nb.wandererJob, age: nb.wandererAge, family: identity.family!, routine: identity.routine!, origin: origin, persona: identity.persona, look: identity.look }, (t) => this.speciesOf(t), soc);
    this.host.write('world/people.json', JSON.stringify(next, null, 2) + '\n');
    this.host.applyWorking();
    this.host.commitContent(`nascita: ${nome}, ${child_} di ${parent.name} e ${ofOther}`, 'npc.birth', 'narrator');
    this.rememberWanderer(parent.name, fillTemplate(gender === 'female' ? nb.wandererMemory.f : nb.wandererMemory.m, { child: nome }), 3);
    this.host.message(fillTemplate(gender === 'female' ? nb.wandererMessage.f : nb.wandererMessage.m, { child: nome }), 'good');
    this.host.council.say('narrator', 'approva', `nasce ${nome}, ${child_} di ${parent.name} e ${ofOther}`, undefined, 'npc.birth');
    return child;
  }
}
