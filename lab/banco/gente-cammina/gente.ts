// T807: ten minutes of the people of a copy, as the kernel moves them: who goes where their day says, who stays stuck, who stands in a wall or in the water,
// who heaps up at a door, and what a tick costs. Offline, the copy only read (its places from `maps/`, never written).
//   npx vite-node lab/banco/gente-cammina/gente.ts -- <universe folder> [--a cx,cy] [--minuti 10] [--uscita file.json] [--chi "nome"]
// `--chi`: the walk of one of them, second by second. The comparison with before T807: the same bench in a tree of the base commit (README.md).
import fs from 'node:fs';
import { open } from './mondo';

const argv = process.argv.slice(2).filter((a) => a !== '--');
const flag = (name: string): string | undefined => {
  const i = argv.indexOf(name);
  return i < 0 ? undefined : argv.splice(i, 2)[1];
};
const [cx, cy] = (flag('--a') ?? '0,0').split(',').map(Number);
const minutes = Number(flag('--minuti') ?? 10);
const out = flag('--uscita');
const who = flag('--chi');
const dir = argv[0];
const HZ = 60;

const { k, keep, turn } = await open(dir, cx, cy, HZ);
const people = () => k.ecs.query('mind', 'pos');
for (const id of people()) await k.ensureIdentity(id);

