// T733 (ADR-0403, C11 of the chain of docs/design/catena-delle-scale.md §§ 7, 8.2): the nets on the land already seen, measured on a
// universe of the disk that has kinds of net and places planned before them (a copy prepared by lab/banco/terra-vista/prepara.mjs).
// It is opened as the browser takes it (its tracked files, `prepareUniverse`, its maps in a memory store) and **never written**: the
// land is surveyed, the ladder decides the works sites of every seen place, their stages go on a day at a time, and what must not change
// is compared before and after: no lot, no structure, no level off the strips, no tile the survey found held.
//
//   npx vite-node lab/scripts/reti-terra-vista.ts -- universes/<nome> [--json <file>] [--carta <cx,cy>]
import { execFileSync } from 'node:child_process';
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { bundledFiles } from '../../src/kernel/bundle';
import { prepareUniverse } from '../../src/kernel/universes';
import { Kernel, type Chunk } from '../../src/kernel/kernel';
import { memoryStore } from '../../src/kernel/repo';
import { MemoryChunks } from '../../src/kernel/chunks';
import { MockAiModels } from '../../src/kernel/ai/mock';
import { LEVEL } from '../../src/kernel/relief';
import { STEP } from '../../src/kernel/network';
import { NO_SITE, SITE_DONE, readLand, readPlanWorks, sideRoom } from '../../src/kernel/netsite';

const args = process.argv.slice(2).filter((a) => a !== '--');
const dir = args.find((a) => !a.startsWith('--') && args[args.indexOf(a) - 1] !== '--json' && args[args.indexOf(a) - 1] !== '--carta');
if (!dir) {
  console.error('uso: npx vite-node lab/scripts/reti-terra-vista.ts -- universes/<nome> [--json <file>] [--carta <cx,cy>]');
  process.exit(1);
}
const opt = (name: string) => (args.includes(name) ? args[args.indexOf(name) + 1] : undefined);

const tracked = execFileSync('git', ['ls-files', '-z'], { cwd: dir, encoding: 'utf8', maxBuffer: 1e9 }).split('\0').filter(Boolean);
const raw: Record<string, string> = {};
for (const p of tracked) if (!p.startsWith('maps/') && !p.startsWith('.')) raw[p] = readFileSync(path.join(dir, p), 'utf8');
const prepared = prepareUniverse(raw, bundledFiles);
const chunks = new MemoryChunks();
const stored: Array<[number, number]> = [];
for (const f of readdirSync(path.join(dir, 'maps'))) {
  const m = /^(.+)_(-?\d+)_(-?\d+)\.json$/.exec(f);
  if (!m) continue;
  const head = m[1].split('_');
  const key = `${head.slice(0, -2).join('_')}:${head[head.length - 2]}:${head[head.length - 1]}:${m[2]},${m[3]}`;
  const rec = JSON.parse(readFileSync(path.join(dir, 'maps', f), 'utf8'));
  await chunks.save(key, rec.plan ? rec : { plan: rec });
  stored.push([Number(m[2]), Number(m[3])]);
}
const t0 = Date.now();
const k = await Kernel.boot({ files: prepared.files, store: memoryStore(), ai: new MockAiModels(), chunks });
type Inner = { prepareNets(): Promise<void>; advanceWorks(ch: Chunk): boolean };
const inner = k as unknown as Inner;
const S = k.config.chunkSize;
console.log(`universo ${path.basename(dir)}: kernel ${k.config.kernel ?? '?'}, migrazioni ${prepared.applied.join(', ') || 'nessuna'}; ${stored.length} luoghi con un piano; tipi di rete: ${k.netKinds().map((t) => `${t.id} (${t.route})`).join(', ') || 'nessuno'}`);
if (!k.netsWorld()) {
  console.error('questo universo non ha tipi di rete: prima lab/banco/terra-vista/prepara.mjs');
  process.exit(1);
}

