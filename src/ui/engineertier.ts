// The Engineer's tier as the master chooses it (T777, ADR-0424): three tiers beside the structures' Sculptor (`sculptortier.ts`), in the Genesis
// and in the lobby, each with the model that writes the code on this route, what a request costs and the most it spends. The choice goes in
// `universe.json → ai.engineerTier` with the other knobs and is fixed while a match is under way (ADR-0133).

import { engineerTiers, TIER_NAMES } from '../kernel/coefficients';
import type { EngineerTier } from '../kernel/agents/engineer';
import type { AiRoute } from '../kernel/agents/sculptor';
import type { AiConfig } from '../kernel/types';
import { usd } from '../kernel/ai/prices';
import { el } from './dom';
import { modelName } from './sculptortier';

export interface EngineerPicker {
  select: HTMLSelectElement;
  note: HTMLElement;
  /** The labels again, after a change of what they depend on (the Council's model, who pays). */
  refresh: (ai: Pick<AiConfig, 'textModel'>, payer: string) => void;
  value: () => EngineerTier;
}

/** The select of the tiers and the note under it; `route` where the page knows it (else Google's), `payer`: who pays a request, in words. */
export function engineerPicker(id: string, value: EngineerTier, route: AiRoute | undefined, onChange: () => void): EngineerPicker {
  const select = el('select', { id }, ...(Object.keys(TIER_NAMES) as EngineerTier[]).map((t) => el('option', { value: t }, TIER_NAMES[t]))) as HTMLSelectElement;
  select.value = value;
  const note = el('div', { class: 'note tier-note' });
  const refresh = (ai: Pick<AiConfig, 'textModel'>, payer: string) => {
    const views = engineerTiers(ai, route ?? 'google');
    const dollars = (v: number) => `$${v.toFixed(2)}`;
    const most = (ceiling: number | undefined) => (ceiling === undefined ? '' : `, al più ${dollars(ceiling)}`);
    for (const v of views) {
      const option = (Array.from(select.children) as HTMLOptionElement[]).find((o) => o.value === v.tier);
      if (option) option.textContent = `${v.name} · ${modelName(v.model)} · circa ${usd(v.perRequest)} a richiesta${most(v.ceiling)}`;
    }
    const chosen = views.find((v) => v.tier === select.value) ?? views[0];
    note.textContent =
      `Ingegnere ${chosen.name}: il codice delle cose nuove, le riparazioni e le meccaniche le scrive ${modelName(chosen.model)}${chosen.ceiling === undefined ? ', il modello del Concilio' : ''}. ` +
      `Una richiesta, con una correzione, costa circa ${usd(chosen.perRequest)}` +
      (chosen.ceiling === undefined ? '' : `; arrivata al tetto di ${dollars(chosen.ceiling)}, continua il modello del Concilio`) +
      // A mechanic in turns (T788): its own cost and its own ceiling, past which nobody goes on.
      (chosen.turns ? `. Una meccanica la scrive a turni, fino a ${chosen.turns.turns}, provandola sul banco: circa ${usd(chosen.turns.usual)}, al più ${dollars(chosen.turns.ceiling)}` : '') +
      `; ${payer}`;
  };
  select.onchange = onChange;
  return { select, note, refresh, value: () => select.value as EngineerTier };
}
