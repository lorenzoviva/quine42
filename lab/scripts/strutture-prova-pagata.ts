// The paid trial of the modular structures (T596, M6 of docs/design/strutture-modulari.md § 11; the cap the author's, D/T596: 4 $ on the
// direct route to Anthropic). For each universe on the disk (neapolis, aurora, orichalcum: a copy, read and never written) a kernel boots on
// its files as the browser takes them (`prepareUniverse`), with the game's own functions: the Architect (Opus 5.5) writes new massings
// (`writeMassing`: the Genesis's, then one a region asks for, `massing.write`), the Architect and the Artist (Sonnet 5.5) new typologies
// for them (`writeTypology`), the kernel keeps them in the universe's module of complexes with a quarter of their own, as `growForQuarter`
// does; then the complexes of every new massing at a few seeds, measured (the premises, the rule 10 with the kernel's walk, the coherence of
// the facades, the roofs) and photographed; the Scenografo (Sonnet 5.5) furnishes each kind with the functions of its rooms
// (`furnishing.make`), and the Artist judges every complex from four sides. Every call with its tokens and its dollars from the `usage`.
// Only the trial's tasks reach Anthropic; anything else the kernel asks goes to the local models (free). Past the cap every call throws.
//
//   npx vite-node lab/scripts/strutture-prova-pagata.ts -- --offline                       # local models only: the plumbing, nothing spent
//   npx vite-node lab/scripts/strutture-prova-pagata.ts -- --da ../step8.2A-lab3d/universes [--solo neapolis] [--tetto 4] [--masse 2] [--tipologie 3] [--semi 3]
//   npx vite-node lab/scripts/strutture-prova-pagata.ts -- --solo-masse --guida seme --copia -012 --solo neapolis,orichalcum --tetto 1 --out <dir>
//     (T634: only the massings and their complexes, measured and photographed, no typologies, interiors nor votes; the seed's guide of the
//     Architect instead of the copy's; the copies named <universe>-012)
//
// → lab/strutture-modulari/prova-pagata/{README.md (written by hand), misure.json, chiamate.jsonl, <universo>/{massings,typologies}, foto/}.
// The key is read from the .env (this worktree's or the main checkout's), only for the gate; never printed nor written.

import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { bundledFiles } from '../../src/kernel/bundle';
import { prepareUniverse } from '../../src/kernel/universes';
import { Kernel } from '../../src/kernel/kernel';
import { memoryStore } from '../../src/kernel/repo';
import { MockAiModels } from '../../src/kernel/ai/mock';
import { AnthropicAiModels } from '../../src/kernel/ai/anthropic';
import { AnthropicGate, anthropicSettings } from '../../server/anthropicProxy';
import { emptyUsage, type AiModels, type Limits, type Schema, type TextCall } from '../../src/kernel/ai/models';
import { callCost, type CallRecord } from '../../src/kernel/ai/usage';
import { envFiles, envValues } from '../../tools/abbonamenti/api';
import { MASSING_GUIDE_PATH, MASSING_TASK, writeMassing } from '../../src/kernel/agents/architect';
import { MASSING_WRITE_TASK, TYPOLOGY_FORMS_TASK, TYPOLOGY_PALETTE_TASK, writeTypology, type TypologyWish } from '../../src/kernel/agents/quarters';
import { INTERIOR_TASK } from '../../src/kernel/agents/scenographer';
import { bibleHead, Council, readBible } from '../../src/kernel/agents/council';
import { buildComplex, complexModelId, complexModules, moduleFiles, runMassing, type ComplexResult, type QuarterSpec } from '../../src/kernel/complex';
import type { BuildingUse } from '../../src/kernel/brickfabric';
import { measureMassing, measureText, type MassingMeasure } from '../../src/kernel/massing';
import { cartoonRender, render, sheet, shrink, type Picture } from '../../src/mj/photo';
import type { Grid3, PaletteEntry } from '../../src/mj/engine';
import { png } from './png';

