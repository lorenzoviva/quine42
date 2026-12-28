// Content: what fills the world. Text is cheap, so the Council writes a lot of it: packs of items
// (with categories, weights, effects, tags), recipes and loot tables; things mentioned in
// conversation; individuals behind every NPC archetype.

import type { Schema } from '../ai/models';
import { hashStr } from '../rng';
import { CATEGORY_GLYPHS, normName } from '../content';
import { ITEM_CATEGORIES, type Effect, type ItemDef, type LootTable, type Recipe } from '../types';
import { slug } from './forge';
import type { AgentId, Council } from './council';
import { ITEM_SHAPES, itemShapeModel } from '../modeldirector';
import { internalName, internalValues } from '../internalNames';
import { DECLARED_USES, type DeclaredUse } from '../itemuse';
import { EFFECT_SCHEMA } from './effects';
import { ACTIVITIES, DAY_PHASES, defaultRoutine, inferActivity, OCCASION_NOTE, OCCASIONS, readOpinions, readRepertoire, readTraits, RELATION_KINDS, RELATION_WORDS, RESERVE_WRITE, TRAITS, WHERES, type Activity, type DayPhase, type Gender, type Opinion, type Relation, type RepertoireLine, type RoutineStep, type Species, type Traits, type Where } from '../npc/model';
import { lexiconWords } from '../fourthwall';
import { GLANCE_ASK, GLANCE_FIELD } from '../glance';
import { languageOf } from '../language';
import { CURRENCY_LIMITS, type WorldCurrency } from '../currency';
import { readWorldLexicon, WORLD_WORD_KINDS, worldLexiconErrors, worldLexiconRule, worldOrigin, worldProperNames, type WorldWord } from '../worldlexicon';

/** The places of the things (T310b, `posti`): where a thing is worn or held, as the Narrator's schema lists them. */
const SLOTS = internalValues('posti');

/** The effects an action of a carried thing may have (T489): on the one who carries it, or where they stand. */
const ACTION_EFFECTS = ['message', 'needs', 'create_item', 'light', 'fire', 'state', 'remove_state', 'shield', 'terrain'];
const ACTION_FIELDS = ['type', 'text', 'item', 'quantity', 'name', 'speed', 'weight', 'light', 'radius', 'duration', 'to', 'hunger', 'thirst', 'energy', 'health', 'oxygen'];
const ACTION_EFFECT_SCHEMA: Schema = {
  ...EFFECT_SCHEMA,
  properties: Object.fromEntries(ACTION_FIELDS.map((k) => [k, k === 'type' ? { type: 'STRING', enum: ACTION_EFFECTS } : EFFECT_SCHEMA.properties![k]])),
};

/** What a thing is for (T489, ADR-0251): the use the Narrator gives it, among those the world knows, with what backs it. */
const USE_FIELDS: Record<string, Schema> = {
  use: {
    type: 'STRING',
    enum: [...DECLARED_USES],
    description:
      'what one does with it in the world, one of what the world knows: consume (eaten, drunk, applied to oneself: give effects), wear (worn: give slot), light (lit, it gives light), bag (things go inside: give container), action (something one does with it: give action), craft (it goes into something made: give recipe), decoration (only kept: an ornament, a keepsake, a thing to look at)',
  },
  action: {
    type: 'OBJECT',
    description: 'only for use "action": what the wanderer does with it, and what follows, with the effects the world knows (not only words)',
    properties: { label: { type: 'STRING', description: 'the verb, short, in the language of the world (e.g. «Soffia nel fischietto»)' }, effects: { type: 'ARRAY', items: ACTION_EFFECT_SCHEMA } },
    required: ['label', 'effects'],
  },
  recipe: {
    type: 'OBJECT',
    description: 'only for use "craft": what is made with it; every name exact, of a thing of the world or of this list',
    properties: {
      result: { type: 'STRING', description: 'what is made' },
      with: { type: 'ARRAY', items: { type: 'STRING' }, description: 'the other things used up' },
      tools: { type: 'ARRAY', items: { type: 'STRING' }, description: 'the things needed and not used up' },
      tool: { type: 'BOOLEAN', description: 'true if this thing is a tool of it, not used up' },
    },
    required: ['result'],
  },
};

const ITEM_SCHEMA: Schema = {
  type: 'OBJECT',
  properties: {
    name: { type: 'STRING' },
    description: { type: 'STRING', description: 'what it is and what it is for' },
    glance: GLANCE_FIELD,
    // Categories and shapes are internal since T310 (the prompts are English); an Italian one of the contract 0.1 is still made internal by toItemDef.
    category: { type: 'STRING', enum: internalValues('categorie') },
    weight: { type: 'NUMBER' },
    stack: { type: 'INTEGER' },
    tags: { type: 'ARRAY', items: { type: 'STRING' } },
    effects: { type: 'OBJECT', properties: { hunger: { type: 'NUMBER' }, thirst: { type: 'NUMBER' }, energy: { type: 'NUMBER' }, health: { type: 'NUMBER' }, mana: { type: 'NUMBER' }, oxygen: { type: 'NUMBER', description: 'only an air tank, where the world counts the breath: the breath it gives (up to 100)' } } },
    equippable: { type: 'BOOLEAN' },
    container: { type: 'INTEGER', description: 'only for bags, sacks, baskets, saddlebags carried on oneself: how many things fit inside (2-12)' },
    slot: { type: 'STRING', enum: SLOTS, description: 'only for what is worn or held: where' },
    bonus: { type: 'OBJECT', description: 'only for what is worn or held: what it gives', properties: { defense: { type: 'NUMBER' }, attack: { type: 'NUMBER' }, speed: { type: 'NUMBER', description: 'a multiplier, e.g. 0.95 for a heavy armour, 1.1 for light boots' }, weight: { type: 'NUMBER', description: 'extra carrying weight (backpacks)' }, light: { type: 'NUMBER' }, warmth: { type: 'NUMBER' }, breath: { type: 'NUMBER', description: 'only a suit or a mask that holds air: how many times slower the breath runs out without air (2-10)' }, climb: { type: 'INTEGER', description: 'only a rope, a climbing pick, claws: how high a cliff it lets one climb while worn or held, in quarters of a tile (4-12: 12 is three tiles)' } } },
    look: { type: 'STRING' },
    shape: { type: 'STRING', enum: internalValues('impronte').filter((f) => f !== 'shape'), description: 'the common shape it looks like (one model per shape, coloured like the thing)' },
    ...USE_FIELDS,
  },
  required: ['name', 'description', 'glance', 'category', 'weight', 'stack', 'tags', 'look', 'shape', 'use'],
};

/**
 * The rule of the uses, for the Narrator (T489): every thing gets a use the world knows, or is a decoration; with the places one wears
 * things on, and the things of the world a recipe may name.
 */
export function useRule(places: readonly string[], known: readonly string[]): string {
  return [
    'Every thing needs a use the world knows ("use"), backed by what you give: consume with "effects" (food, drinks, medicines), wear with "slot"' +
      (places.length ? ` (the places of this world: ${places.join(', ')})` : '') +
      ', light (what is lit), bag with "container", action with "action" (its effects do something: light, warmth of a fire, a state, a thing made, the needs; not only words), craft with "recipe" (what is made with it and with what).',
    'decoration only for what is really kept for its looks or as a keepsake (an ornament, a portrait, a letter): at most one thing in five.',
    known.length ? `Things of the world a recipe may name (exact names), besides those of this list: ${known.join(', ')}. If what it makes does not exist, define it too in this list.` : 'If what it makes does not exist, define it too in this list.',
  ].join('\n');
}

interface RawItem {
  name: string;
  description: string;
  /** What one sees of it (T838): the bag and the label show it. */
  glance?: string;
  category: string;
  weight: number;
  stack: number;
  tags: string[];
  /** The list of before T310b (`tag`): `internalAnswer` leaves it, it is also a loot entry's tag. */
  tag?: string[];
  effects?: { hunger?: number; thirst?: number; energy?: number; health?: number; mana?: number; oxygen?: number };
  equippable?: boolean;
  container?: number;
  look: string;
  shape?: string;
  slot?: string;
  bonus?: Record<string, number>;
  /** What it is for (T489): one of `DECLARED_USES`, with what backs it. */
  use?: string;
  action?: { label?: string; effects?: unknown[] };
  recipe?: { result?: string; with?: string[]; tools?: string[]; tool?: boolean };
}

