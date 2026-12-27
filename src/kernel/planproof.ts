// The plan of a complex from its module, and the proof of what a module says of its plans (T723, C1 of the chain of
// docs/design/catena-delle-scale.md §§ 2.4, 3.5; ADR-0386): the step of the chain for the two layers of complexplan.ts,
// **prepare → run → read → check**, on the massings of the module.
//
// - `complexPlan`: the massing run at a seed (`runMassing`), mended so that every room has a way in (`mendWays`), laid out by the programs of
//   the module and by the kernel's rule (`planOf`), checked with rule 10 before any voxel (`checkPlan`). Nothing is woven: who dresses the
//   plan comes next (C2).
// - `provePlan` (rule 2): whether a kind of unit or a program of a storey may come into its module: its shape, its program as text, and the
//   program run on real sheets, those of the storeys and of the units of the module's massings on the seeds of proof; it must lay every one
//   of them out within its tries (no bay left undecided, the minimums at every seed). What does not hold goes back to who wrote it with the
//   reason and the measures, as a massing does.

import { quarterOf, runMassing, type ComplexBuilding, type ComplexMassing, type ComplexModule, type MassingSpec, type TypologySpec } from './complex';
import { PLAN_LEVELS, STOREY_SHEET, UNIT_SHEET, checkPlan, plansAt, leastBays, mendWays, planErrors, planLibrary, planOf, plansErrors, unitsErrors, type ComplexPlan, type Mended, type PlanCheck, type PlanLevel, type PlanLibrary, type StoreyPlanSpec, type UnitTypeSpec } from './complexplan';
import { SHEET_LIMITS, sheetProgramErrors } from './sheet';

/** The plan of a complex at a seed, with what it was made on and what rule 10 finds on it. */
export interface PlannedComplex {
  /** The massing as the plan reads it: mended where it left rooms with no way in. */
  massing: ComplexMassing;
  buildings: ComplexBuilding[];
  plan: ComplexPlan;
  check: PlanCheck;
  mended: Pick<Mended, 'lowered' | 'moved' | 'problems'>;
  ms: number;
}

/**
 * The plan of a complex of a module's massing at a seed (the header). `quarter` the quarter of its region, as the complex is woven with;
 * `lib` the library of the plans in place of the module's (`null`: none, the kernel's rule alone). Throws where the massing does not run.
 */
export function complexPlan(mod: ComplexModule, files: Readonly<Record<string, string>>, massingName: string, seed: number, o: { quarter?: string; lib?: PlanLibrary | null } = {}): PlannedComplex {
  const t0 = performance.now();
  const spec = mod.massings.find((m) => m.name === massingName);
  if (!spec) throw new Error(`il modulo ${mod.id} non ha la massa ${massingName}`);
  const xml = files[mod.dir + spec.program];
  if (xml === undefined) throw new Error(`manca ${mod.dir}${spec.program}`);
  const run = runMassing(mod, spec, xml, seed, 10_000, quarterOf(mod, o.quarter));
  const mended = mendWays(run.massing, run.buildings);
  const lib = o.lib === null ? undefined : (o.lib ?? planLibrary(mod, files));
  const plan = planOf(mended.massing, mended.buildings, seed, lib);
  return { massing: mended.massing, buildings: mended.buildings, plan, check: checkPlan(plan, mended.massing), mended: { lowered: mended.lowered, moved: mended.moved, problems: mended.problems }, ms: performance.now() - t0 };
}

/** The seeds a plan's entry is proved on (rule 2): it holds on the storeys and on the units of all of them. */
export const PLAN_PROOF_SEEDS = [1, 2, 3, 4, 5, 6] as const;

/** What the proof of an entry measured: the sheets it was asked, those it laid out, and at which try. */
export interface PlanMeasure {
  /** Sheets asked of the program (the storeys or the units it is for, on the seeds of proof). */
  asked: number;
  /** Those it laid out, and those at its first seed. */
  held: number;
  first: number;
  /** Why it did not hold, counted (the first reason of each sheet). */
  why: Record<string, number>;
  /** A kind of unit: the kernel's own shapes it was probed on (rows and blocks of bays on a street), and those it did not lay out. */
  probed?: number;
  probeFailed?: number;
}

export interface PlanProof {
  errors: string[];
  measure: PlanMeasure;
}