const argv = process.argv.slice(2);
const flag = (n: string) => argv.includes(`--${n}`);
const opt = (n: string) => (argv.includes(`--${n}`) ? argv[argv.indexOf(`--${n}`) + 1] : undefined);
const offline = flag('offline');
const cap = Number(opt('tetto') ?? 4);
const from = path.resolve(opt('da') ?? '../step8.2A-lab3d/universes');
const only = opt('solo')?.split(',');
const nMassings = Number(opt('masse') ?? 2);
const onlyMassings = flag('solo-masse');
const nTypologies = onlyMassings ? 0 : Number(opt('tipologie') ?? 3);
/** The copies' folders: <universe><suffix> (`--copia -012`). */
const copySuffix = opt('copia') ?? '';
/** `--guida seme`: the Architect reads the seed's guide (the one a new universe takes), not the copy's. */
const seedGuide = opt('guida') === 'seme';
const seeds = Array.from({ length: Number(opt('semi') ?? 3) }, (_v, i) => i + 1);
const OUT = path.resolve(opt('out') ?? `lab/strutture-modulari/prova-pagata${offline ? '/offline' : ''}`);
const ARCHITECT = 'claude-opus-5-5';
const SONNET = 'claude-sonnet-5-5';
/** The tasks the trial pays for; every other call of the kernel goes to the local models. */
const PAID = new Set([MASSING_TASK, MASSING_WRITE_TASK, TYPOLOGY_FORMS_TASK, TYPOLOGY_PALETTE_TASK, INTERIOR_TASK, 'model.judge']);
/** A whole answer of Opus held back before every call: the cap is never passed by the call that crosses it (a massing at its longest). */
const RESERVE = 0.35;
/** The width of the sheet the Artist sees (a long side Anthropic takes whole, as the Sculptor's `views`). */
const ARTIST_WIDTH = 1536;

/** The setting of each universe's complexes. */
const SETTINGS: Record<string, string> = { neapolis: 'neapolis', aurora: 'aurora', orichalcum: 'steampunk' };

/** What each universe's regions might ask for (as the Cartographer would): the second massing and the typologies, in the world's words. */
const WISHES: Record<string, { massing: { concept: string; look: string }; typologies: Array<Omit<TypologyWish, 'massing' | 'weight'>> }> = {
  neapolis: {
    massing: { concept: 'isolato a corte del Novecento', look: 'palazzi di quattro e cinque piani attorno a un cortile comune, accostati lungo la strada, botteghe al piano terra, un cortile con un albero' },
    typologies: [
      { name: 'palazzo umbertino', use: 'dwelling', look: 'facciata intonacata ocra con cornici bianche alle finestre, persiane verdi, balconi in ferro al piano nobile, cornicione aggettante' },
      { name: 'casa popolare degli anni Cinquanta', use: 'dwelling', look: 'intonaco rosa sbiadito, finestre semplici in fila, ringhiere dritte, tetto a terrazza coi panni stesi' },
      { name: 'palazzetto con botteghe', use: 'shop', look: 'botteghe con le serrande al piano terra e insegne, sopra due piani di finestre con le persiane, intonaco giallo tufo' },
    ],
  },
  aurora: {
    massing: { concept: 'borgo di case sparse con orti', look: 'case di uno o due piani staccate fra loro, ognuna con il suo orto e il suo recinto, viottoli di terra fra i giardini' },
    typologies: [
      { name: 'casa a graticcio', use: 'dwelling', look: 'muri bianchi a calce col graticcio di legno scuro, finestre piccole con le imposte, tetto di tegole rosse a falde ripide' },
      { name: 'casa di pietra del mugnaio', use: 'dwelling', look: 'pietra grigia a vista, finestre ad arco, tetto d’ardesia scura, un comignolo largo' },
      { name: 'bottega del fabbro', use: 'shop', look: 'pian terreno di pietra con il portone largo della bottega, sopra legno scuro, tetto di tegole, insegna di ferro' },
    ],
  },
  orichalcum: {
    massing: { concept: 'fila di case operaie presso le fonderie', look: 'case di mattoni di due e tre piani accostate in lunghe file, cortiletti sul retro, qualche casa più alta con la scala esterna' },
    typologies: [
      { name: 'casa operaia di mattoni', use: 'dwelling', look: 'mattone rosso scuro, finestre strette ad arco ribassato, davanzali di ferro, tetto di lamiera grigia' },
      { name: 'palazzina dei capisquadra', use: 'dwelling', look: 'mattoni bruni con le cornici di pietra chiara, finestre alte a due ante, ringhiere di ottone, tetto a falde con gli abbaini' },
      { name: 'officina con vetrine', use: 'shop', look: 'vetrine larghe incorniciate di ottone e ferro al piano terra, insegne di rame, sopra mattoni e oblò, tetto con i comignoli' },
    ],
  },
};

