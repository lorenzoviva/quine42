// The repair of the terrains by the Landscaper (T553, ADR-0295, D6 B of T509): a universe of before, whose terrains say no cover, no wind and
// no line, takes them by their names from the seed (ADR-0275, ADR-0280, ADR-0294), in memory and without a call. This repair is the paid one
// the master asks for a universe of their own (`npm run genera -- <u> --rigenera terreno`): the Cartographer chooses the cover of every terrain
// one walks on that says none and what the wind lifts from it (`chooseCover`, the Genesis's task, only on those terrains; where it says no
// wind, what the name says is written), every terrain whose
// name says a line and that wears the seed's arm gets an arm of its own, and the Landscaper sculpts what the library does not have (the covers
// and the arms, through the `ModelDirector`). What the terrains already say stays. The steps of `runDeferred`, as the regeneration of the models.

import type { Kernel } from './kernel';
import type { DeferredStep } from './deferred';
import type { TerrainDef } from './types';
import { chooseCover } from './agents/cover';
import { coverLibrary, rollingOf } from './agents/genesis';
import { wordsOf } from './agents/council';
import { metaBreak } from './fourthwall';
import { languageOf } from './language';
import { coverByName, coversGround, readCover } from './cover';
import { alignByName, alignKind, ARM_BY_NAME_MODELS, armOfKind } from './align';
import { windborneByName } from './windborne';

/** The only fields of a terrain the repair writes (`Kernel.repairTerrains`). */
export const TERRAIN_REPAIR_FIELDS = ['cover', 'windborne', 'align', 'model'] as const satisfies ReadonlyArray<keyof TerrainDef>;

/** The classes of what the repair sculpts: the Landscaper's covers and arms. */
export const TERRAIN_REPAIR_CLASSES: readonly string[] = ['cover', 'arm'];

/** What the repair of a universe's terrains does, read from its manifest as it is written (never the palette mended by the names). */
export interface TerrainRepairPlan {
  /** The terrains one walks on that say no cover. */
  uncovered: string[];
  /** The terrains one walks on that say nothing of the wind. */
  windless: string[];
  /** The terrains whose name says a line and that wear the seed's arm: the id of the arm of their own. */
  lines: Array<{ code: string; name: string; model: string }>;
}

/** The id of the arm of a line of its own: as the Genesis names it (`terreno-<name>`), with a number where another model or terrain has it. */
export function ownArmId(name: string, code: string, taken: (id: string) => boolean): string {
  const slug = name.toLowerCase().normalize('NFD').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 30) || String(code.charCodeAt(0));
  const base = `terreno-${slug}`;
  if (!taken(base)) return base;
  for (let n = 2; n < 100; n++) if (!taken(`${base}-${n}`)) return `${base}-${n}`;
  return `${base}-${code.charCodeAt(0)}`;
}

/** The plan of the repair: what the written terrains lack (`tiles`, the generator's), with the library's arms (`isArm`) and the ids it has (`known`). */
export function terrainRepairPlan(tiles: Record<string, TerrainDef>, isArm: (model: string) => boolean, known: (id: string) => boolean): TerrainRepairPlan {
  const ground = Object.entries(tiles).filter(([code, t]) => code !== '?' && t && typeof t === 'object' && coversGround(t));
  const used = new Set(Object.values(tiles).flatMap((t) => (typeof t?.model === 'string' ? [t.model] : [])));
  const lines: TerrainRepairPlan['lines'] = [];
  for (const [code, t] of Object.entries(tiles)) {
    const fix = alignByName(t, code, isArm);
    if (!fix || !ARM_BY_NAME_MODELS.includes(fix.model)) continue;
    // A model of its own that the library does not have yet is the arm to sculpt; otherwise a new id.
    const own = typeof t.model === 'string' && t.model && !known(t.model) ? t.model : undefined;
    const model = own ?? ownArmId(t.name, code, (id) => known(id) || used.has(id) || lines.some((l) => l.model === id));
    lines.push({ code, name: t.name, model });
  }
  return {
    uncovered: ground.filter(([, t]) => t.cover === undefined).map(([c]) => c),
    windless: ground.filter(([, t]) => t.windborne === undefined).map(([c]) => c),
    lines,
  };
}

