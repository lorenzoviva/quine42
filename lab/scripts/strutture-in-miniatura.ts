// T675: the structures shown smaller than they are drawn, the seed's houses the world shows in their place, the things drawn as buildings,
// and the things repeated in most places, in the universes on disk; offline, without calls, writing nothing in them:
//   npx vite-node lab/scripts/strutture-in-miniatura.ts -- <universo>… [--raggio 3] [--tag <tag>] [--foto <cartella>] [--anche <id,…>] [--punto x,y] [--json <file>]
// Every universe is read as the browser takes it (`prepareUniverse`, a kernel on the local models), its places within `--raggio` of the start
// reloaded from their plans (`reloadPlanned`: the maps on disk, never planned anew). `--tag`: the models and the modules as they were at that
// commit of the universe (`prima-della-run-4`: what the run began with), the places as the run left them. For every lot: its structure, the
// model it wears or the generic of its class that stands in for a missing one (the seed's «Casa a graticcio» on a lot of 5 or more, its
// «Casetta» under 5), the program run at its seed as the world runs it (its visible box in tiles, the storeys a body reaches, the highest
// ceiling, the door, the bands of windows), and where the program came from (the last commit that wrote it: the seed, the Sculptor of the
// `ModelDirector`, a reuse of the library, another size's program, a card, a regeneration). Then the things whose model is a building or that
// show a building's generic; every building one enters under Large of the library with storeys or a door lower than a person; the things and
// the structures in most places, and the voices of the library by role; the module of complexes the universe's name would choose.
// `--foto`: the flagged programs, the generics and the things drawn as buildings at the scale of the world (80 pixels a tile) beside the
// generic person, front and right side, in PNG; `--anche` adds the models it names (a piece of furniture, a thing of the plans). `--punto`:
// the lots and what stands within 8 tiles of a point of the world, its model or the generic that stands in for it, with its visible box.
// `--componi <r>` (T676d): the places within `r` of the start composed anew by the kernel from the universe's library, nearest first, each saved
// in memory before the next (as a wanderer walking out of the start makes them), never on the disk; then how often each structure repeats: in how
// many places, the most around any place (within 3), the longest run along a row or a column, the lots left to the common house, the things
// wider than a tile put inside. The same script over the kernel of before (`git archive` of a commit) gives the measure of before.
import { promises as fs } from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { bundledFiles } from '../../src/kernel/bundle';
import { prepareUniverse } from '../../src/kernel/universes';
import { Kernel } from '../../src/kernel/kernel';
import { memoryStore } from '../../src/kernel/repo';
import { MockAiModels } from '../../src/kernel/ai/mock';
import { habitableParts, runForm, vptOf, type ModelInfo } from '../../src/kernel/forms';
import { complexModuleOf } from '../../src/kernel/complex';
import { themeOfText } from '../../src/kernel/themes';
import { classFit } from '../../src/mj/check';
import { classOf, growsByRules, PARTS, partVoxels, tilesOf } from '../../src/mj/classes';
import { cartoonRender, render, sheet, type Picture } from '../../src/mj/photo';
import { MemoryChunks, type ChunkRecord, type ChunkStore } from '../../src/kernel/chunks';
import { KERNEL_VERSION } from '../../src/kernel/version';
import type { Grid3, PaletteEntry } from '../../src/mj/engine';
import { png } from './png';

const args = process.argv.slice(2).filter((a) => a !== '--');
const opt = (name: string) => {
  const i = args.indexOf(name);
  return i >= 0 ? args[i + 1] : undefined;
};
const R = Number(opt('--raggio') ?? 3);
const TAG = opt('--tag');
const PHOTOS = opt('--foto');
const JSON_OUT = opt('--json');
const COMPOSE = opt('--componi') !== undefined ? Number(opt('--componi')) : undefined;
const dirs = args.filter((a, i) => !a.startsWith('--') && !['--raggio', '--tag', '--foto', '--json', '--anche', '--punto', '--componi'].includes(args[i - 1]));
const GENERICS = new Set(['structure', 'building']);
/** A person stands 1.5 tiles tall (`person`, 1 × 0.75 × 1.5): a storey or a door lower than that is a miniature's. */
const PERSON = 1.5;
const r2 = (v: number) => Math.round(v * 100) / 100;
const tiles = (v: readonly number[]) => v.map((x) => r2(x).toFixed(2).replace('.', ',')).join(' × ');

/** What a program is as the world shows it: its visible box, the storeys a body reaches, the highest ceiling, the door, the bands of windows. */
interface Shown {
  vpt: number;
  tiles: [number, number, number];
  storeys: number;
  clear: number;
  door?: number;
  windows: number;
  /** The height of a storey as the windows draw them, in tiles (the visible height over the bands; undefined with fewer than two bands). */
  storey?: number;
  grid?: Grid3;
  palette?: Record<string, PaletteEntry>;
}