// ---------------------------------------------------------------- the models

/** The values of the .env files (the first that says each): the key never leaves this process's gate. */
function readEnv(): Record<string, string> {
  const out: Record<string, string> = {};
  for (const f of envFiles(opt('env'))) {
    try {
      for (const [k, v] of Object.entries(envValues(fs.readFileSync(f, 'utf8'), ['ANTHROPIC_API_KEY', 'ANTHROPIC_WORKSPACE_ID']))) out[k] ??= v;
    } catch {
      /* missing file */
    }
  }
  return out;
}

interface Logged {
  universe: string;
  task: string;
  agent: string;
  model: string;
  prompt: number;
  cached: number;
  output: number;
  thoughts: number;
  usd: number;
  ms: number;
  failed?: string;
}
const calls: Logged[] = [];
const spent = () => calls.reduce((s, c) => s + c.usd, 0);
let universeNow = '';

/** The trial's models: the paid tasks to Claude (the Architect on Opus, the Artist and the Scenografo on Sonnet), the rest to the local models. */
class TrialModels implements AiModels {
  readonly name: string;
  readonly modelsRoute = 'anthropic' as const;
  textModel = SONNET;
  limits: Limits;
  onCall?: (r: CallRecord) => void;
  private local = new MockAiModels();
  private records: CallRecord[] = [];
  constructor(private paid: AiModels | undefined) {
    this.name = paid ? 'anthropic' : 'offline';
    this.limits = { text: 1000 } as Limits;
  }
  get usage() {
    return this.paid?.usage ?? emptyUsage();
  }
  async text(call: TextCall): Promise<string> {
    if (!this.paid || !PAID.has(call.task)) return this.local.text(call);
    if (spent() + RESERVE > cap) throw new Error(`tetto della prova: spesi ${spent().toFixed(4)} $ di ${cap} $`);
    const model = call.agent === 'sculptor' ? ARCHITECT : SONNET;
    const before = this.records.length;
    const t0 = Date.now();
    try {
      const answer = await this.paid.text({ ...call, model, thinking: call.thinking ?? 'low' });
      // Every answer kept as it came, with what was asked: the trial reads them again without paying.
      const dir = path.join(OUT, 'risposte');
      fs.mkdirSync(dir, { recursive: true });
      const n = fs.readdirSync(dir).length + 1;
      fs.writeFileSync(path.join(dir, `${String(n).padStart(3, '0')}-${universeNow}-${call.task}.json`), JSON.stringify({ task: call.task, agent: call.agent, model, prompt: call.prompt, answer }, null, 1) + '\n');
      return answer;
    } finally {
      for (const r of this.records.slice(before)) {
        calls.push({ universe: universeNow, task: r.task, agent: r.agent, model: r.model, prompt: r.prompt, cached: r.cached, output: r.output, thoughts: r.thoughts, usd: r.usd ?? callCost(r) ?? 0, ms: Date.now() - t0, ...(r.failed ? { failed: r.failed } : {}) });
        this.onCall?.(r);
      }
      const l = calls[calls.length - 1];
      if (l && this.records.length > before) console.log(`    · ${l.task} ${l.model}: ${l.prompt} → ${l.output} token, ${l.usd.toFixed(4)} $ (in tutto ${spent().toFixed(4)} $)`);
    }
  }
  record(r: CallRecord): void {
    this.records.push(r);
  }
}

