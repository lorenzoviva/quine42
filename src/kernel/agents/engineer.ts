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

  /** `onCeiling`: told once, when the ceiling sends the rest of the request to the Council's model. */
  constructor(
    readonly model: string | undefined,
    readonly ceiling = Infinity,
    private onCeiling?: () => void,
  ) {}

  /** The dollars spent on the tier's model. */
  get spent(): number {
    return this.paid;
  }

  /** What the next call of the request takes: the tier's model and who counts it, or nothing (the Council's model). */
  call(): Pick<CallOptions, 'model' | 'onRecord'> {
    if (!this.model) return {};
    if (this.paid + this.dearest > this.ceiling) {
      if (!this.told) this.onCeiling?.();
      this.told = true;
      return {};
    }
    return { model: this.model, onRecord: (r) => this.count(r) };
  }

  private count(r: CallRecord): void {
    const usd = callCost(r, r.day) ?? 0;
    this.paid += usd;
    this.dearest = Math.max(this.dearest, usd);
  }
}