/** The bands of windows: the heights of the voxels whose colour is named a glass, a window, a porthole, grouped where they touch. */
function windowBands(g: Pick<Grid3, 'X' | 'Y' | 'Z' | 'cells' | 'alphabet'>, palette: Record<string, PaletteEntry>): number {
  const glass = g.alphabet.map((c) => {
    const p = palette[c];
    return !!p && !p.hidden && /vetr|finestr|glass|window|obl[oò]|persian|vetrat/i.test(String(p.name ?? ''));
  });
  if (!glass.some(Boolean)) return 0;
  const XY = g.X * g.Y;
  const zs = new Set<number>();
  for (let i = 0; i < g.cells.length; i++) if (glass[g.cells[i]]) zs.add(Math.floor(i / XY));
  let bands = 0;
  let last = -10;
  for (const z of [...zs].sort((a, b) => a - b)) {
    if (z - last > 2) bands++;
    last = z;
  }
  return bands;
}

/** Where a program came from: the last commit that wrote it, read as the kernel writes its messages. */
interface Origin {
  kind: string;
  when: string;
  during: boolean;
  from?: string;
}

function originOf(message: string, author: string, seedSame: boolean): Omit<Origin, 'when' | 'during'> {
  if (seedSame) return { kind: 'seme' };
  const reuse = /, come «.*» \(([^)]+)\) della libreria/.exec(message);
  if (reuse) return { kind: 'riuso della libreria (model.reuse)', from: reuse[1] };
  if (/lo stesso programma di un'altra taglia/.test(message)) return { kind: "il programma di un'altra taglia (ModelDirector.free)" };
  if (/il modello venuto con le carte/.test(message)) return { kind: 'carta portata' };
  if (/carte portate prima della Genesi/.test(message)) return { kind: 'carta portata con --porta' };
  if (/rigenera/i.test(message)) return { kind: 'rigenerazione' };
  if (/^(Concilio: )?scultore: /.test(message)) return { kind: 'Scultore (ModelDirector)' };
  if (/nasce dal seme/.test(message)) return { kind: 'seme alla nascita' };
  return { kind: `${author}: ${message.slice(0, 60)}` };
}

const report: Record<string, unknown> = {};

/** The places of a square of radius `r` around the start, the nearest first (then the row, then the column). */
function spiralOf(r: number): Array<[number, number]> {
  const out: Array<[number, number]> = [];
  for (let cy = -r; cy <= r; cy++) for (let cx = -r; cx <= r; cx++) out.push([cx, cy]);
  return out.sort((a, b) => Math.max(Math.abs(a[0]), Math.abs(a[1])) - Math.max(Math.abs(b[0]), Math.abs(b[1])) || a[1] - b[1] || a[0] - b[0]);
}