function paidModels(): AiModels | undefined {
  if (offline) return undefined;
  const env = readEnv();
  if (!env.ANTHROPIC_API_KEY) {
    console.error(`nessuna ANTHROPIC_API_KEY in ${envFiles(opt('env')).join(', ')}`);
    process.exit(1);
  }
  // The server's gate in this process: the key only there; its own daily cap a whole answer of Opus above the trial's.
  const gate = new AnthropicGate({ ...anthropicSettings(env), dailyCap: cap + 0.7 });
  return new AnthropicAiModels({ endpoint: 'anthropic:', fetchImpl: gate.direct(), textModel: SONNET, limits: { text: 1000 } });
}

// ---------------------------------------------------------------- the universes

/** A universe's tracked files, as the browser takes them (the migrations, then the seed), with its complexes turned on. */
function universeFiles(name: string): Record<string, string> {
  const dir = path.join(from, name + copySuffix);
  const tracked = execFileSync('git', ['ls-files', '-z'], { cwd: dir, encoding: 'utf8', maxBuffer: 1e9 }).split('\0').filter(Boolean);
  const files: Record<string, string> = {};
  for (const p of tracked) if (!p.startsWith('maps/') && !p.startsWith('.')) files[p] = fs.readFileSync(path.join(dir, p), 'utf8');
  const up = prepareUniverse(files, bundledFiles).files;
  const u = JSON.parse(up['universe.json']);
  u.complexes = true;
  return { ...up, 'universe.json': JSON.stringify(u, null, 2) + '\n' };
}

const pct = (v: number | null | undefined) => (v === null || v === undefined ? '—' : `${Math.round(v * 100)} %`);
const writePng = (pic: Picture, rel: string) => {
  const f = path.join(OUT, 'foto', rel);
  fs.mkdirSync(path.dirname(f), { recursive: true });
  fs.writeFileSync(f, png(pic));
};

/** The four sides of a complex as the Artist sees a model (`views` of the Sculptor), at a size it can look at. */
function fourSides(grid: Grid3, palette: Record<string, PaletteEntry>): Picture {
  const shoot = (px: number) => [0, 1, 2, 3].map((v) => render(grid, palette, v, cartoonRender(px)));
  const w = shoot(1).reduce((s, v) => s + v.w + 4, 4);
  const px = Math.max(1, Math.min(4, Math.floor(1600 / w)));
  return sheet(shoot(px), 2, 4 * px, [112, 150, 84]);
}

/** The ground storey seen from above: the voxels over its ceiling taken away, the furniture the Scenografo chose in its rooms. */
function cutAt<G extends Pick<Grid3, 'X' | 'Y' | 'cells'>>(grid: G, z: number): G {
  const cells = grid.cells.slice();
  const layer = grid.X * grid.Y;
  cells.fill(0, Math.min(cells.length, z * layer));
  return { ...grid, cells };
}

const CRITIQUE: Schema = {
  type: 'OBJECT',
  properties: {
    score: { type: 'INTEGER', description: '0-10' },
    recognizable: { type: 'BOOLEAN', description: 'whether it reads as what it is meant to be' },
    problems: { type: 'ARRAY', items: { type: 'STRING' } },
    advice: { type: 'ARRAY', items: { type: 'STRING' } },
  },
  required: ['score', 'recognizable', 'problems', 'advice'],
};