/** The pack's items of an answer: `items`, or `oggetti` of before T310b (not in `internalAnswer`: a plan's `oggetti` are its objects). */
const itemsOf = (r: { items?: RawItem[]; oggetti?: RawItem[] }): RawItem[] => (Array.isArray(r.items) ? r.items : Array.isArray(r.oggetti) ? r.oggetti : []);

export interface Pack {
  items: ItemDef[];
  /** The money of the world, when its things were asked with it (T855): ids of the things of the pack. */
  currency?: WorldCurrency;
  recipes: Recipe[];
  loot: Record<string, LootTable>;
}

const clamp = (v: unknown, lo: number, hi: number, d: number) => (typeof v === 'number' && Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : d);

export function toItemDef(r: RawItem, taken: Set<string>): ItemDef | null {
  if (!r?.name?.trim()) return null;
  let id = `item.${slug(r.name)}`;
  for (let i = 2; taken.has(id); i++) id = `item.${slug(r.name)}-${i}`;
  taken.add(id);
  const named = internalName('categorie', String(r.category ?? ''));
  const category = (ITEM_CATEGORIES as readonly string[]).includes(named) ? (named as ItemDef['category']) : 'misc';
  const e = r.effects ?? {};
  const effects = { hunger: clamp(e.hunger, -50, 60, 0), thirst: clamp(e.thirst, -50, 60, 0), energy: clamp(e.energy, -50, 60, 0), health: clamp(e.health, -50, 60, 0), mana: clamp(e.mana, -50, 60, 0), ...(typeof e.oxygen === 'number' && e.oxygen > 0 ? { oxygen: clamp(e.oxygen, 0, 100, 0) } : {}) };
  const bag = category === 'container' && Number(r.container) >= 2 ? { size: Math.round(clamp(r.container, 2, 12, 4)) } : undefined;
  const hasEffects = Object.values(effects).some((v) => v !== 0);
  // A place or a bonus in the Italian of the contract 0.6 (`testa`, `difesa`) is still the one it means (T310b).
  const slot = internalName('posti', String(r.slot ?? '').toLowerCase().trim());
  const tags = Array.isArray(r.tags) ? r.tags : Array.isArray(r.tag) ? r.tag : [];
  return {
    id,
    name: r.name.trim().slice(0, 40),
    description: String(r.description ?? '').slice(0, 240),
    ...(typeof r.glance === 'string' && r.glance.trim() ? { glance: r.glance.trim() } : {}),
    category,
    weight: clamp(r.weight, 0, 30, 1),
    stack: bag ? 1 : Math.round(clamp(r.stack, 1, 50, 1)),
    tags: [...new Set(tags.map((t) => String(t).toLowerCase().trim()).filter(Boolean).slice(0, 8))],
    glyph: CATEGORY_GLYPHS[category] ?? '•',
    color: `hsl(${hashStr(id) % 360} 60% 66%)`,
    look: String(r.look ?? r.name).slice(0, 200),
    ...((ITEM_SHAPES as readonly string[]).includes(internalName('impronte', r.shape ?? '')) ? { model: itemShapeModel(internalName('impronte', r.shape!)) } : {}),
    equippable: !!r.equippable,
    ...(hasEffects ? { effects } : {}),
    ...(bag ? { container: bag } : {}),
    ...(slot && /^[a-z]{3,12}$/.test(slot) ? { slot } : {}),
    ...(r.bonus && typeof r.bonus === 'object' ? { bonus: Object.fromEntries(Object.entries(r.bonus).filter(([, v]) => typeof v === 'number' && Number.isFinite(v)).map(([k, v]) => [internalName('bonus', k), Math.max(-50, Math.min(50, v as number))])) } : {}),
    // Its use (T489): an action of its own, as the Narrator wrote it (the kernel validates its effects, `settleActions`), or the mark.
    ...(r.action && typeof r.action === 'object' && typeof r.action.label === 'string' && r.action.label.trim() && Array.isArray(r.action.effects) && r.action.effects.length
      ? { actions: [{ id: `uso-${slug(r.action.label).slice(0, 24) || 'usa'}`, label: r.action.label.trim().slice(0, 40), effects: r.action.effects.slice(0, 4) as Effect[] }] }
      : {}),
    ...(declaredUse(r) === 'decoration' ? { decoration: true } : {}),
  };
}

/** The use a thing declares (T489), if it is one the world knows. */
export function declaredUse(r: Pick<RawItem, 'use'> | undefined): DeclaredUse | undefined {
  const u = String(r?.use ?? '').toLowerCase().trim();
  return (DECLARED_USES as readonly string[]).includes(u) ? (u as DeclaredUse) : undefined;
}

/**
 * The recipes the things declare (T489, `use: craft`), in the shape of the Narrator's recipes (`content.recipes`), for `assemblePack` to
 * resolve: the thing used up with the others, or the tool of it.
 */