// The places of before, laid as they are, and the survey of their land.
stored.sort((a, b) => a[1] - b[1] || a[0] - b[0]);
for (const [cx, cy] of stored) await k.planAhead(cx, cy);
await inner.prepareNets();
const tSurvey = Date.now();
const said = JSON.parse(k.repo.working[Kernel.NETS_FILE]) as { before: string[]; land: Record<string, string> };
const land = new Map(said.before.map((key) => [key, readLand(said.land[key], S)]));
const places = stored.filter(([cx, cy]) => k.chunks.get(`${cx},${cy}`)?.stage === 'planned' && land.get(`${cx},${cy}`));
let freeTiles = 0;
const rooms = [0, 0, 0, 0, 0, 0, 0];
for (const [cx, cy] of places) {
  const free = land.get(`${cx},${cy}`)!;
  for (let i = 0; i < S * S; i++) freeTiles += free[i];
  for (const side of [0, 1, 2, 3] as const) rooms[sideRoom(free, S, side)]++;
}
console.log(`rilievo: ${said.before.length} luoghi di prima, ${places.length} posati qui; suolo libero ${((100 * freeTiles) / (places.length * S * S)).toFixed(0)} %; lati per stanza libera 0…6: ${rooms.join(' · ')} (${(tSurvey - t0) / 1000} s con l'apertura)`);

/** What must never change of a place: its lots, the tiles the survey found held, its levels there, where its structures stand. */
const built = (cx: number, cy: number): string => {
  const ch = k.chunks.get(`${cx},${cy}`) as Chunk;
  const free = land.get(`${cx},${cy}`)!;
  const held: string[] = [], levels: number[] = [];
  for (let i = 0; i < S * S; i++) {
    if (free[i]) continue;
    held.push(ch.tiles[i]);
    levels.push(Math.round(k.groundAt(cx * S + (i % S) + 0.5, cy * S + Math.floor(i / S) + 0.5) / LEVEL));
  }
  const structures = k.ecs.query('structure', 'pos', 'chunk').filter((id) => k.ecs.get(id, 'chunk').key === ch.key).map((id) => `${k.ecs.get(id, 'origin')?.key}@${k.ecs.get(id, 'pos').x},${k.ecs.get(id, 'pos').y}`).sort();
  return JSON.stringify([ch.lots.map((l) => [l.x0, l.y0, l.x1, l.y1]), held.join(''), levels, structures]);
};
const before = new Map(places.map(([cx, cy]) => [`${cx},${cy}`, { built: built(cx, cy), tiles: (k.chunks.get(`${cx},${cy}`) as Chunk).tiles, reach: Uint8Array.from((k.chunks.get(`${cx},${cy}`) as Chunk).network?.reach ?? []), structures: k.ecs.query('structure', 'chunk').filter((id) => k.ecs.get(id, 'chunk').key === `${cx},${cy}`).length }]));

// The ladder: the works sites of every seen place.
let began = 0;
for (const [cx, cy] of places) began += await k.decideWorks(cx, cy);
const tDecide = Date.now();
const sites = k.netSites();
const revised = places.filter(([cx, cy]) => (k.chunks.get(`${cx},${cy}`) as Chunk).plan?.works);
const byNet = new Map<string, number>();
for (const s of sites) byNet.set(s.net, (byNet.get(s.net) ?? 0) + 1);
console.log(`scala: ${began} cantieri (${[...byNet].map(([n, c]) => `${n} ${c}`).join(', ') || '—'}), di cui ${sites.filter((s) => s.narrowed).length} con la sezione stretta e ${sites.filter((s) => s.detour).length} per un giro; ${revised.length} luoghi rivisti su ${places.length} (${(tDecide - tSurvey) / 1000} s)`);

// The stages, a day of the world each.
const advance = (): number => {
  let n = 0;
  for (const ch of k.chunks.values()) if (ch.stage === 'planned' && ch.plan?.works && inner.advanceWorks(ch)) n++;
  return n;
};
const day = k.daySeconds();
const problems: string[] = [];
const stageNames = ['transenne', 'fondo', 'sede', 'finito'];
for (let n = 0; n < 4; n++) {
  if (n) k.time += day;
  const moved = advance();
  let fences = 0, changed = 0, parted = 0;
  for (const [cx, cy] of places) {
    const key = `${cx},${cy}`;
    const ch = k.chunks.get(key) as Chunk;
    const was = before.get(key)!;
    if (built(cx, cy) !== was.built) problems.push(`${key} ${stageNames[n]}: il costruito è cambiato`);
    for (let i = 0; i < S * S; i++) {
      if (ch.site?.fence[i]) fences++;
      if (ch.tiles[i] !== was.tiles[i]) {
        changed++;
        if (!(ch.site && ch.site.stage[i] !== NO_SITE && land.get(key)![i] === 1)) problems.push(`${key} ${stageNames[n]}: casella ${i} cambiata fuori dal cantiere`);
      }
      if (was.reach[i] && !ch.site?.fence[i] && !ch.network?.reach[i]) parted++;
    }
  }
  if (parted) problems.push(`${stageNames[n]}: ${parted} caselle staccate dalla rete dei loro luoghi`);
  console.log(`  ${stageNames[n]}: ${moved} luoghi avanzano, ${fences} transenne, ${changed} caselle cambiate`);
}