/** The massings a proof runs: those of the land (a station of the void keeps the kernel's rule), each with the quarters that draw it. */
const proofMassings = (mod: ComplexModule): Array<{ spec: MassingSpec; quarters: Array<string | undefined> }> =>
  mod.massings
    .filter((m) => !m.body)
    .map((spec) => {
      const quarters = mod.quarters.filter((q) => q.band === undefined && (q.massings[spec.name] ?? 0) > 0).map((q) => q.name);
      return { spec, quarters: quarters.length ? quarters : [undefined] };
    });

/**
 * Whether a kind of unit (`unit`) or a program of a storey (`plan`) may come into its module (rule 2): its shape among the module's entries,
 * its program as text (`xml`, not yet among the files), and the program on real sheets: every typology of the module is given it in place of
 * its own (a program of a storey on the levels `levels`, by default all; a kind of unit in place of every kind of its own `unit`), and the
 * plans of the module's massings are laid out on the seeds of proof; it must hold on every sheet it is asked (a kind of unit only on the
 * units of its bays), and rule 10 must hold on every plan. `files` the module's files (`moduleFiles`).
 *
 * A massing that names its typologies (T837, `MassingSpec.typologies`: a castle) is worn by those alone, as they are: what they name is proved there
 * and only there, the typologies keeping their own plans; what no such typology names is never asked of it.
 */