export function declaredRecipes(items: readonly RawItem[]): unknown[] {
  const out: unknown[] = [];
  for (const r of items) {
    const rec = r?.recipe;
    if (!rec || typeof rec !== 'object' || typeof rec.result !== 'string' || !rec.result.trim() || !r.name?.trim()) continue;
    const names = (v: unknown) => (Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string' && !!x.trim()).slice(0, 4) : []);
    const others = names(rec.with);
    const tools = names(rec.tools);
    const inputs = rec.tool ? others : [r.name, ...others];
    out.push({ name: rec.result, inputs: inputs.map((item) => ({ item, quantity: 1 })), tools: rec.tool ? [r.name, ...tools] : tools, result: { item: rec.result, quantity: 1 } });
  }
  return out;
}

/** Schema for new words the Narrator coins for a non-Earth world's lexicon (`world/lexicon.json`, ADR-0360). */
const WORLD_LEXICON_SCHEMA: Schema = {
  type: 'ARRAY',
  description: 'only when this world is not Earth: new words coined here for food, plants, animals or biological materials (the word, its kind, and once briefly what it is; never explained as a glossary inside item descriptions)',
  items: {
    type: 'OBJECT',
    properties: {
      word: { type: 'STRING', description: 'the coined word or short phrase in the language of the world (e.g. «bacche lunn», «sworkak»)' },
      kind: { type: 'STRING', enum: [...WORLD_WORD_KINDS] },
      note: { type: 'STRING', description: 'briefly, once, what it is (for the lexicon only)' },
    },
    required: ['word', 'kind', 'note'],
  },
};

/** Validates proposed lexicon entries against the universe's seed and existing lexicon. */
function keptWorldWords(c: Council, raw: unknown): WorldWord[] {
  if (!Array.isArray(raw) || !raw.length) return [];
  const files = c.files;
  const existing = readWorldLexicon(files);
  const seedWords = lexiconWords(files['world/lexicon.md'] ?? '');
  const { kept, errors } = worldLexiconErrors(raw, existing, seedWords, languageOf(files));
  if (errors.length) c.say('kernel', 'scarta', `lessico: ${errors.slice(0, 4).join('; ')}`, 'narrator');
  return kept;
}

/** The money of the world, as the Narrator answers it (T855, ADR-0463): its coins by the names of the things. */
const CURRENCY_SCHEMA: Schema = {
  type: 'OBJECT',
  description: 'the money of this world, or that people barter',
  properties: {
    barter: { type: 'BOOLEAN', description: 'true only where nobody uses money: then nothing else' },
    unit: { type: 'STRING', description: 'the name of the unit after a number, in the language of the world («lire», «monete di rame»)' },
    one: { type: 'STRING', description: 'the same of a single one («lira», «moneta di rame»)' },
    coins: {
      type: 'ARRAY',
      items: {
        type: 'OBJECT',
        properties: {
          name: { type: 'STRING', description: 'the exact name of the thing' },
          value: { type: 'INTEGER', description: 'how many units it is worth' },
          purse: { type: 'BOOLEAN', description: 'true for a purse or a bag of money: worth what is in it' },
        },
        required: ['name', 'value'],
      },
    },
  },
};

/** What the Narrator is asked of the money (T855). `where` says which things may be coins. */
const currencyAsk = (where: string): string =>
  [
    `Write in "currency" what people pay with in this world, as its bible and its age tell it: "unit", "one" and the "coins", at most ${CURRENCY_LIMITS.coins - 2}, ${where}: single coins or notes, those one has in a pocket for a loaf, a drink, a day's work; "value" is how many units each is worth, a whole number.`,
    'The smallest coin buys the cheapest thing one sells, and every other value is a multiple of it. What is worth money without being money (a jewel, a stamp, a token of a telephone) is not a coin.',
    'Only where nobody uses money at all "barter" is true, and nothing else is said.',
  ].join('\n');

/** The task that asks a world that does not say its money (T855): once, never in a world that plays. */
export const LIBRARY_CURRENCY_TASK = 'library.currency';

/** The fields of a coin the world lacks: the rest is the same for all of them. */
const COIN_SCHEMA: Schema = {
  type: 'OBJECT',
  properties: { name: { type: 'STRING' }, description: { type: 'STRING', description: 'what it is and what it is for' }, glance: GLANCE_FIELD, look: { type: 'STRING' } },
  required: ['name', 'description', 'glance', 'look'],
};

/** The money of a world that has its things already (T855): the coins among them, and those it lacks, defined here. As the answer says it: the kernel checks. */
export async function writeMoney(c: Council, input: { things: readonly string[]; feedback?: string }, opts: { chi?: string } = {}): Promise<{ currency: unknown; items: RawItem[] }> {
  const r = await c.ask<{ currency?: unknown; items?: unknown }>(
    'narrator',
    LIBRARY_CURRENCY_TASK,
    [
      'The things of this world are written, and nothing says which of them is its money.',
      currencyAsk('by the exact name of a thing of the list below or of one you define in "items"'),
      `THINGS OF THE WORLD: ${input.things.slice(-240).join(', ') || '(none)'}.`,
      'A thing of the list that is a purse or a bag of money counts too, with "purse": true and what is in it as its value. In "items" define only the coins the world lacks (usually all of them, one thing each); none that is in the list.',
      input.feedback ? `THE KERNEL SENT IT BACK: ${input.feedback}` : '',
    ]
      .filter(Boolean)
      .join('\n\n'),
    { type: 'OBJECT', properties: { currency: CURRENCY_SCHEMA, items: { type: 'ARRAY', items: COIN_SCHEMA } }, required: ['currency', 'items'] },
    { data: { things: [...input.things], ...(input.feedback ? { feedback: input.feedback } : {}) }, temperature: 0.5, ...(opts.chi ? { chi: opts.chi } : {}) },
  );
  const items = (Array.isArray(r.items) ? r.items : []).flatMap((o): RawItem[] => {
    const x = (o && typeof o === 'object' ? o : {}) as Partial<RawItem>;
    if (typeof x.name !== 'string' || !x.name.trim()) return [];
    // A coin weighs next to nothing and piles up; it looks like a coin until the Sculptor makes it (`shape-coin`).
    return [{ name: x.name, description: String(x.description ?? x.name), ...(typeof x.glance === 'string' ? { glance: x.glance } : {}), look: String(x.look ?? x.name), category: 'misc', weight: 0.01, stack: 50, tags: [], shape: 'coin' }];
  });
  return { currency: r.currency, items: items.slice(0, CURRENCY_LIMITS.coins) };
}

/** A pack of new items with recipes and loot tables, cross-checked by the Physicist and the Arbiter. */
export async function itemPack(
  c: Council,
  opts: { count: number; existing: string[]; hints: string[]; tags: string[]; places?: string[]; breath?: boolean; currency?: boolean; chi?: string },
): Promise<{ items: RawItem[]; recipes: unknown[]; loot: unknown; lexicon: WorldWord[]; currency?: unknown }> {
  const files = c.files;
  const nonEarth = worldOrigin(files).nonEarth;
  const existingLex = nonEarth ? readWorldLexicon(files) : [];
  const properNames = nonEarth ? worldProperNames(files) : [];
  const glances = (o: RawItem) => c.glanceFault(o.glance);
  const askItems = (feedback = '') =>
    c.ask<{ items?: RawItem[]; oggetti?: RawItem[]; lexicon?: unknown[]; currency?: unknown }>(
      'narrator',
      'content.items',
      [
        `Invent ${opts.count} things for this world, of the kind often found in houses, workshops, fields and woods (Project Zomboid style: many common, useful, believable things; few rare ones).`,
        `Vary the categories: food, drinks, medicines, tools, weapons, materials, lights, clothing, containers, misc.`,
        opts.breath
          ? 'In this world bodies count their breath (out of air oxygen runs out): include oxygen canisters/tanks (use "consume" with effects.oxygen up to 100) and wearable breathing gear (pressurized suits, helmets or masks with slot and bonus.breath 2-10, use "wear").'
          : 'When the world has diving, mines or airless spots, breathing masks/suits may carry bonus.breath (2-10) and air canisters effects.oxygen (up to 100).',
        nonEarth ? worldLexiconRule(existingLex, properNames) : '',
        opts.hints.length ? `Include, if consistent with the world: ${opts.hints.join(', ')}.` : '',
        opts.existing.length ? `They exist already (do not repeat them): ${opts.existing.slice(-80).join(', ')}.` : '',
        `"effects" (from -50 to 60; oxygen up to 100) only for what is consumed: hunger/thirst/energy/health/oxygen restored. "stack": how many stack (1 for tools and weapons). "weight" in units (the wanderer carries 20). "tags": words useful to find and combine them, like the common ones (in Italian e.g. cucina, legno, metallo, erbe, bottega, contadino). Common tags to use: ${opts.tags.join(', ')}.`,
        // What every thing is for (T489, ADR-0251): the tools and the materials of a pack go into its recipes (written next).
        useRule(opts.places ?? [], []),
        'Tools and materials are mostly "craft": the recipes written next will use them.',
        // The money of the world (T855), once, with its first things.
        opts.currency && `${currencyAsk('by the exact names of things of this list, where you write each of them')} A coin stacks to 50 and weighs 0.01; its "use" is "decoration", which does not count in the one of five.`,
        feedback && `The Arbiter objected: ${feedback}`,
      ]
        .filter(Boolean)
        .join('\n'),
      { type: 'OBJECT', properties: { items: { type: 'ARRAY', items: ITEM_SCHEMA }, ...(nonEarth ? { lexicon: WORLD_LEXICON_SCHEMA } : {}), ...(opts.currency ? { currency: CURRENCY_SCHEMA } : {}) }, required: ['items', ...(opts.currency ? ['currency'] : [])] },
      { data: { ...opts, nonEarth, lexiconWords: existingLex.map((w) => w.word), feedback }, temperature: 0.95, ...(opts.chi ? { chi: opts.chi } : {}) },
    );
  const first = await askItems();
  let items = itemsOf(first);
  let currency = first.currency;
  let newWords = nonEarth ? keptWorldWords(c, first.lexicon) : [];
  c.say('narrator', 'propone', `${items.length} oggetti: ${items.slice(0, 8).map((o) => o.name).join(', ')}${items.length > 8 ? '…' : ''}`);

  // The Physicist checks weights, stacks and effects against what the things are.
  const phys = await c.ask<{ fixes: Array<{ name: string; weight?: number; stack?: number; effects?: RawItem['effects']; note?: string }> }>(
    'physicist',
    'content.physics',
    `Check the weight, stack and effects of these things: fix only what is physically inconsistent (an anvil does not weigh 1, an axe does not stack, bread does not give 60 energy or oxygen, a small air canister gives 30-50 oxygen and a full tank 80-100).\n${items.map((o) => `${o.name}: weight ${o.weight}, stack ${o.stack}, effects ${JSON.stringify(o.effects ?? {})}`).join('\n')}`,
    {
      type: 'OBJECT',
      properties: {
        fixes: {
          type: 'ARRAY',
          items: { type: 'OBJECT', properties: { name: { type: 'STRING' }, weight: { type: 'NUMBER' }, stack: { type: 'INTEGER' }, effects: ITEM_SCHEMA.properties!.effects, note: { type: 'STRING' } }, required: ['name'] },
        },
      },
      required: ['fixes'],
    },
    { data: { items }, temperature: 0.2, ...(opts.chi ? { chi: opts.chi } : {}) },
  );
  for (const fix of phys.fixes ?? []) {
    const it = items.find((o) => o.name === fix.name);
    if (!it) continue;
    if (typeof fix.weight === 'number') it.weight = fix.weight;
    if (typeof fix.stack === 'number') it.stack = fix.stack;
    if (fix.effects) it.effects = fix.effects;
  }
  if (phys.fixes?.length) c.say('physicist', 'corregge', phys.fixes.slice(0, 4).map((f) => `${f.name}${f.note ? `: ${f.note}` : ''}`).join('; '), 'narrator');

  const review = await c.ask<{ approved: boolean; problems: Array<{ agent: AgentId; problem: string }> }>(
    'arbiter',
    'content.review',
    `Are these things consistent with the world (age, tone, technology${nonEarth ? ', non-Earth lexicon: flag any ordinary terrestrial fruit, fish, plant, animal or organic material name' : ''})? Point out only the ones out of place.\n${items.map((o) => `${o.name} (${o.category}): ${o.description}`).join('\n')}`,
    { type: 'OBJECT', properties: { approved: { type: 'BOOLEAN' }, problems: { type: 'ARRAY', items: { type: 'OBJECT', properties: { agent: { type: 'STRING', enum: ['narrator'] }, problem: { type: 'STRING' } }, required: ['agent', 'problem'] } } }, required: ['approved', 'problems'] },
    { data: { items, nonEarth }, temperature: 0.2, ...(opts.chi ? { chi: opts.chi } : {}) },
  );
  // In non-Earth worlds, also check terrestrial names via validator floor + closed decision `items.earthNames` (ADR-0360).
  const earthIssues = nonEarth ? await c.earthItemNames(items, newWords, opts.chi) : [];
  const allIssues = [
    ...(!review.approved && review.problems?.length ? review.problems.map((p) => p.problem) : []),
    ...earthIssues.map((e) => e.reason),
  ];
  if (allIssues.length) {
    // What one sees of a thing (T838) goes back with what else does; alone it would not be worth a pack: the local rule mends it.
    const issues = [...allIssues, ...items.flatMap((o) => (glances(o) ? [`${o.name}: ${glances(o)}`] : []))].join('; ');
    c.say(earthIssues.length && review.approved ? 'kernel' : 'arbiter', 'obietta', issues, 'narrator');
    const retry = await askItems(issues);
    items = itemsOf(retry);
    currency = retry.currency ?? currency;
    if (nonEarth) newWords = keptWorldWords(c, [...newWords, ...(Array.isArray(retry.lexicon) ? retry.lexicon : [])]);
    c.say('narrator', 'corregge', `${items.length} oggetti riscritti`);
  } else c.say('arbiter', 'approva', 'Gli oggetti appartengono al mondo.');

  const names = [...opts.existing, ...items.map((o) => o.name)];
  // The things of the pack that wait for a recipe (T489): those to craft, and those with no other use.
  const crafted = items.filter((o) => declaredUse(o) === 'craft' || (!declaredUse(o) && !o.effects && !o.slot && !o.container && !o.action)).map((o) => o.name);
  const rec = await c.ask<{ recipes: unknown[]; loot: unknown }>(
    'narrator',
    'content.recipes',
    [
      `Write 6-10 crafting recipes using ONLY these things (exact names): ${names.slice(-120).join(', ')}.`,
      'Each recipe: inputs consumed, tools needed but not consumed, one result. They must make sense (rope + stick → a rough fishing rod, only if it exists).',
      crafted.length ? `Each of these must go into at least one recipe, as an input or a tool: ${crafted.join(', ')}.` : '',
      'Then "loot": tables of what is found where. Suggested keys (in Italian): comune, cucina, cassa, bottega, terreno, contadino, bosco. Each entry picks by "tag" (a category or a tag of the things) or by "item" (exact name), with a weight.',
    ].join('\n'),
    {
      type: 'OBJECT',
      properties: {
        recipes: {
          type: 'ARRAY',
          items: {
            type: 'OBJECT',
            properties: {
              name: { type: 'STRING' },
              inputs: { type: 'ARRAY', items: { type: 'OBJECT', properties: { item: { type: 'STRING' }, quantity: { type: 'INTEGER' } }, required: ['item', 'quantity'] } },
              tools: { type: 'ARRAY', items: { type: 'STRING' } },
              result: { type: 'OBJECT', properties: { item: { type: 'STRING' }, quantity: { type: 'INTEGER' } }, required: ['item', 'quantity'] },
            },
            required: ['name', 'inputs', 'result'],
          },
        },
        loot: {
          type: 'ARRAY',
          items: {
            type: 'OBJECT',
            properties: {
              table: { type: 'STRING' },
              entries: { type: 'ARRAY', items: { type: 'OBJECT', properties: { tag: { type: 'STRING' }, item: { type: 'STRING' }, weight: { type: 'NUMBER' } }, required: ['weight'] } },
            },
            required: ['table', 'entries'],
          },
        },
      },
      required: ['recipes', 'loot'],
    },
    { data: { names }, temperature: 0.6, ...(opts.chi ? { chi: opts.chi } : {}) },
  );
  c.say('narrator', 'propone', `${(rec.recipes ?? []).length} ricette e ${Array.isArray(rec.loot) ? rec.loot.length : 0} tabelle di bottino`);
  return { items, recipes: rec.recipes ?? [], loot: rec.loot ?? [], lexicon: newWords, ...(opts.currency ? { currency } : {}) };
}

/**
 * Things someone talked about that do not exist yet: the Narrator defines them, coherently, each with its use (T489): `places` the places
 * one wears things on in this world, `known` things of the world a recipe may name, `feedback` the reasons of a definition sent back.
 */
export async function defineItems(
  c: Council,
  names: string[],
  context: string,
  opts: { places?: string[]; known?: string[]; feedback?: string } = {},
): Promise<{ items: RawItem[]; lexicon: WorldWord[] }> {
  if (!names.length) return { items: [], lexicon: [] };
  const files = c.files;
  const nonEarth = worldOrigin(files).nonEarth;
  const existingLex = nonEarth ? readWorldLexicon(files) : [];
  const r = await c.ask<{ items?: RawItem[]; oggetti?: RawItem[]; lexicon?: unknown[] }>(
    'narrator',
    'content.define',
    [
      `In the world people talked about: ${names.join(', ')} (${context}). Define each one as a thing of the world, consistent with the bible. If something cannot exist in this world, leave it out.`,
      nonEarth ? 'This world is not Earth: when a new thing introduces a word of this world for food, a plant, an animal or an organic material, add it to "lexicon" ({ word, kind, note }), never explaining it like a glossary in descriptions.' : '',
      useRule(opts.places ?? [], opts.known ?? []),
      opts.feedback ? `The kernel sent these back, give them a use the world knows: ${opts.feedback}` : '',
    ]
      .filter(Boolean)
      .join('\n'),
    { type: 'OBJECT', properties: { items: { type: 'ARRAY', items: ITEM_SCHEMA }, ...(nonEarth ? { lexicon: WORLD_LEXICON_SCHEMA } : {}) }, required: ['items'] },
    { data: { names, context, nonEarth, lexiconWords: existingLex.map((w) => w.word), ...(opts.feedback ? { feedback: opts.feedback } : {}) }, temperature: 0.6 },
  );
  const items = itemsOf(r);
  const lexicon = nonEarth ? keptWorldWords(c, r.lexicon) : [];
  if (items.length) c.say('narrator', 'propone', `nuovi oggetti nel mondo: ${items.map((o) => o.name).join(', ')}`);
  return { items, lexicon };
}

/**
 * Raw model output → typed pack. Names in recipes and loot are resolved against all known items; the recipes the things declare (`use:
 * craft`, T489) join those of the pack. `declared`: the use each thing said, by id, for the reason the validator gives.
 */
export function assemblePack(raw: { items: RawItem[]; recipes: unknown[]; loot: unknown }, known: Map<string, string>, taken: Set<string>): Pack & { declared: Map<string, DeclaredUse> } {
  const declared = new Map<string, DeclaredUse>();
  const items = raw.items
    .map((r) => {
      const d = toItemDef(r, taken);
      const u = declaredUse(r);
      if (d && u) declared.set(d.id, u);
      return d;
    })
    .filter((d): d is ItemDef => !!d);
  const ids = new Map(known);
  for (const d of items) ids.set(normName(d.name), d.id);
  // Models rarely repeat names exactly ("Pane" for "Pagnotta di pane"): exact first, then by containment.
  const resolve = (name: unknown): string | undefined => {
    const n = normName(String(name ?? ''));
    if (!n) return undefined;
    if (ids.has(n)) return ids.get(n);
    let best: [string, number] | undefined;
    for (const [k, id] of ids) {
      if (!(k.includes(n) || n.includes(k)) || Math.min(k.length, n.length) < 3) continue;
      const score = Math.abs(k.length - n.length);
      if (!best || score < best[1]) best = [id, score];
    }
    return best?.[0];
  };
  const recipes: Recipe[] = [];
  for (const r of [...((raw.recipes ?? []) as Array<any>), ...(declaredRecipes(raw.items) as Array<any>)]) {
    const inputs = (r?.inputs ?? []).map((i: any) => ({ item: resolve(i?.item), count: Math.round(clamp(i?.quantity, 1, 10, 1)) }));
    const out = resolve(r?.result?.item);
    const tools = (r?.tools ?? []).map(resolve).filter(Boolean);
    if (!out || !inputs.length || inputs.some((i: any) => !i.item) || inputs.some((i: any) => i.item === out)) continue;
    recipes.push({ id: `ricetta.${slug(String(r.name))}-${recipes.length}`, name: String(r.name).slice(0, 50), inputs, tools, output: { item: out, count: Math.round(clamp(r?.result?.quantity, 1, 10, 1)) } });
  }
  const loot: Record<string, LootTable> = {};
  for (const t of (Array.isArray(raw.loot) ? raw.loot : []) as Array<any>) {
    const key = slug(String(t?.table ?? ''));
    const entries = (t?.entries ?? [])
      .map((v: any) => (v?.item ? { item: resolve(v.item), weight: clamp(v.weight, 0.1, 100, 1) } : { tag: String(v?.tag ?? '').toLowerCase(), weight: clamp(v?.weight, 0.1, 100, 1) }))
      .filter((v: any) => v.item || v.tag);
    if (key && entries.length) loot[key] = { rolls: [1, 3], entries };
  }
  return { items, recipes: dedupeRecipes(recipes), loot, declared };
}

/** The same recipe said twice (by the pack and by a thing's own `recipe`): the first one. */
function dedupeRecipes(list: Recipe[]): Recipe[] {
  const seen = new Set<string>();
  return list.filter((r) => {
    const key = `${r.inputs.map((i) => `${i.item}×${i.count}`).sort().join('+')}|${[...(r.tools ?? [])].sort().join(',')}|${r.output.item}`;
    return !seen.has(key) && !!seen.add(key);
  });
}

export interface Identity {
  name: string;
  persona: string;
  look: string;
  /** What one sees of them in passing (T838): the text of the label. */
  glance?: string;
  carrying: string[];
  /** What they wear on the head, the torso and the back (T353, ADR-0181): names of garments, the common ones first; empty if the card says nothing. */
  wearing: string[];
  /** Their place in society (ADR-0018). */
  job?: string;
  gender?: Gender;
  age?: string;
  family?: Relation[];
  routine?: RoutineStep[];
  story?: string;
  /** Their character and what they think (T245h, ADR-0341): what weighs at a fork and what the sheet says. */
  traits?: Traits;
  opinions?: Opinion[];
  /** Whose home they share (T245i): a spouse who moved in with the other. */
  livesWith?: string;
  /** Their repertoire (T664, ADR-0348): short lines of their own for an occasion, said whole when the Council is not there. */
  repertoire?: RepertoireLine[];
}

/** The repertoire of an individual (T664, ADR-0348): short lines of their own, each for an occasion, said whole when the Council is not there. */
const LINES_SCHEMA: Schema = {
  type: 'ARRAY',
  description: `6-10 short lines of their own, each for an occasion (${OCCASIONS.map((o) => `${o}: ${OCCASION_NOTE[o]}`).join('; ')}), in the language of the world, in their voice: whole sentences said to anyone, with no name of whoever they speak to and nothing that needs a question before it`,
  items: { type: 'OBJECT', properties: { on: { type: 'STRING', enum: [...OCCASIONS] }, text: { type: 'STRING', description: 'one short sentence, at most 120 characters' } }, required: ['on', 'text'] },
};

const INDIVIDUAL_SCHEMA: Schema = {
  type: 'OBJECT',
  properties: {
    name: { type: 'STRING' },
    persona: { type: 'STRING' },
    look: { type: 'STRING' },
    glance: GLANCE_FIELD,
    carries: { type: 'ARRAY', items: { type: 'STRING' } },
    wears: { type: 'ARRAY', items: { type: 'STRING' }, description: 'what they wear on the head, the torso and the back, 0-3 garments by name: the common ones that exist when they fit, else new ones' },
    job: { type: 'STRING' },
    gender: { type: 'STRING', enum: ['male', 'female'] },
    age: { type: 'STRING', description: 'young, adult, old…, in the language of the world' },
    story: { type: 'STRING', description: 'two sentences: where they come from, what happened to them' },
    // T245h: the character on closed axes and a few opinions of their world.
    traits: { type: 'OBJECT', description: 'their character, each axis from -1 to 1 (0 is ordinary): only those that stand out', properties: Object.fromEntries(TRAITS.map((t) => [t, { type: 'NUMBER' }])) },
    opinions: {
      type: 'ARRAY',
      description: '0-4 opinions they hold about things, people or powers of their world (never of ours)',
      items: { type: 'OBJECT', properties: { about: { type: 'STRING', description: 'what it is about, a few words of the world' }, text: { type: 'STRING', description: 'what they think, one short sentence in the language of the world' }, strength: { type: 'INTEGER', description: '1 mild, 2 firm, 3 they will not hear otherwise' } }, required: ['about', 'text', 'strength'] },
    },
    family: {
      type: 'ARRAY',
      items: {
        type: 'OBJECT',
        properties: {
          name: { type: 'STRING' },
          bond: { type: 'STRING', description: 'what THIS individual is to that person, in their gender, a word of the world (in Italian: madre, padre, figlia, figlio, sorella, fratello, moglie, marito, amica, amico, rivale, maestra, apprendista, padrone of an animal, animale of an owner…)' },
          // The kind of the bond as an id (T310b): the word is the world's, the kind is what the kernel checks.
          kind: { type: 'STRING', enum: [...RELATION_KINDS], description: 'the kind of the bond' },
        },
        required: ['name', 'bond', 'kind'],
      },
    },
    // T664: the repertoire, written with the individual in the same call.
    lines: LINES_SCHEMA,
    routine: {
      type: 'ARRAY',
      description: 'their day: 4 entries, one per moment',
      // The values are internal since T310 (the prompts are English); an Italian one is still taken internal (internalName).
      items: { type: 'OBJECT', properties: { when: { type: 'STRING', enum: internalValues('momenti') }, does: { type: 'STRING', description: 'what they do, short, in the language of the world (e.g. "impasta il pane")' }, where: { type: 'STRING', enum: internalValues('dove') }, activity: { type: 'STRING', enum: internalValues('attivita'), description: 'the gesture one sees them make' } }, required: ['when', 'does', 'where', 'activity'] },
    },
  },
  required: ['name', 'persona', 'look', 'glance', 'carries', 'job', 'gender', 'family', 'routine'],
};

/** What the Narrator must know of relations for this species (the kernel repairs the rest). */
function relationRules(specie: Species): string {
  return [
    `In "family" each bond says what YOU are to that person, in the form of your gender, with its kind: {"name": "Tazio", "bond": "figlia", "kind": "child"} means you are Tazio's daughter. Kinds: ${RELATION_KINDS.join(', ')}; the words of the world (Italian): ${RELATION_WORDS.join(', ')}.`,
    specie === 'animal'
      ? 'It is an ANIMAL: no trades of a person (the "job" is what it does: catches mice, keeps watch), no human relatives, masters or apprentices. With a person it can only be "pet" (of an owner: one only), "friend" or "rival"; parent, child, sibling only with other animals of its kind.'
      : 'It is a PERSON: an animal is not their relative nor their apprentice; of an animal they can be "owner" (the animal has only one). At most one father, one mother and one spouse.',
    'The name must be new: different, also in its first word, from those of the people already known (no "Elias il Giovane" next to "Elias il Vecchio", no "Ombroso" next to "Ombra").',
  ].join('\n');
}

/**
 * Behind every archetype there are individuals: a name, a past, their own pockets — and a place in
 * society: a job, a family related to the people already known, a daily routine.
 */
export async function individuate(c: Council, archetype: { name: string; description: string; persona: string; specie?: Species }, ctx: { place: string; common: string[]; society?: string; avoid?: string[]; focus?: string[]; facts?: string; name?: string; feedback?: string }, chi?: string): Promise<Identity> {
  const specie = archetype.specie ?? 'person';
  const r = await c.ask<{ name: string; persona: string; look: string; glance?: string; carries: string[]; wears?: string[]; job?: string; gender?: string; age?: string; story?: string; storia?: string; traits?: unknown; opinions?: unknown; lines?: unknown; family?: Array<{ name: string; bond: string; kind?: string }>; routine?: Array<{ when: string; does: string; where: string; activity?: string; action?: string }> }>(
    'narrator',
    'npc.individuate',
    [
      `Create an individual of this kind of character: «${archetype.name}» (${archetype.description}), ${specie === 'animal' ? 'an animal' : 'a person'}.`,
      `Sheet of the kind:\n${archetype.persona}`,
      `Place where they are: ${ctx.place || 'unknown'}.`,
      // An individual the master declared (T376, ADR-0188 §5.2): the facts given are kept as they are, the rest is the Narrator's.
      ctx.facts ? `The master of the world has decided who this individual is: keep every fact as it is said (their name, trade, family, secret, where they live) and add only what is missing.${ctx.name ? ` Their name is «${ctx.name}».` : ''}\nThe facts: «${ctx.facts}»` : '',
      ctx.society ? `THE SOCIETY OF THE WORLD\n${ctx.society}` : '',
      'Give them a proper name, a short character and a story of their own (not generic), a gender (male or female), a trade, a detail of their look, and 3-6 things they carry consistent with their life (tools of the trade, food, keepsakes, small things).',
      specie === 'animal' ? 'An animal wears nothing: "wears" is empty.' : 'In "wears" what they wear on the head, the torso and the back (a hat, a tunic or an apron, a cloak or a shawl): 0-3 garments by name, of their trade and their means, the common ones that exist when they fit; an empty list if they wear nothing worth a word.',
      'Put them into society: give them a family (1-3 bonds) and, when it makes sense, bind them to people already known using EXACTLY their names (the miller\'s daughter, the mechanic\'s brother, the barmaid\'s rival: the trades of your world); they may also name relatives not met yet. If among the people named and never met there is one that fits this kind, you can be that very one (use their name).',
      relationRules(specie),
      ctx.avoid?.length ? `Names already taken or too similar, NOT to use: ${ctx.avoid.join(', ')}.` : '',
      ctx.feedback ? `Your answer came back, write them again: ${ctx.feedback}` : '',
      'Describe their day in "routine": morning, day, evening, night — what they do and where (home, work, square, about).',
      specie === 'animal' ? '' : `Give them a character in "traits" (${TRAITS.join(', ')}: from -1 to 1, only the axes that stand out) and, if they have any, 1-4 opinions of their world in "opinions" (what they think of a power, a neighbour, a custom, strangers: they change what they do, not only what they say).`,
      `Prefer common things that exist already when they make sense: ${ctx.common.slice(0, 60).join(', ')}.`,
      specie === 'animal' ? 'In "lines" an animal has only its sounds and gestures, written as one sees them (in Italian: «Scodinzola e ti annusa le mani.»).' : 'In "lines" their repertoire: 6-10 short sentences of their own, in their voice, for the occasions of the schema; whole, said to anyone, with no name of whoever they speak to (the world says them when nobody asks them anything).',
      'In "persona" write the sheet in the second person, in the language of the world (in Italian "Sei …"): how you speak, what you want, who your dear ones are, what you know and believe of your world (its legends, your way). You are a person of the world: you know nothing of games, code or simulations.',
    ]
      .filter(Boolean)
      .join('\n'),
    INDIVIDUAL_SCHEMA,
    { data: { archetype, ctx }, temperature: 1, focus: ctx.focus, ...(chi ? { chi } : {}) },
  );
  const job = String(r.job ?? '').slice(0, 40);
  const routine = (r.routine ?? [])
    // The `azione` of the schema of before is `action` once ported: the activity.
    .map((s) => (s && typeof s === 'object' ? { ...s, when: internalName('momenti', String(s.when)), where: internalName('dove', String(s.where)), activity: s.activity === undefined && s.action === undefined ? undefined : internalName('attivita', String(s.activity ?? s.action)) } : s))
    .filter((s) => (DAY_PHASES as string[]).includes(s?.when) && s?.does)
    .map((s) => {
      const where = ((WHERES as string[]).includes(s.where) ? s.where : 'about') as Where;
      const does = String(s.does).slice(0, 60);
      return { when: s.when as DayPhase, does, where, activity: (ACTIVITIES as readonly string[]).includes(s.activity ?? '') ? (s.activity as Activity) : inferActivity(does, where) };
    });
  const gender = typeof r.gender === 'string' ? internalName('specie', r.gender) : undefined;
  // `storia` is not in internalAnswer (it is `history` in the bible): an answer of before still says it.
  const story = r.story ?? r.storia;
  return {
    name: String(r.name ?? archetype.name).slice(0, 40),
    persona: String(r.persona ?? archetype.persona),
    look: String(r.look ?? ''),
    ...(typeof r.glance === 'string' && r.glance.trim() ? { glance: r.glance.trim() } : {}),
    carrying: (r.carries ?? []).map(String).slice(0, 8),
    // An animal wears nothing, whatever the card says (T353).
    wearing: specie === 'animal' ? [] : (Array.isArray(r.wears) ? r.wears : []).filter((n) => typeof n === 'string' && n.trim()).map((n) => String(n).trim().slice(0, 60)).slice(0, 3),
    job,
    gender: gender === 'male' || gender === 'female' ? gender : undefined,
    age: r.age ? String(r.age).slice(0, 20) : undefined,
    story: story ? String(story).slice(0, 300) : undefined,
    // The kind of a bond as the schema says it (T310b); without it, the society reads the word (repairSociety).
    family: (r.family ?? []).filter((f) => f?.name && f?.bond).slice(0, 4).map((f) => ({ name: String(f.name).slice(0, 40), bond: String(f.bond).toLowerCase().slice(0, 20), ...(typeof f.kind === 'string' && (RELATION_KINDS as readonly string[]).includes(f.kind) ? { kind: f.kind } : {}) })),
    routine: DAY_PHASES.map((q) => routine.find((s) => s.when === q) ?? defaultRoutine(job).find((s) => s.when === q)!),
    ...(specie !== 'animal' && readTraits(r.traits) ? { traits: readTraits(r.traits) } : {}),
    ...(specie !== 'animal' && readOpinions(r.opinions) ? { opinions: readOpinions(r.opinions)!.slice(0, 4) } : {}),
    ...(readRepertoire(r.lines) ? { repertoire: readRepertoire(r.lines) } : {}),
  };
}

/** The task of the reserve of the individuals at the Genesis (T664, ADR-0348): the Narrator writes nuclei ahead, for a region and the commons. */
export const PEOPLE_TASK = 'genesis.people';

/** The first letters of the names of the lands asked at once (T743), one lane each: the common ones of a name shared out evenly. */
export const NAME_LANES: readonly string[] = ['AFLPV', 'BEMRZ', 'CGNSH', 'DIOTUJ'];

/** The task of the enrichment that writes nuclei for a land whose reserve is ending (T666, ADR-0350). */
export const LIBRARY_PEOPLE_TASK = 'library.people';

/** The commons in the schema of the reserve: the land outside the regions. */
export const PEOPLE_COMMONS = 'commons';

/**
 * Genesis (T664, ADR-0348; docs/design/mondo-dalla-libreria.md § 8): the Narrator writes nuclei of the reserve for a land of the world (a region,
 * or the commons): two to four individuals bound to each other (a family, a workshop), of the kinds of inhabitant the world has, each whole as at
 * their individuation and with their repertoire. Nobody is placed now: the kernel puts each nucleus in a place it composes, once. What is written
 * badly goes back with the reasons in `feedback` (`reserveErrors`); `taken` are the names already written, which no new one may be like. The
 * nuclei as they come, with `lines` as `repertoire`: the kernel reads them without trusting them.
 */
export async function drawNuclei(
  c: Council,
  input: {
    land: { name: string; description: string; environment?: string; settles: boolean };
    kinds: Array<{ id: string; name: string; description: string; species: Species }>;
    fits: string[];
    common: string[];
    society?: string;
    taken: string[];
    want: number;
    feedback?: string;
    /**
     * The people somebody already named (T667, ADR-0351: a promise of the world): one nucleus has them among its members, with these very
     * names, and the line said of them.
     */
    must?: ReadonlyArray<{ name: string; line?: string }>;
    /** A kind of inhabitant nobody of the world is yet (T669, the author's answer 2 A of T659): the first nucleus has one of them among its members. */
    kind?: { id: string; name: string };
    /** Asked together with other lands (T743): the first letters its names begin with, so that two answers at once do not choose the same. */
    initials?: string;
  },
  opts: { task?: string; chi?: string } = {},
): Promise<unknown[]> {
  const member: Schema = {
    type: 'OBJECT',
    properties: { kind: { type: 'STRING', enum: input.kinds.map((k) => k.id), description: 'the kind of inhabitant they are' }, ...(INDIVIDUAL_SCHEMA.properties ?? {}) },
    required: ['kind', ...(INDIVIDUAL_SCHEMA.required ?? []), 'lines'],
  };
  const schema: Schema = {
    type: 'OBJECT',
    properties: {
      nuclei: {
        type: 'ARRAY',
        items: {
          type: 'OBJECT',
          properties: {
            fits: { type: 'STRING', enum: input.fits, description: 'the role of the building they live or work in (dwelling, shop, craft, inn, farm…), or the environment they belong to' },
            members: { type: 'ARRAY', description: `${RESERVE_WRITE.members[0]}-${RESERVE_WRITE.members[1]} individuals bound to each other`, items: member },
          },
          required: ['members'],
        },
      },
    },
    required: ['nuclei'],
  };
  const raw = await c.ask<{ nuclei?: unknown }>(
    'narrator',
    opts.task ?? PEOPLE_TASK,
    [
      `Write ${input.want} nuclei of people who live in this land of the world, before anyone meets them: «${input.land.name}»${input.land.environment ? ` [${input.land.environment}]` : ''} — ${input.land.description || 'no description'}.${input.land.settles ? ' It is a settled land: families, workshops, a tavern.' : ' Few live here: a farm, a family of herders, a hermit with an animal.'}`,
      `A nucleus is ${RESERVE_WRITE.members[0]}-${RESERVE_WRITE.members[1]} individuals bound to each other (a family, a master and an apprentice, a household with its animal), who will live in the same house: every one of them has a bond with another of the nucleus, using EXACTLY their names, and no bond with anyone outside it. Say in "fits" the building they live or work in (the baker's family by an oven: "craft" or "shop"; a family at home: "dwelling"), or leave it out when any house fits.${input.land.settles && input.want > 1 ? ' Its houses are many and each wants its own household: most of them families at home, each with a surname no other has.' : ''}`,
      `The kinds of inhabitant of the world (each individual is one of them):\n${input.kinds.map((k) => `- ${k.id}: «${k.name}», ${k.species === 'animal' ? 'an animal' : 'a person'} — ${k.description}`).join('\n')}`,
      'Every individual as when one meets them: a proper name, a short character and a story of their own (not generic), a gender, a trade, a detail of their look, 3-6 things they carry, what they wear, their day, their character and opinions, and the sheet in "persona" in the second person, in the language of the world (in Italian "Sei …"); they know nothing of games, code or simulations.',
      relationRules('person'),
      `In "lines" each one's repertoire: 6-10 short sentences of their own, in their voice, for the occasions (${OCCASIONS.map((o) => `${o}: ${OCCASION_NOTE[o]}`).join('; ')}); whole, said to anyone, with no name of whoever they speak to. An animal's lines are its sounds and gestures as one sees them.`,
      input.society ? `THE SOCIETY OF THE WORLD\n${input.society}` : '',
      input.must?.length ? `People already named in the world, who live here and are awaited: the first nucleus has them among its members, with EXACTLY these names (the others of the nucleus are their family or their household): ${input.must.map((m) => `«${m.name}»${m.line ? ` (${m.line})` : ''}`).join(', ')}.` : '',
      input.kind ? `Nobody of the kind ${input.kind.id} («${input.kind.name}») lives in the world yet: the first nucleus has one of them among its members (kind "${input.kind.id}"), with a proper name of their own; the others of the nucleus are their family, their household or their companions at work.` : '',
      input.taken.length ? `Names already written, NOT to use nor to echo (also in their first word): ${input.taken.slice(0, 150).join(', ')}.` : '',
      input.initials ? `Other lands are written at this very moment: here the first names begin with one of these letters: ${[...input.initials].join(', ')}.` : '',
      `Prefer common things that exist already when they make sense: ${input.common.slice(0, 60).join(', ')}.`,
      input.feedback ? `SOME NUCLEI WERE INVALID, write others in their place: ${input.feedback}` : '',
    ]
      .filter(Boolean)
      .join('\n\n'),
    schema,
    { data: { land: input.land, kinds: input.kinds, taken: input.taken, want: input.want, common: input.common, ...(input.must?.length ? { must: input.must } : {}), ...(input.kind ? { kind: input.kind.id } : {}) }, temperature: 1, ...(opts.chi ? { chi: opts.chi } : {}) },
  );
  // The values of the routine as the individuation reads them (an Italian one is taken internal), the lines as the repertoire.
  const steps = (r: unknown) => (Array.isArray(r) ? r : []).map((s) => (s && typeof s === 'object' ? { ...s, when: internalName('momenti', String((s as Record<string, unknown>).when)), where: internalName('dove', String((s as Record<string, unknown>).where)), ...((s as Record<string, unknown>).activity !== undefined ? { activity: internalName('attivita', String((s as Record<string, unknown>).activity)) } : {}) } : s));
  return (Array.isArray(raw.nuclei) ? raw.nuclei : []).flatMap((n) => {
    if (!n || typeof n !== 'object') return [];
    const o = n as Record<string, unknown>;
    const members = (Array.isArray(o.members) ? o.members : []).map((m) => {
      if (!m || typeof m !== 'object') return m;
      const { lines, routine, gender, story, storia, ...rest } = m as Record<string, unknown>;
      const g = typeof gender === 'string' ? internalName('specie', gender) : undefined;
      return { ...rest, ...(g ? { gender: g } : {}), ...((story ?? storia) !== undefined ? { story: story ?? storia } : {}), routine: steps(routine), repertoire: lines };
    });
    return [{ ...(typeof o.fits === 'string' && o.fits ? { fits: o.fits } : {}), members }];
  });
}

/** The repertoire of the individuals the world has already (T669, the round of the library on the universes of before, ADR-0354). */
export const LIBRARY_REPERTOIRE_TASK = 'library.repertoire';

/**
 * The round of the library (T669, ADR-0354; docs/design/mondo-dalla-libreria.md § 8 and § 13, L11): the individuals of a universe born before
 * the repertoire (T664) have none, and without the Council they would say nothing of their own. The Narrator writes theirs, a few at a time, from
 * what the world already says of each (their sheet, their trade, their story): short whole lines for the occasions, in their voice. The answer as it
 * comes, `lines` as `repertoire`: the kernel reads it without trusting it.
 */
export async function writeRepertoires(
  c: Council,
  input: { people: Array<{ name: string; kind: string; species: Species; persona?: string; job?: string; story?: string }> },
  opts: { chi?: string } = {},
): Promise<Array<{ name: string; repertoire: unknown }>> {
  const schema: Schema = {
    type: 'OBJECT',
    properties: {
      people: {
        type: 'ARRAY',
        items: { type: 'OBJECT', properties: { name: { type: 'STRING', enum: input.people.map((p) => p.name) }, lines: LINES_SCHEMA }, required: ['name', 'lines'] },
      },
    },
    required: ['people'],
  };
  const raw = await c.ask<{ people?: unknown }>(
    'narrator',
    LIBRARY_REPERTOIRE_TASK,
    [
      'These individuals live in the world already: write the repertoire of each, what they say when nobody asks them anything.',
      input.people
        .map((p) => `- «${p.name}» (${p.kind}, ${p.species === 'animal' ? 'an animal' : 'a person'})${p.job ? `, ${p.job}` : ''}${p.persona ? ` — ${p.persona.slice(0, 400)}` : ''}${p.story ? ` Story: ${p.story.slice(0, 300)}` : ''}`)
        .join('\n'),
      `In "lines" each one's repertoire: 6-10 short sentences of their own, in their voice, for the occasions (${OCCASIONS.map((o) => `${o}: ${OCCASION_NOTE[o]}`).join('; ')}); whole, said to anyone, with no name of whoever they speak to, coherent with what is said of them above and adding no new fact of the world. An animal's lines are its sounds and gestures as one sees them.`,
      'They know nothing of games, code or simulations. Every individual of the list, with EXACTLY their name.',
    ].join('\n\n'),
    schema,
    { data: { people: input.people.map((p) => p.name) }, temperature: 0.9, ...(opts.chi ? { chi: opts.chi } : {}) },
  );
  return (Array.isArray(raw.people) ? raw.people : []).flatMap((p) => (p && typeof p === 'object' && typeof (p as Record<string, unknown>).name === 'string' ? [{ name: String((p as Record<string, unknown>).name), repertoire: (p as Record<string, unknown>).lines }] : []));
}

/** The task of the round over the texts of a universe born before the glances (T838, ADR-0458): never in a world that plays. */
export const LIBRARY_GLANCE_TASK = 'library.glance';

/**
 * What one sees of the people, the places and the things a world has already (T838): the Narrator writes a glance each, from what the world says of
 * them (`glanceround.ts`), many in a call. What comes back with a fault goes once more with the reasons (`feedback`); the kernel checks every one.
 */
export async function writeGlances(
  c: Council,
  input: { targets: ReadonlyArray<{ id: string; kind: 'person' | 'animal' | 'thing' | 'place'; name: string; text: string }>; feedback?: string },
  opts: { chi?: string } = {},
): Promise<Map<string, string>> {
  const ids = input.targets.map((t) => t.id);
  const raw = await c.ask<{ glances?: unknown }>(
    'narrator',
    LIBRARY_GLANCE_TASK,
    [
      `These people, places and things are in the world already. For each write "glance": ${GLANCE_ASK}.`,
      'It is what the wanderer reads on them as they pass, under their name: of a person or an animal how they look, not their trade said as such, not what they are doing (the world says it beside); of a thing how it stands there, never how it works; of a place what one finds before oneself on arriving, without people, for at night there may be nobody. It is read every time, by day and by night. Take it only from what is said of each below: no detail of your own, one sentence is enough.',
      input.targets.map((t) => `- ${t.id} · ${t.kind} · «${t.name}»: ${t.text.replace(/\s+/g, ' ').slice(0, 500)}`).join('\n'),
      input.feedback ? `SOME CAME BACK, write these again: ${input.feedback}` : '',
      'Every one of the list, with its exact id.',
    ]
      .filter(Boolean)
      .join('\n\n'),
    {
      type: 'OBJECT',
      properties: { glances: { type: 'ARRAY', items: { type: 'OBJECT', properties: { id: { type: 'STRING', enum: ids }, glance: { type: 'STRING' } }, required: ['id', 'glance'] } } },
      required: ['glances'],
    },
    { data: { targets: input.targets, ...(input.feedback ? { feedback: input.feedback } : {}) }, temperature: 0.7, ...(opts.chi ? { chi: opts.chi } : {}) },
  );
  const out = new Map<string, string>();
  for (const g of Array.isArray(raw.glances) ? raw.glances : []) {
    const o = (g && typeof g === 'object' ? g : {}) as Record<string, unknown>;
    if (typeof o.id === 'string' && ids.includes(o.id) && typeof o.glance === 'string' && o.glance.trim() && !out.has(o.id)) out.set(o.id, o.glance.trim());
  }
  return out;
}

/** Task of the regeneration that renames terrestrial library items of a non-Earth universe into its lexicon (ADR-0360). */
export const LIBRARY_RENAME_ITEMS_TASK = 'library.renameItems';

export interface RenamedItemDraft {
  id: string;
  name: string;
  description: string;
  /** What one sees of it (T838). */
  glance?: string;
  look: string;
}

/**
 * Renames a batch of terrestrial items in a non-Earth universe's library (`--rigenera oggetti`, ADR-0360): keeps every item's id and
 * mechanical role, replaces its terrestrial name, description and look with words of the world's lexicon, and coins new lexicon entries
 * when needed.
 */
export async function renameItems(
  c: Council,
  input: {
    items: Array<{ id: string; name: string; category: string; description: string; look?: string; reason: string }>;
    taken: string[];
    feedback?: string;
  },
  opts: { chi?: string } = {},
): Promise<{ items: RenamedItemDraft[]; lexicon: WorldWord[] }> {
  if (!input.items.length) return { items: [], lexicon: [] };
  const files = c.files;
  const existingLex = readWorldLexicon(files);
  const properNames = worldProperNames(files);
  const schema: Schema = {
    type: 'OBJECT',
    properties: {
      items: {
        type: 'ARRAY',
        items: {
          type: 'OBJECT',
          properties: {
            id: { type: 'STRING', enum: input.items.map((i) => i.id) },
            name: { type: 'STRING', description: 'new name in the language of this world (at most 40 chars)' },
            description: { type: 'STRING', description: 'short description in the language of this world (at most 240 chars, never a glossary)' },
            glance: GLANCE_FIELD,
            look: { type: 'STRING', description: 'short visual appearance for its model (at most 200 chars)' },
          },
          required: ['id', 'name', 'description', 'glance', 'look'],
        },
      },
      lexicon: WORLD_LEXICON_SCHEMA,
    },
    required: ['items'],
  };
  const raw = await c.ask<{ items?: unknown; lexicon?: unknown }>(
    'narrator',
    LIBRARY_RENAME_ITEMS_TASK,
    [
      'These items already exist in this non-Earth universe, but their names sound terrestrial. Rewrite ONLY the name, description, glance and look of each item into the language and lexicon of this world, keeping its exact "id" and what it is for (food stays food, drink stays drink, medicine stays medicine, fiber/material stays material).',
      worldLexiconRule(existingLex, properNames),
      input.items.map((it) => `- ${it.id} · «${it.name}» [${it.category}]: ${it.description}${it.look ? ` (aspetto: ${it.look})` : ''} — motivo: ${it.reason}`).join('\n'),
      input.taken.length ? `Existing item names not to duplicate: ${input.taken.slice(0, 120).join(', ')}.` : '',
      input.feedback ? `SOME NAMES WERE SENT BACK, rewrite them: ${input.feedback}` : '',
    ]
      .filter(Boolean)
      .join('\n\n'),
    schema,
    { data: { items: input.items, lexiconWords: existingLex.map((w) => w.word), taken: input.taken, ...(input.feedback ? { feedback: input.feedback } : {}) }, temperature: 0.9, ...(opts.chi ? { chi: opts.chi } : {}) },
  );
  const list = Array.isArray(raw.items) ? raw.items : [];
  const items: RenamedItemDraft[] = [];
  for (const x of list) {
    if (!x || typeof x !== 'object') continue;
    const o = x as Record<string, unknown>;
    if (typeof o.id !== 'string' || typeof o.name !== 'string') continue;
    items.push({ id: o.id, name: o.name.trim(), description: String(o.description ?? '').trim(), ...(typeof o.glance === 'string' && o.glance.trim() ? { glance: o.glance.trim() } : {}), look: String(o.look ?? o.name).trim() });
  }
  return { items, lexicon: keptWorldWords(c, raw.lexicon) };
}
