// T819: the places of a copy of a universe composed (again) with today's kernel, with nobody's models: who lives where, how many homes and households each
// place has, how long a place takes. The copy has been emptied first (`node lab/banco/prova-nuovi/ricomponi.mjs universes/<copy>`), or is as it was left:
// its places are then loaded, and the households they wait for come in. Writes the plans in `maps/` and the files the kernel changed, in one commit
// (`--prova`: writes nothing).
//   npx vite-node lab/banco/abitanti/componi.ts -- universes/<copy> [--lato 4] [--gente] [--prova]
// `--case`, `--famiglie`, `--vicine`: another rule than the kernel's (`HOUSEHOLDS`), to measure what more people cost.
// `--riserva <n>`: as many nuclei more in the reserve first, made of the world's own with other names (nobody's call): the people a bench needs.
// `--gente`: the people the places still wait for are written by the local models, a land at a time, as the deferred generation asks them of the Council.
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { MockAiModels } from '../../../src/kernel/ai/mock';
import { engineVersion } from '../../../server/formsEngine';
import { diskForms } from '../../../src/session/formsDisk';
import { bundledFiles } from '../../../src/kernel/bundle';
import type { ChunkRecord, ChunkStore } from '../../../src/kernel/chunks';
import { householdSteps, spiral } from '../../../src/kernel/deferred';
import { sharedForms } from '../../../src/kernel/forms';
import { HOUSEHOLDS } from '../../../src/kernel/homes';
import { Kernel } from '../../../src/kernel/kernel';
import { memoryStore } from '../../../src/kernel/repo';
import { similarNames, type Individual, type Nucleus } from '../../../src/kernel/npc/model';
import { Rng } from '../../../src/kernel/rng';
import type { FileMap } from '../../../src/kernel/types';
import { prepareUniverse } from '../../../src/kernel/universes';

const argv = process.argv.slice(2).filter((a) => a !== '--');
const has = (name: string) => argv.includes(name) && !!argv.splice(argv.indexOf(name), 1);
const side = argv.includes('--lato') ? Number(argv.splice(argv.indexOf('--lato'), 2)[1]) : 4;
const num = (name: string) => (argv.includes(name) ? Number(argv.splice(argv.indexOf(name), 2)[1]) : undefined);
for (const [flag, key] of [['--case', 'homes'], ['--famiglie', 'most'], ['--vicine', 'near']] as const) {
  const n = num(flag);
  if (n !== undefined) (HOUSEHOLDS as Record<string, number>)[key] = n;
}
const extra = num('--riserva') ?? 0;
const write = has('--gente'), dry = has('--prova');
const dir = argv[0];

sharedForms.backing = diskForms(path.join(process.cwd(), 'node_modules/.cache/quine-forms', engineVersion()));
/** The reserve with `n` nuclei more, for the commons and for any house: those of the world again, each with names and a surname of their own. */
function grow(text: string, n: number): string {
  const file = JSON.parse(text) as { people: Individual[]; reserve?: Nucleus[] };
  const reserve = file.reserve ?? [];
  const taken = [...file.people, ...reserve.flatMap((x) => x.members)].map((m) => m.name);
  const rng = new Rng(819), pick = (x: string) => x[rng.int(x.length)];
  const word = (k: number) => Array.from({ length: k }, () => pick('bcdfglmnprstvz') + pick('aeiou')).join('').replace(/^./, (c) => c.toUpperCase());
  const firsts: string[] = [];
  for (let i = 0; i < 40_000 && firsts.length < n * 4; i++) {
    const x = word(3 + rng.int(3));
    if (![...taken, ...firsts].some((t) => similarNames(t, x))) firsts.push(x);
  }
  const models = reserve.filter((x) => x.members.length >= 3);
  const surnames = Array.from({ length: n }, () => `${word(4)}tti`);
  const more = Array.from({ length: n }, (_, i): Nucleus | undefined => {
    const from = models[i % models.length];
    const names = from.members.map((m, j) => {
      const first = firsts[i * 4 + j];
      return first && (m.species === 'animal' ? first : `${first} ${surnames[i]}`);
    });
    if (names.some((x) => !x)) return undefined;
    const said = (x: string) => from.members.reduce((t, m, j) => t.replaceAll(m.name, names[j]!), x);
    const { region: _r, fits: _f, ...rest } = JSON.parse(said(JSON.stringify(from))) as Nucleus;
    return rest;
  });
  return JSON.stringify({ ...file, reserve: [...reserve, ...more.filter((x) => !!x)] }, null, 2) + String.fromCharCode(10);
}