export function provePlan(
  mod: ComplexModule,
  files: Readonly<Record<string, string>>,
  entry: { unit: UnitTypeSpec } | { plan: StoreyPlanSpec },
  xml: string,
  o: { seeds?: readonly number[]; levels?: readonly PlanLevel[] } = {},
): PlanProof {
  const measure: PlanMeasure = { asked: 0, held: 0, first: 0, why: {} };
  const units = [...(mod.units ?? [])];
  const plans = [...(mod.plans ?? [])];
  const errors: string[] = [];
  let path: string;
  let own: string[];
  if ('unit' in entry) {
    errors.push(...unitsErrors([entry.unit]));
    path = entry.unit.program;
    own = Object.keys(entry.unit.letters ?? {});
    const at = units.findIndex((u) => u.id === entry.unit.id);
    if (at >= 0) units[at] = entry.unit;
    else units.push(entry.unit);
  } else {
    errors.push(...plansErrors([entry.plan], [...units]));
    path = entry.plan.program;
    own = Object.keys(entry.plan.letters ?? {});
    const at = plans.findIndex((p) => p.name === entry.plan.name);
    if (at >= 0) plans[at] = entry.plan;
    else plans.push(entry.plan);
  }
  if (errors.length) return { errors, measure };
  errors.push(...sheetProgramErrors(xml, own, 'unit' in entry ? UNIT_SHEET : STOREY_SHEET));
  // A program written is not rewritten: an entry may share the file of another only as it is (what was composed with it stays).
  if (typeof files[mod.dir + path] === 'string' && files[mod.dir + path] !== xml) errors.push(`${path} c'è già ed è un altro programma: una voce nuova ha un file suo, o lo stesso programma`);
  if (errors.length) return { errors, measure };
  const trialFiles = { ...files, [mod.dir + path]: xml };
  errors.push(...planErrors({ massings: mod.massings, typologies: mod.typologies, units, plans }, trialFiles, mod.dir));
  if (errors.length) return { errors: errors.slice(0, 6), measure };
  const lib = planLibrary({ dir: mod.dir, units, plans }, trialFiles);
  if (!lib) return { errors: ['il modulo non ha tipi di unità'], measure };
  // The entry in place of the module's own: a program of a storey on the levels asked of every typology, a kind of unit in the pools of its kind.
  const levels = o.levels ?? (['ground', 'upper', 'top'] as const);
  let trial: ComplexModule = { ...mod, units, plans };
  let tried: PlanLibrary = lib;
  if ('plan' in entry) trial = { ...trial, typologies: mod.typologies.map((t) => ({ ...t, plan: { ...(t.plan ?? {}), ...Object.fromEntries(levels.map((l) => [l, entry.plan.name])) } })) };
  else {
    const type = lib.units.get(entry.unit.id)!;
    const alike = (e: { type: UnitTypeSpec }) => e.type.unit === type.unit && !!e.type.whole === !!type.whole;
    const swapped = new Map(lib.plans);
    for (const [name, p] of lib.plans) {
      const pools = Object.fromEntries(Object.entries(p.pools).map(([l, pool]) => [l, pool.some(alike) ? [{ id: type.id, weight: 1, type }] : pool]));
      // What a part too small becomes: it too, among those of what it is.
      const smalls = p.smalls.some(alike) ? [...p.smalls.filter((e) => !alike(e)), { id: type.id, weight: Math.max(...p.smalls.filter(alike).map((e) => e.weight)), type }] : p.smalls;
      swapped.set(name, { ...p, pools, smalls });
    }
    tried = { units: lib.units, plans: swapped };
  }
  // Who names the entry (T837): the typologies of a massing that names its own, the others.
  const apart = new Set(mod.massings.flatMap((m) => m.typologies ?? []));
  const said = new Set('plan' in entry ? [entry.plan.name] : plans.filter((p) => [...Object.values(p.letters), p.small ?? {}].some((v) => (typeof v === 'string' ? v === entry.unit.id : Object.hasOwn(v, entry.unit.id)))).map((p) => p.name));
  const names = (t: Pick<TypologySpec, 'plan'>, at: readonly PlanLevel[] = PLAN_LEVELS) => at.some((l) => plansAt(t, l).some((n) => said.has(n)));
  const wearers = mod.typologies.filter((t) => apart.has(t.id) && names(t)).map((t) => t.id);
  const elsewhere = !wearers.length || mod.typologies.some((t) => !apart.has(t.id) && names(t));
  const failed: string[] = [];
  for (const seed of o.seeds ?? PLAN_PROOF_SEEDS)
    for (const { spec, quarters } of proofMassings(trial)) {
      const its = !!spec.typologies;
      if (its ? !spec.typologies!.some((id) => wearers.includes(id)) : !elsewhere) continue;
      let got: PlannedComplex;
      try {
        got = complexPlan(its ? { ...mod, units, plans } : trial, trialFiles, spec.name, seed, { quarter: quarters[seed % quarters.length], lib: its ? lib : tried });
      } catch {
        // A seed whose massing does not run proves nothing of the plan (the world takes the next one).
        continue;
      }
      const { plan, check } = got;
      if ('plan' in entry) {
        // Every storey of a building is asked of it: those it cut are the units that say its name.
        const asked = new Set<string>(), held = new Set<string>();
        for (const u of plan.units) {
          for (let z = u.storey; z <= u.top; z++) asked.add(`${u.building}|${z}`);
          if (u.plan === entry.plan.name) for (let z = u.storey; z <= u.top; z++) held.add(`${u.building}|${z}`);
        }
        const fits = (key: string) => {
          const [b, z] = key.split('|').map(Number);
          const bays = plan.units.filter((u) => u.building === b && u.storey <= z && u.top >= z).reduce((n, u) => n + u.bays.filter((i) => Math.floor(i / (plan.X * plan.Y)) === z).length, 0);
          const top = Math.max(...plan.units.filter((u) => u.building === b).map((u) => u.top));
          const level: PlanLevel = z === 0 ? 'ground' : z === top ? 'top' : its && z === 1 ? 'first' : 'upper';
          return !got.buildings[b]?.annex && (its ? names(got.buildings[b].typology, [level]) : levels.includes(level)) && (entry.plan.bays?.min ?? 0) <= bays && (entry.plan.bays?.max ?? Infinity) >= bays;
        };
        for (const key of asked) {
          if (!fits(key)) continue;
          measure.asked++;
          if (held.has(key)) measure.held++;
          else if (failed.length < 4) failed.push(`seme ${seed}, ${spec.name}: il piano ${key.split('|')[1]} dell'edificio ${key.split('|')[0]} lasciato alla regola`);
        }
      } else {
        // The units whose rooms were asked of it first: those of the pools it took the place in, of its bays.
        const least = leastBays(entry.unit);
        for (const u of plan.units) {
          if (u.asked?.[0] !== entry.unit.id || u.bays.length < least || (entry.unit.bays?.max ?? Infinity) < u.bays.length) continue;
          measure.asked++;
          if (u.type === entry.unit.id) measure.held++;
          else if (failed.length < 4) failed.push(`seme ${seed}, ${spec.name}: un'unità di ${u.bays.length} vani dell'edificio ${u.building} lasciata alla regola`);
        }
      }
      measure.first += plan.made.first;
      for (const [why, n] of Object.entries(plan.made.why)) measure.why[why] = (measure.why[why] ?? 0) + n;
      if (check.unreached || check.twoDoors || check.noDoor || check.short) errors.push(`seme ${seed}, ${spec.name}: la planimetria non regge (vani senza via ${check.unreached}, unità con due ingressi ${check.twoDoors}, senza porta ${check.noDoor}, senza le stanze di ciò che sono ${check.short})`);
    }
  // A kind of unit on the kernel's own shapes too: the massings of the module may never ask it (a garage where no part is small).
  if ('unit' in entry && entry.unit.unit !== 'common') {
    const type = lib.units.get(entry.unit.id)!;
    for (const seed of o.seeds ?? PLAN_PROOF_SEEDS)
      for (const shape of probeShapes(type)) {
        measure.probed = (measure.probed ?? 0) + 1;
        const { massing, buildings } = probeMassing(shape, mod.typologies[0]);
        const plan = planOf(massing, buildings, seed, { units: new Map([[type.id, type]]), plans: new Map([[PROBE_PLAN, { name: PROBE_PLAN, concept: 'la prova di un tipo di unità', program: `plans/${PROBE_PLAN}.xml`, letters: { c: type.id }, xml: PROBE_XML, pools: { c: [{ id: type.id, weight: 1, type }] }, smalls: [] }]]) });
        if (plan.units.length === 1 && plan.units[0].type === type.id) continue;
        const why = Object.keys(plan.made.why)[0] ?? 'lasciata alla regola';
        if (failed.length < 4) failed.push(`seme ${seed}, la sonda di ${shape.w} × ${shape.h} vani: ${why}`);
        measure.why[why] = (measure.why[why] ?? 0) + 1;
        measure.probeFailed = (measure.probeFailed ?? 0) + 1;
      }
  }
  if (!measure.asked && !measure.probed) errors.push('nessun foglio su cui provarlo');
  else if (measure.held < measure.asked || measure.probeFailed) {
    const why = Object.entries(measure.why).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([w, n]) => `${n}× ${w}`).join('; ');
    errors.push(`regge su ${measure.held + (measure.probed ?? 0) - (measure.probeFailed ?? 0)} fogli su ${measure.asked + (measure.probed ?? 0)} (entro ${SHEET_LIMITS.tries} semi ciascuno), e deve reggere su tutti${why ? `: ${why}` : ''}`, ...failed);
  }
  return { errors: errors.slice(0, 8), measure };
}