interface ComplexRow {
  massing: string;
  seed: number;
  buildings: Array<{ typology: string; use: BuildingUse; storeys: number }>;
  measure: MassingMeasure;
  proof: { both: number; onlyGraph: number; onlyWalk: number; groundOut: number; problems?: string[] };
  coherence?: ComplexResult['coherence'];
  roofs: Record<string, number>;
  props?: { dressed: number; kept: number };
  ms: number;
  vote?: { score: number; recognizable: boolean; problems: string[]; advice: string[] };
  furnished?: boolean;
}

async function trial(name: string): Promise<Record<string, unknown>> {
  universeNow = name;
  console.log(`\n== ${name}`);
  const files = universeFiles(name);
  const models = new TrialModels(paidModels());
  if (models['paid']) (models['paid'] as AiModels).onCall = (r) => models.record(r);
  const k = await Kernel.boot({ files, store: memoryStore(), ai: models });
  k.council.onFeed = (e) => console.log(`  [${e.from}${e.to ? ` → ${e.to}` : ''}] ${e.kind}: ${e.text.slice(0, 220)}`);
  // A universe whose theme is not the seed's text word for word (orichalcum's of before) has no setting for the kernel (`complexModuleOf`):
  // the trial takes the module by the universe's setting, as the Genesis of today would have written it.
  let mod = k.complexModule() ?? complexModules(k.repo.working).find((m) => m.setting === SETTINGS[name]);
  if (!mod) throw new Error(`${name}: nessun modulo di complessi per la sua ambientazione`);
  if (!k.complexModule()) console.log(`  (il kernel non riconosce il tema di ${name}: il modulo ${mod.id} per nome)`);
  const setting = mod.setting;
  console.log(`  ambientazione ${setting}, modulo ${mod.id}: ${mod.massings.length} masse, ${mod.typologies.length} tipologie del seme`);
  const wish = WISHES[name];
  const world = bibleHead(readBible(k.repo.working)) || (k.repo.working[k.config.theme] ?? '');
  const style = k.repo.working['world/style.md'] ?? '';
  const manifestPath = `${mod.dir}manifest.json`;
  const reload = () => {
    k.applyFiles({ ...k.repo.working });
    mod = complexModules(k.repo.working).find((m) => m.setting === setting)!;
  };
  const report: Record<string, unknown> = { setting, module: mod.id, seedMassings: mod.massings.map((m) => m.name), seedTypologies: mod.typologies.map((t) => t.id) };

  // The massings: the Genesis's (the world's own kind), then one a region asks for.
  const massings: Array<{ name: string; concept: string; calls: number; measures: MassingMeasure[] }> = [];
  const failed: string[] = [];
  for (let i = 0; i < nMassings; i++) {
    const asked = i === 0 ? undefined : wish.massing;
    console.log(`  -- massa ${i + 1}${asked ? ` (la regione chiede «${asked.concept}»)` : ' (della Genesi)'}`);
    try {
      const r = await writeMassing(k.council, { mod: mod!, files: moduleFiles(k.repo.working, mod!.dir), world, guide: seedGuide ? bundledFiles[MASSING_GUIDE_PATH] : k.repo.working[MASSING_GUIDE_PATH], model: ARCHITECT, ...(asked ? { task: MASSING_WRITE_TASK, wish: { region: 'il quartiere della prova', ...asked } } : {}) });
      if (!r) {
        failed.push(`massa ${i + 1}: due risposte che non reggono`);
        continue;
      }
      const man = JSON.parse(k.repo.working[manifestPath]);
      man.massings = [...(man.massings ?? []), r.spec];
      k.repo.write(`${mod!.dir}${r.spec.program}`, `<!-- Massing "${r.spec.name}" of the complexes of ${setting}, written by the Architect in the paid trial (T596). -->\n${r.xml}`);
      k.repo.write(manifestPath, JSON.stringify(man, null, 2) + '\n');
      reload();
      massings.push({ name: r.spec.name, concept: r.spec.concept, calls: r.calls, measures: r.measures });
      console.log(`     «${r.spec.concept}» (${r.spec.name}), ${r.calls} chiamate: ${measureText(r.measures)}`);
    } catch (e) {
      failed.push(`massa ${i + 1}: ${(e as Error).message}`);
      console.log(`     errore: ${(e as Error).message}`);
    }
  }

  // The typologies, each for one of the new massings (or the seed's first, if none came).
  const targets = massings.length ? massings.map((m) => m.name) : [mod!.massings[0].name];
  const typologies: Array<{ id: string; name: string; massing: string; calls: number }> = [];
  for (let i = 0; i < Math.min(nTypologies, wish.typologies.length); i++) {
    const t = { ...wish.typologies[i], massing: targets[i % targets.length], weight: 0.6 };
    console.log(`  -- tipologia «${t.name}» per ${t.massing}`);
    try {
      const r = await writeTypology(k.council, { mod: mod!, files: moduleFiles(k.repo.working, mod!.dir), wish: t, style, model: ARCHITECT });
      if (!r) {
        failed.push(`tipologia «${t.name}»: due risposte che non reggono`);
        continue;
      }
      const man = JSON.parse(k.repo.working[manifestPath]);
      man.typologies = [...(man.typologies ?? []), r.typology];
      k.repo.write(manifestPath, JSON.stringify(man, null, 2) + '\n');
      reload();
      typologies.push({ id: r.typology.id, name: r.typology.name, massing: t.massing, calls: r.calls });
    } catch (e) {
      failed.push(`tipologia «${t.name}»: ${(e as Error).message}`);
      console.log(`     errore: ${(e as Error).message}`);
    }
  }

  // The quarter of the trial: the new massings, their new typologies first, the seed's that may dress them after.
  const quarter: QuarterSpec = {
    name: 'prova',
    concept: wish.massing.concept,
    massings: Object.fromEntries(targets.map((m) => [m, 1])),
    typologies: Object.fromEntries([...mod!.typologies.map((t) => [t.id, 0.25] as [string, number]), ...typologies.map((t) => [t.id, 1] as [string, number])]),
  };
  {
    const man = JSON.parse(k.repo.working[manifestPath]);
    man.quarters = [...(man.quarters ?? []).filter((q: QuarterSpec) => q.name !== quarter.name), quarter];
    k.repo.write(manifestPath, JSON.stringify(man, null, 2) + '\n');
    reload();
  }
  // What the Council wrote, kept beside the photos.
  const keep = path.join(OUT, name);
  fs.mkdirSync(path.join(keep, 'massings'), { recursive: true });
  fs.writeFileSync(path.join(keep, 'manifest.json'), k.repo.working[manifestPath]);
  for (const m of massings) {
    const spec = mod!.massings.find((x) => x.name === m.name)!;
    fs.writeFileSync(path.join(keep, 'massings', path.basename(spec.program)), k.repo.working[`${mod!.dir}${spec.program}`]);
  }

  // The complexes: every new massing at every seed, measured and photographed; the Scenografo furnishes each kind; the Artist judges.
  const rows: ComplexRow[] = [];
  const mf = moduleFiles(k.repo.working, mod!.dir);
  const interiors: Array<{ model: string; ok: boolean; summary: string }> = [];
  for (const m of massings) {
    const model = complexModelId(setting, m.name, quarter.name);
    console.log(`  -- ${onlyMassings ? 'i complessi' : "l'interno"} di ${model}`);
    if (!onlyMassings) {
      const made = await k.furnishing.make(model).catch((e) => ({ ok: false, summary: (e as Error).message }));
      interiors.push({ model, ok: made.ok, summary: made.summary });
      console.log(`     ${made.summary}`);
    }
    for (const seed of seeds) {
      const t0 = Date.now();
      let r: ComplexResult;
      try {
        r = buildComplex(mod!, mf, m.name, seed, { measure: true, quarter: quarter.name });
      } catch (e) {
        // The proof of a massing weaves its first seed only: another may not close (said, and the next seed tried).
        console.log(`     seme ${seed}: ${(e as Error).message.slice(0, 240)}`);
        rows.push({ massing: m.name, seed, failed: (e as Error).message.slice(0, 400) } as unknown as ComplexRow);
        continue;
      }
      const ms = Date.now() - t0;
      const info = r.info;
      const roofs: Record<string, number> = {};
      for (const kind of r.roofKinds) roofs[kind] = (roofs[kind] ?? 0) + 1;
      // The premises as the massing promised them, measured on the buildings this seed drew.
      const spec = mod!.massings.find((x) => x.name === m.name)!;
      const drawn = runMassing(mod!, spec, mf[mod!.dir + spec.program], info.seed, 10_000, quarter);
      const run = measureMassing(drawn.massing, drawn.buildings, info.seed);
      const row: ComplexRow = {
        massing: m.name,
        seed,
        buildings: info.buildings.map((b) => ({ typology: b.typology, use: b.use, storeys: b.storeys })),
        measure: run,
        proof: { both: info.proof.both, onlyGraph: info.proof.onlyGraph.length, onlyWalk: info.proof.onlyWalk, groundOut: info.proof.groundOut.length, ...(info.problems ? { problems: info.problems.slice(0, 4) } : {}) },
        ...(r.coherence ? { coherence: r.coherence } : {}),
        roofs,
        ...(info.props ? { props: info.props } : {}),
        ms,
      };
      const sides = fourSides(r.grid, r.palette);
      writePng(sides, `${name}-${m.name}-seme${seed}.png`);
      // The furnished form, as the game draws it: the ground storey from above.
      const f = onlyMassings ? undefined : await k.forms.settled(model, seed);
      if (f?.result) {
        row.furnished = true;
        writePng(render(cutAt(f.result.grid as Grid3, info.storey - 2), f.result.palette, 0, { ...cartoonRender(3), top: 6, front: 0 }), `${name}-${m.name}-seme${seed}-interno.png`);
      }
      if (!onlyMassings) row.vote = await vote(k.council, m.concept, info, r.grid, sides, seed);
      console.log(`     seme ${seed}: ${info.buildings.length} edifici, regola 10 ${row.proof.both} vani (solo grafo ${row.proof.onlyGraph}, pian terreno fuori ${row.proof.groundOut}), finestre allineate ${pct(r.coherence?.aligned)}, campate ${pct(r.coherence?.rhythm)}, ${ms} ms`);
      rows.push(row);
    }
  }
  return { ...report, massings, typologies, interiors, complexes: rows, failed, usd: calls.filter((c) => c.universe === name).reduce((s, c) => s + c.usd, 0) };
}