interface Row { id: number; name: string; job: string; kind: string; programmed: boolean; path: number; arrivals: number; far: number; stuck: Array<{ t: number; at: string; goal: string; d: number; act: string; task: string }>; stuckS: number; inWall: number; inWater: number; reasons: Record<string, number>; done: number; phases: Record<string, string>; r: number; lostS: number; lost: Set<string> }
const rows = new Map<number, Row & { last?: { x: number; y: number }; mark?: { x: number; y: number; t: number; goal: string }; step?: string; arrived?: string }>();
const heap: Record<string, number> = {};
const r2 = (n: number) => Math.round(n * 100) / 100;
const costs: number[] = [];
const steps = Math.round(minutes * 60 * HZ);
let slow = 0;
const slowAt: number[] = [];
for (let n = 0; n < steps; n++) {
  const a = performance.now();
  k.tick(1 / HZ);
  const ms = performance.now() - a;
  costs.push(ms);
  if (ms > 50) slow++, slowAt.push(Math.floor(n / HZ));
  if (n % 6 === 0) await turn();
  if (n % HZ) continue;
  keep();
  if (k.dead) throw new Error(`the wanderer died at ${n / HZ} s: the world stands still`);
  const t = Math.round(n / HZ);
  const near = new Map<string, number>();
  for (const id of people()) {
    if (k.ecs.has(id, 'player')) continue;
    const p = k.ecs.get(id, 'pos'), who1 = k.ecs.get(id, 'identity');
    if (!who1) {
      void k.ensureIdentity(id);
      continue;
    }
    const goal = k.ecs.get(id, 'goal'), act = k.ecs.get(id, 'activity'), job = k.ecs.get(id, 'job'), work = k.ecs.get(id, 'work'), b = k.ecs.get(id, 'body');
    let row = rows.get(id);
    if (!row) rows.set(id, (row = { id, name: who1.name, job: who1.job ?? '', kind: k.ecs.get(id, 'module')?.id, programmed: false, path: 0, arrivals: 0, far: 0, stuck: [], stuckS: 0, inWall: 0, inWater: 0, reasons: {}, done: 0, phases: {}, r: b?.r, lostS: 0, lost: new Set() }));
    row.programmed ||= !!job;
    if (row.last) row.path += Math.hypot(p.x - row.last.x, p.y - row.last.y);
    row.last = { x: p.x, y: p.y };
    if (!k.free(p.x, p.y, 0.12, p.z)) row.inWall++;
    const def = k.palette[k.tileAt(Math.floor(p.x), Math.floor(p.y)) ?? ''];
    if (def?.layer === 'liquid' && def.solid) row.inWater++;
    // The end of the walk: the task's place, or the goal of the routine.
    const phase = (k.npc as unknown as { people: { routineNow(i: unknown): { when: string } | undefined } }).people.routineNow(who1)?.when ?? '';
    const doing = job ? `${job.phase}#${work?.step}:${job.tasks?.[work?.step - 1]?.does ?? '-'}` : `${phase}:${act?.kind}`;
    const goalKey = goal && Number.isFinite(goal.x) ? `${r2(goal.x)},${r2(goal.y)}` : '-';
    const d = goal && Number.isFinite(goal.x) ? Math.hypot(goal.x - p.x, goal.y - p.y) : 0;
    if (work?.reason && row.step !== `${job?.phase}${work.step}`) {
      row.reasons[work.reason] = (row.reasons[work.reason] ?? 0) + 1;
    }
    row.step = `${job?.phase}${work?.step}`;
    if (act?.still && row.arrived !== doing) {
      row.arrived = doing;
      row.arrivals++;
    }
    row.phases[phase] = `${doing} at ${r2(p.x)},${r2(p.y)} goal ${goalKey}${act?.still ? ' still' : ''}`;
    // No way to their place (the walks of T807, inside the facade).
    const walk = (k.npc as unknown as { walks?: { walks: Map<number, { x: number; y: number; state: string }> } }).walks?.walks.get(id);
    if (walk?.state === 'lost') row.lostS++, row.lost.add(`${phase}:${act?.kind} ${r2(p.x)},${r2(p.y)} → ${r2(walk.x)},${r2(walk.y)} (${r2(Math.hypot(walk.x - p.x, walk.y - p.y))})`.replace(/ .* → /, ' → '));
    // Stuck: a goal farther than a tile and a half, not still, less than a third of a tile in ten seconds.
    if (d > 1.5 && !act?.still) {
      if (!row.mark || Math.hypot(p.x - row.mark.x, p.y - row.mark.y) > 0.35) row.mark = { x: p.x, y: p.y, t, goal: goalKey };
      else if (t - row.mark.t >= 10) {
        row.stuckS++;
        if (t - row.mark.t === 10) row.stuck.push({ t, at: `${r2(p.x)},${r2(p.y)}`, goal: goalKey, d: r2(d), act: act?.kind, task: doing });
      }
    } else row.mark = undefined;
    const cell = `${Math.round(p.x)},${Math.round(p.y)}`;
    near.set(cell, (near.get(cell) ?? 0) + 1);
    if (who && who1.name.includes(who)) console.log(t, phase, doing, `(${r2(p.x)},${r2(p.y)}${p.z !== undefined ? `,${r2(p.z)}` : ''}) → ${goalKey}`, act?.still ? 'still' : '', work?.reason ?? '', JSON.stringify(k.ecs.get(id, 'load') ?? {}));
  }
  for (const [cell, m] of near) if (m >= 3) heap[cell] = (heap[cell] ?? 0) + 1;
}
costs.sort((a, b) => a - b);
const mean = costs.reduce((a, b) => a + b, 0) / costs.length;
const rs = (k.npc as unknown as { routeStats?: () => Record<string, number> }).routeStats?.();
console.log(`tick: mean ${mean.toFixed(3)} ms, median ${costs[costs.length >> 1].toFixed(3)}, p95 ${costs[Math.floor(costs.length * 0.95)].toFixed(3)}, p99 ${costs[Math.floor(costs.length * 0.99)].toFixed(3)}, max ${costs.at(-1)!.toFixed(1)}, over 50 ms ${slow}${slow ? ` (at the seconds ${[...new Set(slowAt)].slice(0, 30).join(' ')})` : ''}`);
if (rs) console.log(`routes: searches ${rs.searches}, nodes ${rs.nodes}, hits ${rs.hits}, negHits ${rs.negHits}, crossingTries ${rs.crossingTries}, crossingWins ${rs.crossingWins}`);
for (const r of [...rows.values()].sort((a, b) => b.stuckS - a.stuckS)) {
  console.log(`${r.name} (${r.job.slice(0, 40)}; ${r.kind}; r ${r.r}${r.programmed ? '; con programma' : ''}): path ${r.path.toFixed(0)}, still ${r.arrivals} times, stuck ${r.stuckS} s in ${r.stuck.length} spots, no way for ${r.lostS} s, in a wall ${r.inWall} s, in the water ${r.inWater} s, ${JSON.stringify(r.reasons)}`);
  for (const l of [...r.lost].slice(0, 6)) console.log(`    no way: ${l}`);
  for (const s of r.stuck.slice(0, 6)) console.log(`    t ${s.t} ${s.task} at ${s.at} → ${s.goal} (${s.d})`);
}
console.log('three or more on a tile (seconds):', JSON.stringify(Object.entries(heap).sort((a, b) => b[1] - a[1]).slice(0, 8)));
console.log('faults:', JSON.stringify(k.faults.list().map((f) => `${f.key}: ${f.message}`).slice(0, 12)));
if (out) fs.writeFileSync(out, JSON.stringify([...rows.values()].map((r) => ({ ...r, lost: [...r.lost] })), null, 1));
process.exit(0);