/** The name and the program of the probe's storey, in no module: the kernel's (one unit of the kind proved on all the storey). */
const PROBE_PLAN = 'probe';
const PROBE_XML = '<sequence values="AUeTSOXc" symmetry="(xy)"><all in="U" out="c"/><all in="e" out="c"/></sequence>';

/** The shapes a kind of unit is probed on: rows and blocks of room bays, from its least bays up (within its most). */
function probeShapes(t: Pick<UnitTypeSpec, 'unit' | 'needs' | 'bays'>): Array<{ w: number; h: number }> {
  const least = leastBays(t), most = t.bays?.max ?? 12;
  const out: Array<{ w: number; h: number }> = [];
  for (const n of new Set([least, least + 1, least + 2, least + 4, 2 * least + 2])) {
    if (n > most) continue;
    out.push({ w: n, h: 1 });
    if (n >= 4 && n % 2 === 0) out.push({ w: n / 2, h: 2 });
  }
  return out;
}

/**
 * The probe of a kind of unit (as the probe of a typology, complex.ts): one building of a storey, `w` × `h` room bays under a roof, the
 * street all around it; its typology the given one with the probe's storey on the ground.
 */
function probeMassing(shape: { w: number; h: number }, typology: ComplexModule['typologies'][number]): { massing: ComplexMassing; buildings: ComplexBuilding[] } {
  const X = shape.w + 2, Y = shape.h + 2, Z = 2;
  const inside = (x: number, y: number) => x >= 1 && y >= 1 && x <= shape.w && y <= shape.h;
  const massing: ComplexMassing = {
    X,
    Y,
    Z,
    letter: (x, y, z) => (inside(x, y) ? (z === 0 ? 'H' : z === 1 ? 'F' : 'A') : z === 0 ? 'S' : 'A'),
    building: (x, y) => (inside(x, y) ? 0 : -1),
  };
  const columns: ComplexBuilding['columns'] = [];
  for (let y = 1; y <= shape.h; y++) for (let x = 1; x <= shape.w; x++) columns.push({ x, y, top: 1 });
  return { massing, buildings: [{ index: 0, typology: { ...typology, use: 'dwelling', ground: 'dwelling', plan: { ground: PROBE_PLAN } }, columns, storeys: 1, box: { x0: 1, y0: 1, x1: shape.w, y1: shape.h } }] };
}

/** The measure of a proof in a line (what the Council is told). */
export const planMeasureText = (m: PlanMeasure): string => `fogli delle masse chiesti ${m.asked}, riusciti ${m.held}${m.probed ? `; forme di prova ${m.probed}, riuscite ${m.probed - (m.probeFailed ?? 0)}` : ''}`;
