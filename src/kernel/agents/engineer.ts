// The Engineer's tier (T777, ADR-0424): how far the master goes for the model that writes the code of the world (`ai.engineerTier`), chosen at
// the Genesis and in the lobby and fixed while a match is under way, as the structures' Sculptor (`sculptor.ts`, T398). It holds for the three
// tasks that write Lua (`ENGINEER_TASKS`); every other task stays on the Council's model. A tier says a model and the most a request spends on it.

import type { CallOptions } from './council';
import { reachesClaude, type AiRoute } from './sculptor';
import { priceOf } from '../ai/prices';
import { callCost, type CallRecord } from '../ai/usage';

export type EngineerTier = 'standard' | 'strong' | 'max';
export const ENGINEER_TIERS: readonly EngineerTier[] = ['standard', 'strong', 'max'];

/** The tasks the tier is about: the code of the Forge, its repair, a mechanic. */
export const ENGINEER_TASKS: readonly string[] = ['forge.code', 'forge.fix', 'mechanic.design'];

/** The model of a tier above `standard`: on Google's key only Gemini; where Claude is reached (OpenRouter, the direct route) a Claude of the adapters' lists. */
export const ENGINEER_MODELS: Readonly<Record<Exclude<EngineerTier, 'standard'>, { google: string; claude: string }>> = {
  strong: { google: 'gemini-3.8-flash', claude: 'claude-sonnet-5-5' },
  max: { google: 'gemini-4-argon', claude: 'claude-opus-5-6' },
};

/** The most a request (a thing forged, a repair, a mechanic) spends on the tier's model, in dollars; `standard` has none, as ever. */
export const ENGINEER_CEILING: Readonly<Record<Exclude<EngineerTier, 'standard'>, number>> = { strong: 0.25, max: 0.6 };

/**
 * Where a request for a mechanic is answered in turns (T788, ADR-0446), by the model that answers and its tier: the turns it has and the most
 * the request spends. Only where the Engineer's bench (T787, lab/banco/ingegnere/README.md) found the mended loop better than one warned call:
 * at `max` on Opus 5.6 (12 comparisons to 3, the ceiling of the tier) and at `standard` on Haiku 5.5 (13 to 2). At `strong` it lost
 * (Sonnet 5.5, 4 to 11) and on Google's models it was not better (Flash-Lite, T788): there the request is one warned call, as before.
 */
export const ENGINEER_TURNS: Readonly<Record<string, { tier: EngineerTier; turns: number; ceiling: number; usual: number }>> = {
  // `usual`: what a mechanic in turns cost at that bench, in dollars at the list price (2.4 turns on Opus, 3.9 on Haiku).
  'claude-opus-5-6': { tier: 'max', turns: 8, ceiling: ENGINEER_CEILING.max, usual: 0.43 },
  'claude-haiku-5-5': { tier: 'standard', turns: 6, ceiling: 0.1, usual: 0.014 },
};

/** The turns of a request at a tier when `model` answers it, or undefined: one call. */
export function engineerTurns(tier: EngineerTier, model: string | undefined): { turns: number; ceiling: number; usual: number } | undefined {
  const row = model ? ENGINEER_TURNS[model] : undefined;
  return row && row.tier === tier ? { turns: row.turns, ceiling: row.ceiling, usual: row.usual } : undefined;
}

/** A tier as it came (universe.json, the wire): one of the three, else `standard`. */
export const repairEngineerTier = (v: unknown): EngineerTier => (typeof v === 'string' && (ENGINEER_TIERS as readonly string[]).includes(v) ? (v as EngineerTier) : 'standard');

/**
 * The model the Engineer writes with, where it is not the Council's: undefined at `standard`, and where the Council's own model is dearer than
 * the tier's (a tier never lowers what the master already chose, nor the master's minimum of it).
 */
export function engineerModel(textModel: string, route: AiRoute, tier: EngineerTier, date?: string): string | undefined {
  if (tier === 'standard') return undefined;
  const model = ENGINEER_MODELS[tier][reachesClaude(route) ? 'claude' : 'google'];
  return (priceOf(textModel, date)?.output ?? 0) > (priceOf(model, date)?.output ?? 0) ? undefined : model;
}

/**
 * One request to the Engineer, with its corrections: what its calls spent on the tier's model, and what the next one takes. Before each call,
 * if what is spent and one more as dear as the dearest so far would pass the ceiling, the Council's model goes on: the request ends as at
 * `standard`, never cut in the middle. A single answer cannot be stopped halfway: the first call is always the tier's.
 */