/** `--componi` (T676d): the places within `r` composed anew, nearest first, each saved in memory before the next; how often each structure repeats. */
async function composedRepetition(name: string, files: Record<string, string>, r: number) {
  const started = Date.now();
  const chunks = new MemoryChunks();
  const k = await Kernel.boot({ files, store: memoryStore(), ai: new MockAiModels(), chunks });
  const kk = k as unknown as { recordKey(ch: { cx: number; cy: number; key: string }): string; chunkKey(cx: number, cy: number): string };
  const chosen = new Map<string, string>();
  let wideInside = 0, wideOutOfRoom = 0, places = 0;
  for (const [cx, cy] of spiralOf(r)) {
    const plan = await k.composeAt(cx, cy);
    if (!plan) continue;
    places++;
    await chunks.save(kk.recordKey({ cx, cy, key: kk.chunkKey(cx, cy) }), { plan });
    const st = plan.structures?.find((x) => x.complex === undefined);
    const complex = plan.structures?.some((x) => x.complex !== undefined);
    chosen.set(`${cx},${cy}`, complex ? '(complesso)' : (st?.concept ?? '-'));
    for (const o of plan.objects) {
      if (o.where !== 'inside') continue;
      const m = k.modules.get(o.module)?.manifest;
      const info = m?.appearance?.model ? k.forms.info(m.appearance.model) : undefined;
      const c = classOf(info?.class ?? m?.appearance?.class);
      if (!c || GENERICS.has(c.id) || Math.max(...tilesOf(c, info?.size ?? m?.appearance?.size).slice(0, 2)) <= 1) continue;
      wideInside++;
      const size = st?.size;
      if (!size || !['large', 'huge', 'gargantuan'].includes(size)) wideOutOfRoom++;
    }
  }
  const counts = new Map<string, number>();
  for (const c of chosen.values()) if (c !== '-' && c !== '(complesso)') counts.set(c, (counts.get(c) ?? 0) + 1);
  const most = new Map<string, number>();
  const run = new Map<string, number>();
  for (const [key, c] of chosen) {
    if (c === '-' || c === '(complesso)') continue;
    const [cx, cy] = key.split(',').map(Number);
    let n = 0;
    for (let dy = -3; dy <= 3; dy++) for (let dx = -3; dx <= 3; dx++) if (chosen.get(`${cx + dx},${cy + dy}`) === c) n++;
    most.set(c, Math.max(most.get(c) ?? 0, n));
    for (const [dx, dy] of [[1, 0], [0, 1]]) {
      let m = 1;
      while (chosen.get(`${cx + dx * m},${cy + dy * m}`) === c) m++;
      run.set(c, Math.max(run.get(c) ?? 0, m));
    }
  }
  const none = [...chosen.values()].filter((c) => c === '-').length;
  const complexes = [...chosen.values()].filter((c) => c === '(complesso)').length;
  const top = [...counts].sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1));
  console.log(`
## ${name}: ${places} luoghi composti entro ${r} (kernel ${KERNEL_VERSION})
`);
  console.log(`Casa comune (nessuna voce): ${none}; complessi: ${complexes}; voci diverse: ${counts.size}; cose larghe dentro: ${wideInside} (${wideOutOfRoom} fuori da una Grande).
`);
  console.log('| voce | luoghi | il più attorno a un luogo (7 × 7) | fila più lunga |');
  console.log('|---|---|---|---|');
  for (const [c, n] of top.slice(0, 12)) console.log(`| «${c.slice(0, 70)}» | ${n} | ${most.get(c)} | ${run.get(c)} |`);
  console.log(`
(${Math.round((Date.now() - started) / 1000)} s)`);
  return { kernel: KERNEL_VERSION, places, none, complexes, voices: counts.size, wideInside, wideOutOfRoom, top: top.map(([concept, n]) => ({ concept, places: n, most: most.get(concept), run: run.get(concept) })) };
}