export interface TerrainRepairOptions {
  /** At most this many models sculpted this run. */
  max?: number;
  log?: (line: string) => void;
}

/** What a step asked of the models, from the usage before and after. */
function spent(before: Kernel['ai']['usage'], after: Kernel['ai']['usage']): string {
  const calls = after.text - before.text;
  return `${calls} chiamat${calls === 1 ? 'a' : 'e'}, ${after.inputTokens - before.inputTokens} token in ingresso (${after.cachedTokens - before.cachedTokens} dalla cache), ${after.outputTokens - before.outputTokens} in uscita`;
}

/**
 * The steps of the repair of the terrains (as `runDeferred` takes them): `terreno:riparazione`, the Cartographer's cover and wind for the
 * terrains that say none and the lines of their own, in one commit; then `modello:<id>` for every cover and arm the library lacks, the
 * Landscaper's. What a run did is in `done`; read again from the universe as it is at every run.
 */
export async function* terrainRepairSteps(k: Kernel, o: TerrainRepairOptions, done: Set<string>): AsyncGenerator<DeferredStep> {
  const log = (l: string) => o.log?.(l);
  const tiles = (k.terrain?.manifest.tiles ?? {}) as Record<string, TerrainDef>;
  const plan = terrainRepairPlan(tiles, (m) => k.isArmModel(m), (id) => !!k.forms.info(id));
  log(`riparazione dei terreni: ${plan.uncovered.length} terreni senza copertura, ${plan.windless.length} senza ciò che il vento porta, ${plan.lines.length} linee col braccio del seme${plan.lines.length ? ` (${plan.lines.map((l) => `${l.code} «${l.name}»`).join(', ')})` : ''}`);
  const asks = [...new Set([...plan.uncovered, ...plan.windless])];
  if (!done.has('terreno:riparazione') && (asks.length || plan.lines.length)) {
    yield {
      id: 'terreno:riparazione',
      run: async () => {
        const patch: Record<string, Partial<TerrainDef>> = {};
        if (asks.length) {
          const before = { ...k.ai.usage };
          const files = k.files;
          const words = wordsOf(files);
          const world = languageOf(files);
          const sub = Object.fromEntries(asks.map((c) => [c, tiles[c]!]));
          const r = await chooseCover(k.council, sub, coverLibrary(files), {
            theme: files['prompts/theme.md'] ?? '',
            taken: (id) => !!k.forms.info(id) && !k.isCoverModel(id),
            breaks: (text) => metaBreak(text, words, world) !== undefined,
            rolling: rollingOf(files),
          });
          for (const c of plan.uncovered) patch[c] = { cover: r.palette[c]!.cover ?? [] };
          // Where the Cartographer said no wind, what the name says, written: the terrain says it now, and a run after this one asks nothing.
          const has = (m: string) => k.files[`modules/${m}/manifest.json`] !== undefined;
          for (const c of plan.windless) patch[c] = { ...patch[c], windborne: r.palette[c]?.windborne ?? windborneByName(tiles[c], has) ?? [] };
          const said = Object.entries(patch).map(([c, p]) => `${c} ${p.cover ? (p.cover.length ? p.cover.map((x) => `${x.name ?? x.model} ${x.density}`).join('+') : 'nuda') : ''}${p.windborne ? ` vento ${p.windborne.map((w) => `${w.kind ?? w.module} ${w.rate}`).join('+') || 'niente'}` : ''}`);
          log(`  il Cartografo: ${said.join('; ') || 'niente'}${r.fresh.length ? `; da scolpire: ${r.fresh.join(', ')}` : ''}; ${spent(before, k.ai.usage)}`);
        }
        for (const l of plan.lines) patch[l.code] = { ...patch[l.code], align: 'line', model: l.model };
        if (!Object.keys(patch).length) return true;
        const w = k.repairTerrains(patch, `riparazione dei terreni: ${Object.keys(patch).length} terreni, la copertura, ciò che il vento porta e le linee coi bracci loro`);
        if (!w.ok && w.reason !== 'niente cambia') return `i terreni non si scrivono: ${w.reason}`;
        log(`  scritti ${w.ok ? w.codes.join(', ') : 'nessuno (niente cambia)'}`);
        return true;
      },
    };
  }
  const tried = new Set<string>();
  for (let made = 0; o.max === undefined || made < o.max; ) {
    const req = k.sculpting.missing(true).find((q) => TERRAIN_REPAIR_CLASSES.includes(q.classe ?? '') && !tried.has(q.id) && !done.has(`modello:${q.id}`));
    if (!req) break;
    tried.add(req.id);
    made++;
    yield {
      id: `modello:${req.id}`,
      run: async () => {
        const before = { ...k.ai.usage };
        const ok = k.sculpting.free(req) || (await k.sculpting.make(req));
        const info = k.forms.info(req.id);
        log(`  «${req.nome}» (${req.classe}): ${ok && info ? `scolpito da ${info.author ?? '?'}${info.score !== undefined ? `, l'Artista ${info.score}/10` : ''}` : `nessun programma valido${k.lastDiscard('sculptor', 'model.sculpt') ? ` (${k.lastDiscard('sculptor', 'model.sculpt')!.slice(0, 160)})` : ''}`}; ${spent(before, k.ai.usage)}`);
        return true;
      },
    };
  }
  // What the Landscaper could not make (tried this run or one before) falls back to the seed's: a world never looks worse for its repair.
  const attempted = (id: string) => tried.has(id) || done.has(`modello:${id}`);
  const back = fallbackPatch((k.terrain?.manifest.tiles ?? {}) as Record<string, TerrainDef>, (id) => !!k.forms.info(id) || !attempted(id), (m) => k.isArmModel(m), (m) => k.isCoverModel(m));
  if (Object.keys(back).length)
    yield {
      id: 'terreno:ritorno',
      run: async () => {
        const w = k.repairTerrains(back, `riparazione dei terreni: torna quello del seme dove il Paesaggista non è riuscito (${Object.keys(back).join(', ')})`);
        if (!w.ok && w.reason !== 'niente cambia') return `i terreni non si scrivono: ${w.reason}`;
        log(`  dove il Paesaggista non è riuscito, quello del seme: ${Object.entries(back).map(([c, p]) => `${c} ${p.model ?? (p.cover ?? []).map((x) => x.model).join('+') ?? ''}`).join('; ')}`);
        return true;
      },
    };
}