// What the streets are, done.
let street = 0, seams = 0, steps = 0, spots = 0;
for (const [cx, cy] of revised) {
  const ch = k.chunks.get(`${cx},${cy}`) as Chunk;
  const works = readPlanWorks(ch.plan!.works)!;
  if (works.parts.some((p) => p.stage < SITE_DONE)) problems.push(`${cx},${cy}: un cantiere non è finito`);
  spots += ch.plan?.spots?.length ?? 0;
  for (let i = 0; i < S * S; i++) if (ch.site?.stage[i] === SITE_DONE) street++;
  for (const [dx, dy] of [[1, 0], [0, 1]] as const) {
    const o = k.chunks.get(`${cx + dx},${cy + dy}`) as Chunk | undefined;
    if (!o?.site || !ch.site) continue;
    for (let t = 0; t < S; t++) {
      const i = dx ? t * S + S - 1 : (S - 1) * S + t, j = dx ? t * S : t;
      if (ch.site.stage[i] !== SITE_DONE || o.site.stage[j] !== SITE_DONE) continue;
      seams++;
      const la = k.groundAt(cx * S + (i % S) + 0.5, cy * S + Math.floor(i / S) + 0.5), lb = k.groundAt((cx + dx) * S + (j % S) + 0.5, (cy + dy) * S + Math.floor(j / S) + 0.5);
      if (Math.abs(la - lb) / LEVEL > STEP) steps++;
    }
  }
}
if (steps) problems.push(`${steps} caselle di via oltre un gradino dall'altra metà oltre il bordo`);
const structures = places.reduce((n, [cx, cy]) => n + before.get(`${cx},${cy}`)!.structures, 0);
console.log(`vie posate: ${street} caselle in ${revised.length} luoghi, ${seams} caselle di bordo fra due luoghi di prima che continuano, ${spots} posti arredati; strutture dei luoghi: ${structures}, toccate: ${problems.filter((p) => p.includes('costruito')).length}`);
console.log(problems.length ? `PROBLEMI (${problems.length}):\n  ${problems.slice(0, 20).join('\n  ')}` : 'niente di costruito è cambiato, nessun luogo è stato staccato, ogni casella cambiata è di un cantiere');
console.log(`guasti: ${k.faults.list().map((f) => f.key).join(', ') || 'nessuno'}; ${(Date.now() - t0) / 1000} s in tutto`);

// The map of a place and of the eight around it, done: the tiles of the works `#`, the lots `L`, the rest its code.
const carta = opt('--carta');
if (carta) {
  const [mx, my] = carta.split(',').map(Number);
  const rows: string[] = [];
  for (let y = (my - 1) * S; y < (my + 2) * S; y++) {
    let r = '';
    for (let x = (mx - 1) * S; x < (mx + 2) * S; x++) {
      const cx = Math.floor(x / S), cy = Math.floor(y / S);
      const ch = k.chunks.get(`${cx},${cy}`) as Chunk | undefined;
      const i = (y - cy * S) * S + (x - cx * S);
      const c = x - cx * S, rr = y - cy * S;
      r += !ch?.tiles ? '?' : ch.site?.stage[i] === SITE_DONE ? '#' : ch.lots.some((l) => c >= l.x0 && c <= l.x1 && rr >= l.y0 && rr <= l.y1) ? 'L' : ch.tiles[i];
      if (x % S === S - 1) r += ' ';
    }
    rows.push(r);
    if (y % S === S - 1) rows.push('');
  }
  console.log(rows.join('\n'));
}
const json = opt('--json');
if (json) writeFileSync(json, JSON.stringify({ universe: path.basename(dir), places: places.length, sites, revised: revised.map(([cx, cy]) => `${cx},${cy}`), street, seams, spots, problems }, null, 2) + '\n');
process.exit(problems.length ? 1 : 0);