/** The Artist judges a complex from its four sides (`model.judge`, on Sonnet): the vote, or undefined if it could not look. */
async function vote(council: Council, concept: string, info: ComplexResult['info'], grid: Grid3, sides: Picture, seed: number): Promise<ComplexRow['vote']> {
  try {
    const names = [...new Set(info.buildings.map((b) => b.name))].join(', ');
    const raw = await council.ask<Partial<NonNullable<ComplexRow['vote']>>>(
      'artist',
      'model.judge',
      `Judge: a block of buildings of this world, «${concept}», on the lot of a place (${Math.round(grid.X / 16)} × ${Math.round(grid.Y / 16)} tiles); its buildings: ${names}.
The image shows it from four sides (front, right, back, left), as it looks in the world: flat bands of light and a dark outline where the part changes. Judge whether it reads as a quarter of this world (the buildings, their facades, their roofs, the streets and the open ground between them), also by how its parts read as outlines.`,
      CRITIQUE,
      { images: [`data:image/png;base64,${Buffer.from(png(shrink(sides, ARTIST_WIDTH))).toString('base64')}`], temperature: 0.3 },
    );
    const v = { score: Math.max(0, Math.min(10, Math.round(Number(raw.score) || 0))), recognizable: raw.recognizable === true, problems: (raw.problems ?? []).map(String), advice: (raw.advice ?? []).map(String) };
    console.log(`     seme ${seed}: voto ${v.score}/10 — ${v.problems[0] ?? ''}`);
    return v;
  } catch (e) {
    console.log(`     seme ${seed}: l'Artista non ha guardato: ${(e as Error).message}`);
    return undefined;
  }
}

