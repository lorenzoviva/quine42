// T590 (D/T577, ADR-0293): sulla via di Google lo Scultore delle strutture e delle importanti è Argon fino al 30/11 e Gemini 4 Neon dall'1/12,
// quando il prezzo di Argon raddoppia; OpenRouter e la via diretta ad Anthropic restano su Opus 5.5. Il prezzo di Neon è letto sulla pagina di Google.
import { describe, expect, it } from 'vitest';
import { DEFAULT_SCULPTORS, modelFor, sculptorsOn } from '../src/kernel/agents/sculptor';
import { NEON_READ_ON, PRICES, priceOf } from '../src/kernel/ai/prices';
import { claudeFor } from '../src/kernel/ai/anthropic';
import { hourlyEstimate, implicitCacheShare, LOW_DETAIL, pricedAiModels, sculptorTiers, structureCost } from '../src/kernel/coefficients';
import { readConfig, repairAiSettings } from '../src/kernel/universe';
import { bundledFiles } from '../src/kernel/bundle';
import { classOf } from '../src/mj/classes';
import { modelName } from '../src/ui/sculptortier';

const NEON = 'gemini-4-neon';
const ARGON = 'gemini-4-argon';
const OPUS = 'claude-opus-5-5';
const structure = classOf('structure')!;
const req = { id: 'struttura-forte-huge', nome: 'forte', aspetto: 'un forte', classe: 'structure', taglia: 'huge' as const };

describe('Neon come Scultore delle strutture sulla via di Google dall’1/12', () => {
  it('fino al 30/11 Argon, dall’1/12 Neon, anche per le importanti delle taglie rare; il resto com’è', () => {
    for (const day of ['2026-11-29', '2026-11-30']) {
      const g = sculptorsOn({}, 'google', day);
      expect(g).toMatchObject({ structure: ARGON, important: ARGON });
      expect(modelFor(req, structure, g, day), day).toBe(ARGON);
    }
    for (const day of ['2026-12-01', '2027-06-01']) {
      const g = sculptorsOn({}, 'google', day);
      expect(g).toMatchObject({ structure: NEON, important: NEON });
      for (const taglia of ['large', 'huge', 'gargantuan'] as const) expect(modelFor({ ...req, taglia }, structure, g, day), `${day} ${taglia}`).toBe(NEON);
      for (const k of ['simple', 'figure', 'artist', 'musician'] as const) expect(g[k]).toBe(DEFAULT_SCULPTORS[k]);
    }
  });

  it('OpenRouter e la via diretta ad Anthropic restano su Opus dall’1/12; Neon non va mai su OpenRouter', () => {
    for (const route of ['openrouter', 'anthropic'] as const) {
      expect(sculptorsOn({}, route, '2026-12-01')).toMatchObject({ structure: OPUS, important: OPUS });
      expect(sculptorsOn({}, route, '2026-11-30').structure).toBe(ARGON);
    }
    // Sulla via diretta una chiamata per Neon risponde il Claude del suo rango.
    expect(claudeFor(NEON)).toBe(OPUS);
  });

  it('ciò che il master ha scelto resta: Low Detail e un modello della lobby; Argon scritto dalla lobby è ancora il predefinito', () => {
    const day = '2026-12-02';
    expect(sculptorsOn(LOW_DETAIL.sculptors, 'google', day)).toMatchObject({ structure: LOW_DETAIL.sculptors.structure, important: LOW_DETAIL.sculptors.important });
    expect(sculptorsOn({ structure: 'gemini-3.8-flash' }, 'google', day)).toMatchObject({ structure: 'gemini-3.8-flash', important: NEON });
    expect(sculptorsOn({ structure: ARGON, important: ARGON }, 'google', day)).toMatchObject({ structure: NEON, important: NEON });
    // Un modello che Google non ha torna al predefinito, che dall'1/12 è Neon.
    expect(sculptorsOn({ structure: OPUS }, 'google', day).structure).toBe(NEON);
  });

  it('il prezzo letto sulla pagina di Google, con la data: 3 / 0,15 / 15 $ al milione, nessun cambio detto, solo la cache implicita', () => {
    expect(NEON_READ_ON).toBe('2026-11-29');
    expect(PRICES[NEON]).toEqual({ input: 3.0, output: 15.0, cached: 0.15 });
    expect(priceOf(`models/${NEON}`, '2027-01-01')).toEqual(PRICES[NEON]);
    expect(PRICES[NEON].storage).toBeUndefined();
  });

  // Il varco di Gemini ammette i modelli dei prezzi: `tests/sicurezza/gemini.test.ts` (V-002) lo prova anche per Neon.
  it('la lobby non lo offre per una classe (OpenRouter non l’ha): è il predefinito della via di Google, e la lobby lo nomina', () => {
    expect(pricedAiModels()).not.toContain(NEON);
    expect(repairAiSettings({ sculptors: { structure: NEON } }).settings.sculptors).toBeUndefined();
    expect(modelName(NEON)).toBe('Neon');
  });

  it('dall’1/12 una struttura costa meno con Neon che con Argon, e la stima della lobby lo dice', () => {
    expect(implicitCacheShare(NEON)).toBeLessThan(0.1);
    const after = '2026-12-01';
    expect(structureCost(NEON, after)).toBeGreaterThan(0);
    expect(structureCost(NEON, after)).toBeLessThan(structureCost(ARGON, after));
    // Prima dell'1/12 Argon costa meno: per questo lo scambio è datato.
    expect(structureCost(ARGON, '2026-11-30')).toBeLessThan(structureCost(NEON, '2026-11-30'));
    const ai = readConfig(bundledFiles).config.ai;
    const tiers = sculptorTiers(ai, 'google', after);
    expect(tiers.map((t) => t.model)).toEqual([NEON, NEON, NEON]);
    expect(tiers[0].perStructure).toBeCloseTo(structureCost(NEON, after), 10);
    expect(sculptorTiers(ai, 'google', '2026-11-30').map((t) => t.model)).toEqual([ARGON, ARGON, ARGON]);
    // La stima oraria dall'1/12: sulla via di Google i modelli nuovi con Neon costano meno che su OpenRouter con Opus (gli altri modelli allo
    // stesso prezzo sulle due vie).
    const row = (route: 'google' | 'openrouter') => hourlyEstimate(ai, after, { route }).righe.find((r) => r.voce === 'Modelli nuovi')!.dollari;
    expect(row('google')).toBeGreaterThan(0);
    expect(row('google')).toBeLessThan(row('openrouter'));
  });
});