/**
 * The fallback of the terrains whose arm or kinds of cover the library lacks and will not have (`kept` false: the Landscaper tried and failed):
 * a line takes again the seed's arm its name says (or no model), a cover loses those kinds, and an empty one takes what its name says.
 */
export function fallbackPatch(tiles: Record<string, TerrainDef>, kept: (id: string) => boolean, isArm: (m: string) => boolean, isCover: (m: string) => boolean): Record<string, Partial<TerrainDef>> {
  const out: Record<string, Partial<TerrainDef>> = {};
  for (const [code, t] of Object.entries(tiles)) {
    if (!t || typeof t !== 'object') continue;
    if (t.align === 'line' && typeof t.model === 'string' && !kept(t.model)) {
      const seed = armOfKind(alignKind(t, code));
      out[code] = { model: seed && isArm(seed) ? seed : undefined };
    }
    const cover = readCover(t.cover);
    if (cover?.some((c) => !kept(c.model))) {
      const left = cover.filter((c) => kept(c.model));
      out[code] = { ...out[code], cover: left.length ? left : coverByName({ ...t, cover: undefined }, isCover) ?? [] };
    }
  }
  return out;
}

/** The modules the wind rolls over the terrains of a terrains' manifest (`windborne` entries with a `module`), read without trusting (T553). */
export function rolledBy(manifest: string | undefined): Set<string> {
  const out = new Set<string>();
  try {
    const tiles = (JSON.parse(manifest ?? '{}') as { tiles?: Record<string, { windborne?: unknown }> }).tiles ?? {};
    for (const t of Object.values(tiles)) for (const w of (t && Array.isArray(t.windborne) ? t.windborne : []) as Array<{ module?: unknown }>) if (w && typeof w.module === 'string') out.add(w.module);
  } catch {
    /* a manifest that does not read rolls nothing */
  }
  return out;
}