/**
 * Only the votes (\`--voti\`): the complexes of a run already made (its misure.json and what the Council wrote, kept in <out>/<universe>/)
 * made again from the seed's module with that manifest and those massings, at the same seeds; the Artist judges those without a vote.
 */
async function votesOnly(name: string, saved: { setting: string; complexes: ComplexRow[]; massings: Array<{ name: string; concept: string }> }): Promise<void> {
  universeNow = name;
  console.log(`
== ${name} (solo i voti)`);
  const seedMod = complexModules(bundledFiles).find((m) => m.setting === saved.setting)!;
  const files: Record<string, string> = { ...universeFiles(name), [`${seedMod.dir}manifest.json`]: fs.readFileSync(path.join(OUT, name, 'manifest.json'), 'utf8') };
  for (const f of fs.readdirSync(path.join(OUT, name, 'massings'))) files[`${seedMod.dir}massings/${f}`] = fs.readFileSync(path.join(OUT, name, 'massings', f), 'utf8');
  const mod = complexModules(files).find((m) => m.setting === saved.setting)!;
  const mf = moduleFiles(files, mod.dir);
  const models = new TrialModels(paidModels());
  if (models['paid']) (models['paid'] as AiModels).onCall = (r) => models.record(r);
  const council = new Council(models, () => ({ files, palette: {}, catalog: [] }));
  for (const row of saved.complexes) {
    if (row.vote || (row as { failed?: string }).failed) continue;
    const r = buildComplex(mod, mf, row.massing, row.seed, { quarter: 'prova' });
    const sides = fourSides(r.grid, r.palette);
    row.vote = await vote(council, saved.massings.find((m) => m.name === row.massing)?.concept ?? row.massing, r.info, r.grid, sides, row.seed);
  }
}