for (const d of dirs) {
  const dir = path.resolve(d);
  const name = path.basename(dir);
  const git = (...a: string[]) => execFileSync('git', a, { cwd: dir, encoding: 'utf8', maxBuffer: 1e9 });
  const started = Date.now();
  const tracked = (TAG ? git('ls-tree', '-r', '--name-only', '-z', TAG) : git('ls-files', '-z')).split('\0').filter(Boolean);
  const files: Record<string, string> = {};
  for (const p of tracked) if (!p.startsWith('maps/') && !p.startsWith('.')) files[p] = TAG ? git('show', `${TAG}:${p}`) : await fs.readFile(path.join(dir, p), 'utf8');
  const up = prepareUniverse(files, bundledFiles);
  if (COMPOSE !== undefined) {
    report[name] = await composedRepetition(name, up.files, COMPOSE);
    continue;
  }
  const plans = new Map<string, ChunkRecord>();
  const mapFile = (key: string) => path.join(dir, 'maps', `${key.replace(/[:,]/g, '_')}.json`);
  const store: ChunkStore = {
    async load(key) {
      const t = await fs.readFile(mapFile(key), 'utf8').catch(() => undefined);
      if (!t) return undefined;
      const rec = JSON.parse(t) as ChunkRecord;
      plans.set(key.slice(key.lastIndexOf(':') + 1), JSON.parse(t) as ChunkRecord);
      return rec;
    },
    async save() {},
    async clear() {},
  };
  const k = await Kernel.boot({ files: up.files, store: memoryStore(), ai: new MockAiModels(), chunks: store });
  const S = k.config.chunkSize;

  // Where every program came from: the last commit that wrote it (newest first, the first seen is the last), up to the tag if one is given.
  const origins = new Map<string, Origin>();
  const tagAt = (() => {
    try {
      return git('log', '-1', '--format=%ct', TAG ?? 'prima-della-run-4').trim();
    } catch {
      return undefined;
    }
  })();
  let current: { when: string; at: number; author: string; message: string } | undefined;
  for (const line of git('log', '--format=\x01%ct|%ad|%an|%s', '--date=format:%d/%m %H:%M', '--name-only', ...(TAG ? [TAG] : []), '--', 'models/').split('\n')) {
    if (line.startsWith('\x01')) {
      const [at, when, author, ...rest] = line.slice(1).split('|');
      current = { at: Number(at), when, author, message: rest.join('|') };
      continue;
    }
    const m = /^models\/(.+)\.xml$/.exec(line.trim());
    if (!m || !current || origins.has(m[1])) continue;
    const seedSame = bundledFiles[`models/${m[1]}.xml`] !== undefined && bundledFiles[`models/${m[1]}.xml`] === up.files[`models/${m[1]}.xml`];
    origins.set(m[1], { ...originOf(current.message, current.author, seedSame), when: current.when, during: tagAt !== undefined && !TAG && current.at > Number(tagAt) });
  }
  const origin = (id: string): Origin => origins.get(id) ?? (bundledFiles[`models/${id}.xml`] !== undefined ? { kind: 'seme', when: '', during: false } : { kind: up.files[`models/${id}.xml`] === undefined ? 'mai scolpito' : '?', when: '', during: false });
  // When every place was first planned (the commit that added its map): one planned after the tag (`prima-della-run-4`, or `--tag`) was
  // composed by the kernel (ADR-0352: since 0.13.3x every new place is); one of before, by the Cartographer of the generation. A composed place
  // named from the reserve loses `unnamed` (`nameComposed`), so the flag alone undercounts them.
  const born = new Map<string, number>();
  let bornAt = 0;
  for (const line of git('log', '--diff-filter=A', '--format=\x01%ct', '--name-only', '--', 'maps/').split('\n')) {
    if (line.startsWith('\x01')) bornAt = Number(line.slice(1));
    else {
      const m = /_(-?\d+)_(-?\d+)\.json$/.exec(line.trim());
      if (m && !born.has(`${m[1]},${m[2]}`)) born.set(`${m[1]},${m[2]}`, bornAt);
    }
  }
  const composedPlan = (key: string, rec: ChunkRecord | undefined) => !!rec?.plan.unnamed || (tagAt !== undefined && (born.get(key) ?? Infinity) > Number(tagAt));

  // The places within the radius, reloaded from their plans.
  for (let x = -R; x <= R; x++) for (let y = -R; y <= R; y++) await k.reloadPlanned(x, y);

  const shownCache = new Map<string, Shown>();
  const shown = (model: string, seed: number): Shown => {
    const key = `${model}#${seed}`;
    const got = shownCache.get(key);
    if (got) return got;
    const info = k.forms.info(model);
    let out: Shown = { vpt: vptOf(info), tiles: [0, 0, 0], storeys: 0, clear: 0, windows: 0 };
    if (model.startsWith('complex-')) {
      const box = k.forms.entryTiles(model);
      if (box) out.tiles = [box[0], box[1], box[2]];
    } else {
      const req = k.forms.request(model, seed, undefined, { bare: true });
      if (req)
        try {
          const r = runForm(req);
          const vpt = req.vpt ?? vptOf(info);
          const fit = classFit(r.grid, r.palette, vpt, tilesOf(classOf(info?.class ?? 'object')!, info?.size));
          const parts = habitableParts(r.grid, r.palette, vpt, partVoxels(vpt).storey.clear, req.base ?? 0, r.model.actions, req.seed);
          const windows = windowBands(r.grid, r.palette);
          const door = parts.doors.length ? Math.max(...parts.doors.map((x) => x.height)) / vpt : undefined;
          out = {
            vpt,
            tiles: fit.tiles,
            storeys: parts.storeys.length,
            clear: parts.rooms.length ? Math.max(...parts.rooms.map((x) => x.clear)) / vpt : 0,
            ...(door !== undefined ? { door } : {}),
            windows,
            ...(windows >= 2 ? { storey: fit.tiles[2] / windows } : {}),
            grid: r.grid as Grid3,
            palette: r.palette,
          };
        } catch (e) {
          console.log(`  (${model} non gira: ${(e as Error).message.slice(0, 120)})`);
        }
    }
    shownCache.set(key, out);
    return out;
  };

  // --- The lots ---------------------------------------------------------------------------------------------------------------------------
  interface LotRow {
    place: string;
    composed: boolean;
    layout: string;
    lot: string;
    side: number;
    long: number;
    lotClass: string;
    concept: string;
    size?: string;
    asked?: string;
    model: string;
    wanted?: string;
    entry?: ModelInfo;
    shown: Shown;
    flags: string[];
  }
  const lots: LotRow[] = [];
  for (const id of k.ecs.query('structure', 'form', 'pos', 'origin')) {
    const s = k.ecs.get(id, 'structure') as { model?: string; concept: string; class: string; size?: string };
    const f = k.ecs.get(id, 'form') as { model: string; wanted?: string; seed: number };
    const p = k.ecs.get(id, 'pos') as { x: number; y: number };
    const o = (k.ecs.get(id, 'origin') as { key: string }).key;
    const ch = k.chunkAt(p.x, p.y);
    if (!ch) continue;
    const at = Number(o.slice(o.lastIndexOf('#s') + 2));
    const b = ch.lots[at];
    const w = b ? b.x1 - b.x0 + 1 : 0, h = b ? b.y1 - b.y0 + 1 : 0;
    const rec = plans.get(ch.key);
    const asked = (rec?.plan.structures ?? []).map((x) => (typeof x === 'string' ? undefined : x)).find((x) => x?.concept === s.concept)?.size;
    const sh = shown(f.model, f.seed);
    const side = Math.min(w, h), long = Math.max(w, h);
    const foot = Math.max(sh.tiles[0], sh.tiles[1]);
    const flags: string[] = [];
    if (f.wanted && GENERICS.has(f.model)) flags.push(`generico del seme (manca ${f.wanted})`);
    else if (GENERICS.has(f.model)) flags.push('casa comune del seme');
    if (b && long >= 5 && foot / side < 0.6 && !f.model.startsWith('complex-')) flags.push(`piccola sul lotto (${Math.round((foot / side) * 100)} %)`);
    if (b && foot > long + 0.25) flags.push(`oltre il lotto (${r2(foot)} su ${long})`);
    if (sh.storey !== undefined && sh.storey < PERSON) flags.push(`piani in miniatura (${sh.windows} file di finestre, ${r2(sh.storey)} caselle l'una)`);
    if (sh.door !== undefined && sh.door < PERSON) flags.push(`porta in miniatura (${r2(sh.door)} caselle)`);
    if (!f.model.startsWith('complex-') && sh.storeys >= 1 && sh.clear > 0 && sh.clear < PERSON) flags.push(`soffitto in miniatura (${r2(sh.clear)} caselle)`);
    lots.push({ place: ch.key, composed: composedPlan(ch.key, rec), layout: String(rec?.plan.layout ?? '?'), lot: b ? `${w}×${h}` : 'blocco', side, long, lotClass: s.class, concept: s.concept, ...(s.size ? { size: s.size } : {}), ...(asked ? { asked } : {}), model: f.model, ...(f.wanted ? { wanted: f.wanted } : {}), ...(k.forms.info(f.model) ? { entry: k.forms.info(f.model) } : {}), shown: sh, flags });
  }

  // --- The things drawn as buildings, or as a building's generic ---------------------------------------------------------------------
  const BUILT = new Set(['structure', 'building', 'monument']);
  interface ThingRow {
    module: string;
    model: string;
    wanted?: string;
    places: Set<string>;
    shown: Shown;
    appClass: string;
  }
  const things = new Map<string, ThingRow>();
  for (const id of k.ecs.query('form', 'pos', 'module')) {
    if (k.ecs.has(id, 'structure')) continue;
    const f = k.ecs.get(id, 'form') as { model: string; wanted?: string; seed: number };
    const cls = k.forms.info(f.model)?.class ?? '?';
    if (!BUILT.has(cls)) continue;
    const mod = (k.ecs.get(id, 'module') as { id: string }).id;
    const p = k.ecs.get(id, 'pos') as { x: number; y: number };
    const key = `${mod}|${f.model}`;
    const row = things.get(key) ?? { module: mod, model: f.model, ...(f.wanted ? { wanted: f.wanted } : {}), places: new Set<string>(), shown: shown(f.model, f.seed), appClass: String(k.modules.get(mod)?.manifest.appearance?.class ?? '-') };
    row.places.add(`${Math.floor(p.x / S)},${Math.floor(p.y / S)}`);
    things.set(key, row);
  }

  // --- The things of the plans in most places (every map on disk, not only the radius) ------------------------------------------------
  // The structures of the plans in most places too, and the voices of the library by role the composer draws among (T660, ADR-0345): a role
  // with one voice, or the voices with no role on a lot that holds no Large, give the same building wherever the draw lands on them.
  const counts = new Map<string, { places: number; composed: number; inside: number }>();
  const built = new Map<string, { composed: number; drawn: number }>();
  let mapsAll = 0, mapsComposed = 0;
  for (const f of await fs.readdir(path.join(dir, 'maps')).catch(() => [] as string[])) {
    const at = /_(-?\d+)_(-?\d+)\.json$/.exec(f);
    if (!at) continue;
    const rec = JSON.parse(await fs.readFile(path.join(dir, 'maps', f), 'utf8')) as ChunkRecord;
    const composed = composedPlan(`${at[1]},${at[2]}`, rec);
    mapsAll++;
    if (composed) mapsComposed++;
    const seen = new Set<string>();
    for (const o of rec.plan?.objects ?? []) {
      if (seen.has(o.module)) continue;
      seen.add(o.module);
      const c = counts.get(o.module) ?? { places: 0, composed: 0, inside: 0 };
      c.places++;
      if (composed) c.composed++;
      if (o.where === 'inside') c.inside++;
      counts.set(o.module, c);
    }
    for (const s of rec.plan?.structures ?? []) {
      if (typeof s !== 'object' || !s || s.complex) continue;
      const c = built.get(s.concept) ?? { composed: 0, drawn: 0 };
      if (composed) c.composed++;
      else c.drawn++;
      built.set(s.concept, c);
    }
  }
  const frequent = [...counts].filter(([id]) => !k.modules.get(id)?.manifest.persona).sort((a, b) => b[1].places - a[1].places).slice(0, 6);
  const repeated = [...built].sort((a, b) => b[1].composed + b[1].drawn - (a[1].composed + a[1].drawn)).slice(0, 4);
  const voices = new Map<string, string[]>();
  for (const r of k.reusable()) voices.set(r.role ?? '-', [...(voices.get(r.role ?? '-') ?? []), `${r.concept.slice(0, 48)} (${r.sizes.join('/')})`]);

  // --- The library's buildings one enters under Large, every one (not only those on the lots within the radius), at their first seed --------
  const small: Array<{ id: string; info: ModelInfo; shown: Shown; flags: string[] }> = [];
  for (const [id, info] of Object.entries(k.forms.models())) {
    const cls = classOf(info.class);
    if (!cls || !['structure', 'building'].includes(cls.id) || growsByRules(cls, info.size) || GENERICS.has(id) || /^(corona-|schermo-|circuito-|part-|prop-|complex-)/.test(id)) continue;
    const s = shown(id, 1);
    const flags: string[] = [];
    if (s.storey !== undefined && s.storey < PERSON) flags.push(`${s.windows} file di finestre da ${r2(s.storey)}`);
    if (s.door !== undefined && s.door < PERSON) flags.push(`porta ${r2(s.door)}`);
    if (flags.length) small.push({ id, info, shown: s, flags });
  }

  // --- The module of complexes ----------------------------------------------------------------------------------------------------------
  const said = k.config.setting;
  const byTheme = complexModuleOf(k.files, themeOfText(k.files[k.config.theme] ?? '')?.id)?.setting;
  const chosen = k.complexModule()?.setting;

  // --- The report -----------------------------------------------------------------------------------------------------------------------
  console.log(`\n## ${name}${TAG ? ` (modelli al tag ${TAG})` : ''}\n`);
  console.log(`- universo: nome «${k.config.name}», setting ${said ?? 'non detto'}, complessi ${k.config.complexes === true ? 'accesi' : 'spenti'}; il modulo dei complessi: ${chosen ?? 'nessuno'}${!said && byTheme ? ' (dal tema)' : ''}; casa comune ${k.terrain?.manifest.commonHouse ? 'sua' : 'nessuna: i generici del seme'}`);
  const generic = lots.filter((l) => l.wanted && GENERICS.has(l.model));
  const seedHouses = lots.filter((l) => !l.wanted && GENERICS.has(l.model));
  console.log(`- lotti entro ${R} luoghi dal centro: ${lots.length}; col generico del seme al posto del modello che manca: ${generic.length} (Casa a graticcio ${generic.filter((l) => l.model === 'structure').length}, Casetta ${generic.filter((l) => l.model === 'building').length}); case comuni del seme: ${seedHouses.length}; complessi ${lots.filter((l) => l.model.startsWith('complex-')).length}`);
  const flagged = lots.filter((l) => l.flags.length);
  // Grouped by the model a lot wants (the generic stands in for many) and the flags: one line per program, with its lots.
  const groups = new Map<string, LotRow[]>();
  for (const l of flagged) {
    const key = `${l.wanted ?? l.model}|${l.flags.map((x) => x.replace(/ \(.*$/, '')).join(',')}`;
    groups.set(key, [...(groups.get(key) ?? []), l]);
  }
  console.log(`\n| modello | voce (classe, taglia, vpt) | da dove | lotti | come si mostra (caselle) | piani raggiunti · soffitto · porta · file di finestre | perché |`);
  console.log('|---|---|---|---|---|---|---|');
  // What the world noted of a model that is missing (`world/shortfalls.json`): the Sculptor's error or refusal, when, how many times.
  const lacks = (() => {
    try {
      return (JSON.parse(k.files['world/shortfalls.json'] ?? '{}') as { entries?: Array<{ request: string; agent: string; outcome: string; reason: string; times: number; last: string }> }).entries ?? [];
    } catch {
      return [];
    }
  })();
  const lackOf = (concept: string) => lacks.find((x) => x.agent === 'sculptor' && x.request.includes(`«${concept}»`));
  for (const ls of [...groups.values()].sort((a, b) => b.length - a.length)) {
    const l = ls[0];
    const e = l.entry;
    const lack = l.wanted ? lackOf(l.concept) : undefined;
    const o: Origin = l.wanted ? { kind: lack ? `manca: ${lack.outcome === 'error' ? 'errore' : 'rifiutato'} dello Scultore ×${lack.times} (${lack.reason.replace(/\{"type".*$/s, 'init della CLI').replace(/[|\n]/g, ' ').slice(0, 70)})` : 'manca: mai scolpito', when: lack?.last ?? '', during: false } : origin(l.model);
    const lotsText = [...new Set(ls.map((x) => `${x.lot} ${x.composed ? 'composto' : 'del Cartografo'} (${x.layout})`))].slice(0, 3).join(', ');
    const places = [...new Set(ls.map((x) => x.place))];
    console.log(`| \`${l.model}\`${l.wanted ? ` al posto di \`${l.wanted}\`` : ''} «${l.concept.slice(0, 50)}» | ${e?.class ?? '?'}, ${e?.size ?? classOf(e?.class)?.taglia ?? '-'}${l.asked && l.asked !== l.size ? ` (chiesta ${l.asked})` : ''}, ${l.shown.vpt} | ${o.kind}${o.from ? ` di \`${o.from}\`` : ''}${o.when ? `, ${o.when}` : ''}${o.during ? ' (nella run)' : ''} | ${ls.length} in ${places.length} luoghi (${places.slice(0, 4).join('; ')}${places.length > 4 ? '…' : ''}): ${lotsText} | ${tiles(l.shown.tiles)} | ${l.shown.storeys} · ${r2(l.shown.clear)} · ${l.shown.door !== undefined ? r2(l.shown.door) : '-'} · ${l.shown.windows} | ${l.flags.join('; ')} |`);
  }
  if (things.size) {
    console.log(`\n| cosa | classe | modello disegnato | luoghi | come si mostra (caselle) |`);
    console.log('|---|---|---|---|---|');
    for (const t of [...things.values()].sort((a, b) => b.places.size - a.places.size)) console.log(`| \`${t.module}\` | ${t.appClass} | \`${t.model}\`${t.wanted ? ` (generico: manca \`${t.wanted}\`, ${origin(t.wanted).kind}${origin(t.wanted).when ? ` ${origin(t.wanted).when}` : ''})` : ''} | ${t.places.size} | ${tiles(t.shown.tiles)} |`);
  }
  console.log(`\nIn tutta la libreria, gli edifici che si entrano sotto la Grande con i piani o la porta più bassi di una persona (seme 1): ${small.length}${small.length ? `: ${small.map((x) => `\`${x.id}\` (${x.info.class} ${x.info.size ?? classOf(x.info.class)?.taglia}, ${origin(x.id).kind.replace(/ \(.*$/, '')} ${origin(x.id).when}: ${x.flags.join(', ')})`).join('; ')}` : ''}`);
  console.log(`\nLe cose nei piani di più luoghi (${mapsAll} piani su disco, ${mapsComposed} composti dal kernel dopo il tag; le persone escluse):`);
  for (const [id, c] of frequent) {
    const m = k.modules.get(id)?.manifest;
    console.log(`- \`${id}\` «${m?.name ?? '?'}»: ${c.places} luoghi (${Math.round((c.places / Math.max(1, mapsAll)) * 100)} %; ${c.composed} composti, ${c.inside} dentro), regola ${JSON.stringify(m?.spawn ?? null)}, ruolo ${m?.role ?? '-'}, classe ${m?.appearance?.class ?? '-'} ${m?.appearance?.size ?? ''}`);
  }
  console.log(`\nLe strutture nei piani di più luoghi (composte dal kernel + del Cartografo): ${repeated.map(([c, n]) => `«${c.slice(0, 60)}» ${n.composed} + ${n.drawn}`).join('; ')}`);
  console.log(`\nLe voci della libreria per ruolo, fra cui il kernel compone (\`Kernel.reusable\`, i programmi del seme solo in un mondo della sua epoca):`);
  for (const [role, list] of [...voices].sort((a, b) => b[1].length - a[1].length)) console.log(`- ${role === '-' ? 'senza ruolo' : role} ${list.length}: ${list.slice(0, 6).join('; ')}${list.length > 6 ? '…' : ''}`);
  console.log(`\n(${Math.round((Date.now() - started) / 1000)} s)`);
  report[name] = {
    tag: TAG,
    setting: said,
    complexes: k.config.complexes === true,
    complexModule: chosen,
    lots: lots.map(({ shown: sh, entry, ...l }) => ({ ...l, entry: entry ? { class: entry.class, size: entry.size, vpt: entry.vpt, author: entry.author } : undefined, shown: { ...sh, grid: undefined, palette: undefined }, origin: origin(l.model) })),
    things: [...things.values()].map((t) => ({ module: t.module, model: t.model, wanted: t.wanted, places: [...t.places], tiles: t.shown.tiles })),
    frequent: frequent.map(([id, c]) => ({ id, ...c })),
    repeated: repeated.map(([concept, c]) => ({ concept, ...c })),
    library: small.map((x) => ({ id: x.id, class: x.info.class, size: x.info.size, origin: origin(x.id), flags: x.flags, tiles: x.shown.tiles })),
    voices: Object.fromEntries(voices),
  };

  // --- Around a point (`--punto x,y`): the lots with their tiles and what stands within 8 tiles, its model or the generic for it, its box ----
  const point = opt('--punto')?.split(',').map(Number);
  if (point && point.length === 2 && point.every(Number.isFinite)) {
    const [px, py] = point;
    // The things inside the lots go in once their structures' forms are settled (`placeInside`): a moment for the promises to end.
    for (let i = 0; i < 50; i++) await new Promise((r) => setTimeout(r, 20));
    console.log(`\nAttorno a ${px},${py}:`);
    for (const ch of [...new Set(k.ecs.query('chunk').map((id) => (k.ecs.get(id, 'chunk') as { key: string }).key))].map((key) => k.chunkAt(Number(key.split(',')[0]) * S, Number(key.split(',')[1]) * S)))
      for (const b of ch?.lots ?? []) {
        const X0 = ch!.cx * S + b.x0, Y0 = ch!.cy * S + b.y0, X1 = ch!.cx * S + b.x1 + 1, Y1 = ch!.cy * S + b.y1 + 1;
        if (X1 >= px - 8 && X0 <= px + 8 && Y1 >= py - 8 && Y0 <= py + 8) console.log(`- lotto di ${ch!.key}: x ${X0}..${X1}, y ${Y0}..${Y1} (${b.x1 - b.x0 + 1} × ${b.y1 - b.y0 + 1})`);
      }
    for (const id of k.ecs.query('form', 'pos')) {
      const p = k.ecs.get(id, 'pos') as { x: number; y: number };
      if (Math.abs(p.x - px) > 8 || Math.abs(p.y - py) > 8) continue;
      const f = k.ecs.get(id, 'form') as { model: string; wanted?: string; seed: number };
      const what = (k.ecs.get(id, 'module') as { id: string } | undefined)?.id ?? (k.ecs.get(id, 'structure') as { concept: string } | undefined)?.concept.slice(0, 50) ?? '?';
      const sh = BUILT.has(k.forms.info(f.model)?.class ?? '') ? shown(f.model, f.seed) : undefined;
      console.log(`- ${what} a ${p.x.toFixed(2)},${p.y.toFixed(2)}: ${f.model}${f.wanted ? ` (manca ${f.wanted})` : ''}${sh ? `, ${tiles(sh.tiles)} caselle` : ''}`);
    }
  }

  // --- The photographs: the flagged programs at the scale of the world, beside the generic person ---------------------------------------
  if (PHOTOS) {
    await fs.mkdir(PHOTOS, { recursive: true });
    const person = shown('person', 1);
    const at = (s: Shown, view: number): Picture | undefined => (s.grid && s.palette ? render(s.grid, s.palette, view, cartoonRender(Math.max(1, Math.round(80 / s.vpt)))) : undefined);
    const done = new Set<string>();
    // The flagged lots' programs, the generics, the things drawn as buildings, and what `--anche` names (a thing, a piece of furniture).
    const also = (opt('--anche') ?? '').split(',').filter((id) => id && k.forms.info(id));
    for (const [model, s] of [...[...flagged, ...lots.filter((x) => GENERICS.has(x.model))].map((l) => [l.model, l.shown] as const), ...[...things.values()].map((t) => [t.model, t.shown] as const), ...also.map((id) => [id, shown(id, 1)] as const)]) {
      if (done.has(model) || model.startsWith('complex-')) continue;
      done.add(model);
      const views = [0, 1].map((v) => at(s, v)).filter((p): p is Picture => !!p);
      const me = at(person, 0);
      if (!views.length || !me) continue;
      await fs.writeFile(path.join(PHOTOS, `${name}-${model}.png`), png(sheet([me, ...views], 1, 8, [112, 150, 84])));
    }
  }
}
if (JSON_OUT) await fs.writeFile(JSON_OUT, JSON.stringify(report, null, 1));
console.log(`\nUna persona è alta ${PERSON} caselle; un piano vuole ${r2(PARTS.storey.clear)} caselle di soffitto, una porta ${r2(PARTS.door.height)} (ADR-0179).`);
process.exit(0);