export class EngineerRequest {
  private paid = 0;
  private dearest = 0;
  private told = false;

  /**
   * `onCeiling`: told once, when the ceiling sends the rest of the request to the Council's model. `counted` (T788): what the Council's own
   * model spends is counted too, for a request in turns at `standard`, which has a ceiling where a single call has none.
   */
  constructor(
    readonly model: string | undefined,
    readonly ceiling = Infinity,
    private onCeiling?: () => void,
    private readonly counted = false,
  ) {}

  /** The dollars spent on the tier's model. */
  get spent(): number {
    return this.paid;
  }

  /** Whether `n` more calls as dear as the dearest so far would pass the ceiling (T788: a loop of turns asks before each). */
  short(n = 1): boolean {
    return this.paid + n * this.dearest > this.ceiling;
  }

  /** What the next call of the request takes: the tier's model and who counts it, or nothing (the Council's model). */
  call(): Pick<CallOptions, 'model' | 'onRecord'> {
    if (!this.model && !this.counted) return {};
    if (this.short()) {
      if (!this.told) this.onCeiling?.();
      this.told = true;
      return {};
    }
    return { ...(this.model ? { model: this.model } : {}), onRecord: (r) => this.count(r) };
  }

  private count(r: CallRecord): void {
    const usd = callCost(r, r.day) ?? 0;
    this.paid += usd;
    this.dearest = Math.max(this.dearest, usd);
  }
}

/** Hard character ceiling of the Engineer's world context block (items, placeable modules, sounds), kept in the prompt so the system head stays cached. */
export const ENGINEER_CONTEXT_LIMIT = 4_800;

export interface EngineerItemEntry {
  id: string;
  name: string;
  category: string;
  slot?: string;
  equippable?: boolean;
  bonus?: Record<string, number>;
}

export interface EngineerPlaceableEntry {
  id: string;
  name: string;
  unique?: boolean;
}

export interface EngineerContext {
  items: string[];
  placeables: string[];
  sounds: string[];
  text: string;
}

const ITEMS_HEAD = 'Items of the world (use these exact ids with inventory.* and items.*): ';
const PLACES_HEAD = 'Placeable modules (use these exact ids with world.place): ';

const SOUNDS_HEAD = 'Sounds of the world (use these exact names with world.sound): ';

const flat = (s: unknown, max: number): string =>
  String(s ?? '')
    .replace(/[\s\u0000-\u001f\u007f]+/g, ' ')
    .trim()
    .slice(0, max);

const hintTokens = (text: string | undefined): string[] =>
  !text
    ? []
    : [
        ...new Set(
          text
            .toLowerCase()
            .normalize('NFD')
            .replace(/[\u0300-\u036f]/g, '')
            .split(/[^a-z0-9]+/)
            .filter((w) => w.length >= 3),
        ),
      ];

function relevance(haystack: string, tokens: readonly string[]): number {
  if (!tokens.length) return 0;
  const norm = haystack
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
  let score = 0;
  for (const t of tokens) if (norm.includes(t)) score++;
  return score;
}

function packLine(head: string, entries: readonly string[], budget: number): { kept: string[]; line: string } {
  if (!entries.length) {
    const none = `${head}none.`;
    return { kept: [], line: none.length <= budget ? none : none.slice(0, Math.max(0, budget)) };
  }
  const kept: string[] = [];
  let used = head.length;
  for (let i = 0; i < entries.length; i++) {
    const e = entries[i];
    const rem = entries.length - (i + 1);
    const sep = kept.length ? 2 : 0;
    const suffix = rem > 0 ? ` (+${rem} more)` : '';
    if (used + sep + e.length + suffix.length <= budget) {
      kept.push(e);
      used += sep + e.length;
    } else break;
  }
  const dropped = entries.length - kept.length;
  const body = kept.length ? `${kept.join(', ')}${dropped > 0 ? ` (+${dropped} more)` : ''}` : dropped > 0 ? `(+${dropped} more)` : 'none.';
  const line = `${head}${body}`;
  return { kept, line: line.length <= budget ? line : line.slice(0, Math.max(0, budget)) };
}

/**
 * Selects the items, the placeable modules (`world.place`) and, where the world has any, the sounds (`world.sound`, T784) the Engineer sees in the changing part of `forge.code`, `forge.fix` and
 * `mechanic.design`, within a strict character ceiling (`ENGINEER_CONTEXT_LIMIT`). `hint` (e.g. the request) only ranks existing world entries
 * when a large world exceeds the ceiling and is never copied into the output; only sanitized kernel metadata enters the prompt.
 */