const raw: FileMap = {};
const walk = (d: string, base: string): void => {
  for (const e of fs.readdirSync(d, { withFileTypes: true })) {
    if (e.name.startsWith('.') || (!base && e.name === 'maps')) continue;
    const rel = base ? `${base}/${e.name}` : e.name;
    if (e.isDirectory()) walk(path.join(d, e.name), rel);
    else raw[rel] = fs.readFileSync(path.join(d, e.name), 'utf8').replace(/\r\n/g, '\n');
  }
};
walk(dir, '');
const files = prepareUniverse(raw, bundledFiles).files;
if (extra) files['world/people.json'] = grow(files['world/people.json'], extra);
const plans = new Map<string, ChunkRecord>();
const fileOf = (key: string) => path.join(dir, 'maps', `${key.replace(/[:,]/g, '_')}.json`);
const chunks: ChunkStore = {
  async load(key) {
    const made = plans.get(key);
    if (made) return structuredClone(made);
    const t = await fs.promises.readFile(fileOf(key), 'utf8').catch(() => undefined);
    return t ? (JSON.parse(t) as ChunkRecord) : undefined;
  },
  async save(key, record) {
    plans.set(key, structuredClone(record));
  },
  async clear() {},
};
const ai = new MockAiModels();
if (write) {
  ai.world = JSON.parse(files['world/bible.json']).title;
  Object.defineProperty(ai, 'name', { value: 'differita' });
}
const k = await Kernel.boot({ files, store: memoryStore(), ai, chunks });
const cells = spiral((2 * side + 1) ** 2);
const slow: Array<{ at: string; ms: number }> = [];
for (const [cx, cy] of cells) {
  const t = performance.now();
  await k.planAhead(cx, cy);
  slow.push({ at: `${cx},${cy}`, ms: performance.now() - t });
}
let calls = 0;
if (write) for await (const s of householdSteps(k, { gate: undefined as never, log: (x) => console.log(x) }, 40, new Set())) calls++, console.log(s.id), await s.run();

const homes = (k as unknown as { homesOf(ch: unknown, plan: unknown): Array<{ home: number; role?: string; post?: true }> }).homesOf.bind(k);
let all = 0, people = 0, lived = 0, withHomes = 0, families = 0, awaited = 0;
for (const [cx, cy] of [...cells].sort((a, b) => a[1] - b[1] || a[0] - b[0])) {
  const ch = k.chunks.get(`${cx},${cy}`);
  const plan = ch?.plan;
  if (!ch || !plan) continue;
  const list = homes(ch, plan), n = plan.block && !plan.structures?.length ? 0 : list.filter((h) => !h.post).length;
  const here = plan.objects.filter((o) => o.individual);
  const house = new Set(here.map((o) => o.home));
  all += n, people += here.length, families += house.size, awaited += plan.awaits ?? 0;
  if (n) withHomes++;
  if (here.length) lived++;
  if (n || here.length) console.log(`${ch.key} ${plan.layout}${plan.structures?.length ? ` «${plan.structures.map((s) => s.concept).join('», «').slice(0, 60)}»` : ''}: ${n} homes, ${house.size} households (${[...house].join(' ')}), ${here.length} people, waits for ${plan.awaits ?? '-'}: ${here.map((o) => o.individual).join(', ')}`);
}
const near = cells.map(([cx, cy]) => cells.filter(([x, y]) => Math.max(Math.abs(x - cx), Math.abs(y - cy)) <= 3).reduce((n, [x, y]) => n + (k.chunks.get(`${x},${y}`)?.plan?.objects.filter((o) => o.individual).length ?? 0), 0));
slow.sort((a, b) => b.ms - a.ms);
console.log(`${path.basename(dir)}: ${cells.length} places, ${all} homes in ${withHomes}, ${people} people of ${families} households in ${lived}, ${awaited} households awaited, at most ${Math.max(...near)} people in 7 × 7 places; ${calls} calls of the local models; reserve left ${k.reserveOf().length}`);
console.log(`a place: mean ${(slow.reduce((n, s) => n + s.ms, 0) / slow.length).toFixed(0)} ms, the slowest ${slow.slice(0, 4).map((s) => `${s.at} ${s.ms.toFixed(0)}`).join(', ')}`);
if (!dry) {
  k.repo.commit('T819', 'kernel');
  fs.mkdirSync(path.join(dir, 'maps'), { recursive: true });
  for (const [key, rec] of plans) fs.writeFileSync(fileOf(key), JSON.stringify(rec));
  let changed = 0;
  for (const [p, text] of Object.entries(k.repo.working)) {
    if (!p.startsWith('world/') && p !== 'universe.json') continue;
    if (raw[p] === text) continue;
    fs.mkdirSync(path.dirname(path.join(dir, p)), { recursive: true });
    fs.writeFileSync(path.join(dir, p), text), changed++;
  }
  const git = (...a: string[]) => execFileSync('git', a, { cwd: dir, encoding: 'utf8' });
  git('add', '-A');
  if (git('status', '--porcelain').trim()) git('-c', 'user.name=Kernel', '-c', 'user.email=kernel@rune.local', 'commit', '-qm', 'T819: i luoghi composti col kernel di oggi');
  console.log(`${plans.size} plans and ${changed} files written`);
}
process.exit(0);