const results: Record<string, unknown> = {};
const votesMode = flag('voti');
// `--aggiungi`: the universes asked are added to a run already made (its measures and its calls, the cap on the whole).
const before = votesMode || flag('aggiungi') ? (JSON.parse(fs.readFileSync(path.join(OUT, 'misure.json'), 'utf8')) as { results: Record<string, any> }) : undefined;
if (before) Object.assign(results, before.results);
if (before && fs.existsSync(path.join(OUT, 'chiamate.jsonl'))) calls.push(...fs.readFileSync(path.join(OUT, 'chiamate.jsonl'), 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l) as Logged));
const paidBefore = spent();
for (const name of ['neapolis', 'aurora', 'orichalcum'].filter((n) => !only || only.includes(n))) {
  try {
    if (votesMode) {
      const saved = results[name] as any;
      if (!saved?.complexes) continue;
      await votesOnly(name, saved);
      saved.usd = calls.filter((c) => c.universe === name).reduce((t, c) => t + c.usd, 0);
    } else results[name] = await trial(name);
  } catch (e) {
    results[name] = { error: (e as Error).message };
    console.log(`  ${name}: ${(e as Error).message}`);
  }
  fs.mkdirSync(OUT, { recursive: true });
  fs.writeFileSync(path.join(OUT, 'misure.json'), JSON.stringify({ date: new Date().toISOString(), offline, cap, results, spent: spent() }, null, 1) + '\n');
  fs.writeFileSync(path.join(OUT, 'chiamate.jsonl'), calls.map((c) => JSON.stringify(c)).join('\n') + (calls.length ? '\n' : ''));
}
console.log(`\nIn tutto ${calls.length} chiamate pagate, ${spent().toFixed(4)} $ (in questa corsa ${(spent() - paidBefore).toFixed(4)} $, tetto ${cap} $). Misure in ${path.relative('.', OUT)}.`);
process.exit(0);