export function buildEngineerContext(
  items: readonly EngineerItemEntry[],
  placeables: readonly EngineerPlaceableEntry[],
  opts: { hint?: string; limit?: number; sounds?: readonly string[] } = {},
): EngineerContext {
  const limit = Math.max(200, Math.floor(opts.limit ?? ENGINEER_CONTEXT_LIMIT));
  const tokens = hintTokens(opts.hint);

  const cleanItems = items
    .map((d) => {
      const id = flat(d.id, 64);
      const name = flat(d.name, 64);
      const category = flat(d.category || 'misc', 24);
      const slot = d.slot ? flat(d.slot, 24) : '';
      const bonusEntries = d.bonus ? Object.entries(d.bonus).filter(([, v]) => typeof v === 'number' && Number.isFinite(v)) : [];
      const bonus = bonusEntries.length ? ` ${JSON.stringify(Object.fromEntries(bonusEntries))}` : '';
      const formatted = `${name} = ${id}${slot ? ` [${slot}]` : ''} (${category})${bonus}`;
      return { id, name, category, worn: !!(d.equippable || slot || bonusEntries.length), score: relevance(`${id} ${name} ${category} ${slot}`, tokens), formatted };
    })
    .filter((d) => d.id && d.name);

  // Order: (1) hint matches, (2) wearable/equipped/bonus items, (3) round-robin across categories so no single category crowds out the rest.
  const matchedItems = cleanItems.filter((d) => d.score > 0).sort((a, b) => b.score - a.score || a.id.localeCompare(b.id));
  const wornItems = cleanItems.filter((d) => d.score === 0 && d.worn).sort((a, b) => a.id.localeCompare(b.id));
  const byCat = new Map<string, typeof cleanItems>();
  for (const d of cleanItems) {
    if (d.score > 0 || d.worn) continue;
    const list = byCat.get(d.category) ?? [];
    list.push(d);
    byCat.set(d.category, list);
  }
  const cats = [...byCat.keys()].sort();
  for (const cat of cats) byCat.get(cat)!.sort((a, b) => a.id.localeCompare(b.id));
  const restItems: typeof cleanItems = [];
  for (let round = 0; ; round++) {
    let added = false;
    for (const cat of cats) {
      const entry = byCat.get(cat)![round];
      if (entry) {
        restItems.push(entry);
        added = true;
      }
    }
    if (!added) break;
  }
  const orderedItems = [...matchedItems, ...wornItems, ...restItems].map((d) => d.formatted);

  const orderedPlaceables = placeables
    .map((p) => {
      const id = flat(p.id, 64);
      const name = flat(p.name, 64);
      return { id, name, unique: !!p.unique, score: relevance(`${id} ${name}`, tokens), formatted: `${name} = ${id}${p.unique ? ' (unique)' : ''}` };
    })
    .filter((p) => p.id && p.name)
    .sort((a, b) => b.score - a.score || Number(a.unique) - Number(b.unique) || a.id.localeCompare(b.id))
    .map((p) => p.formatted);

  // The sounds first, within a sixth of the room: short names, and few.
  const orderedSounds = (opts.sounds ?? [])
    .map((s) => flat(s, 64))
    .filter(Boolean)
    .map((s) => ({ s, score: relevance(s, tokens) }))
    .sort((a, b) => b.score - a.score || a.s.localeCompare(b.s))
    .map((e) => e.s);
  const s1 = orderedSounds.length ? packLine(SOUNDS_HEAD, orderedSounds, Math.floor(limit / 6)) : undefined;

  const avail = limit - 1 - (s1 ? s1.line.length + 1 : 0); // '\n' between the lines
  const placeShare = Math.max(PLACES_HEAD.length + 12, Math.floor(avail * 0.3));
  const p1 = packLine(PLACES_HEAD, orderedPlaceables, Math.min(placeShare, avail - ITEMS_HEAD.length - 12));
  const i1 = packLine(ITEMS_HEAD, orderedItems, avail - p1.line.length);
  const p2 = p1.kept.length < orderedPlaceables.length ? packLine(PLACES_HEAD, orderedPlaceables, avail - i1.line.length) : p1;
  return { items: i1.kept, placeables: p2.kept, sounds: s1?.kept ?? [], text: `${i1.line}\n${p2.line}${s1 ? `\n${s1.line}` : ''}` };
}
