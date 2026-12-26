// T830: a night of the people of a copy, as the kernel moves them (the copy only read, `../gente-cammina/mondo.ts`): who sleeps, where, how far from the
// nearest door and from the others, whether a wall is beside them; and what the label says of each, in the evening and at night.
//   npx vite-node lab/banco/sonno/notte.ts -- <universe folder> [--a cx,cy] [--minuti 3] [--ore evening,night] [--chi "nome"]
import { open } from '../gente-cammina/mondo';

const argv = process.argv.slice(2).filter((a) => a !== '--');
const flag = (name: string): string | undefined => {
  const i = argv.indexOf(name);
  return i < 0 ? undefined : argv.splice(i, 2)[1];
};
const [cx, cy] = (flag('--a') ?? '0,0').split(',').map(Number);
const minutes = Number(flag('--minuti') ?? 3);
const phases = (flag('--ore') ?? 'night').split(',');
const who = flag('--chi');
const HZ = 60;
const { k, keep, turn } = await open(argv[0], cx, cy, HZ);
const inner = k as unknown as { doorsAround(x: number, y: number, z: number): Array<{ x: number; y: number; half: number }>; phase?: () => string };
const day = k.npc as unknown as { places?: { bedding?: { of(id: number): { x: number; y: number; bed?: number; soft?: boolean } | undefined } }; doing?: (id: number) => { text: string } | undefined; routineNow?: (i: unknown) => { does: string } | undefined };
const people = () => k.ecs.query('mind', 'pos').filter((id) => !k.ecs.has(id, 'player'));
for (const id of people()) await k.ensureIdentity(id);
const r2 = (n: number) => Math.round(n * 100) / 100;
const START: Record<string, number> = { morning: 0, day: 0.12, evening: 0.42, night: 0.58 };
const seconds = k.daySeconds();
const base = Math.ceil(k.time / seconds + 0.12);
// What choosing the places costs: every call of `placeFor`, and the dearest.
const cost = { n: 0, ms: 0, max: 0 };
const places = (k.npc as unknown as { places: { placeFor(...a: unknown[]): unknown } }).places;
const placeFor = places.placeFor.bind(places);
let depth = 0;
places.placeFor = (...a) => {
  const t = performance.now();
  depth++;
  try {
    return placeFor(...a);
  } finally {
    if (!--depth) {
      const ms = performance.now() - t;
      cost.n++, (cost.ms += ms), (cost.max = Math.max(cost.max, ms));
    }
  }
};
for (const phase of phases) {
  k.time = (base + START[phase] - 0.12) * seconds + 1;
  const t0 = performance.now();
  for (let n = 0; n < minutes * 60 * HZ; n++) {
    k.tick(1 / HZ);
    if (n % 6 === 0) await turn();
    if (n % HZ === 0) keep();
    if (who && n % HZ === 0) for (const id of people()) if (k.ecs.get(id, 'identity')?.name.includes(who)) console.log(n / HZ, JSON.stringify([k.ecs.get(id, 'pos'), k.ecs.get(id, 'activity'), k.ecs.get(id, 'goal'), k.ecs.get(id, 'work')?.step]));
  }
  const rows = people().map((id) => {
    const p = k.ecs.get(id, 'pos'), a = k.ecs.get(id, 'activity'), i = k.ecs.get(id, 'identity');
    // The nearest door as the kernel has them, and the walls beside: a body does not stand half a tile on.
    let door = Infinity;
    for (let y = -2; y <= 2; y++) for (let x = -2; x <= 2; x++) for (const d of inner.doorsAround(p.x + x, p.y + y, k.floorAt(p.x, p.y, p.z))) door = Math.min(door, Math.hypot(d.x - p.x, d.y - p.y) - 0); // to the middle of the doorway
    const wall = [[0.8, 0], [-0.8, 0], [0, 0.8], [0, -0.8]].filter(([x, y]) => !k.freeAsWay(p.x + x, p.y + y, 0.1, p.z)).length;
    return { id, name: i?.name ?? '?', x: p.x, y: p.y, kind: a?.kind, still: !!a?.still, door, wall, job: k.ecs.get(id, 'job')?.id, home: k.ecs.get(id, 'origin')?.key, spot: day.places?.bedding?.of(id), label: day.doing ? day.doing(id)?.text : day.routineNow?.(i)?.does };
  });
  const asleep = rows.filter((r) => r.kind === 'sleep' && r.still);
  console.log(`\n${phase}: ${rows.length} people, ${asleep.length} asleep; within a tile of a door ${asleep.filter((r) => r.door < 1).length}; with no wall beside ${asleep.filter((r) => !r.wall).length}; ${((performance.now() - t0) / (minutes * 60 * HZ)).toFixed(2)} ms a tick`);
  const pairs: string[] = [];
  for (let a = 0; a < asleep.length; a++) for (let b = a + 1; b < asleep.length; b++) if (Math.hypot(asleep[a].x - asleep[b].x, asleep[a].y - asleep[b].y) < 0.45) pairs.push(`${asleep[a].name} + ${asleep[b].name}`);
  console.log(`two on one spot: ${pairs.length}${pairs.length ? ` (${pairs.join('; ')})` : ''}`);
  for (const r of rows.sort((a, b) => a.door - b.door)) console.log(`  ${r.name} ${r.home ?? ''}${r.job ? ` [${r.job}]` : ''}: ${r.kind}${r.still ? ' still' : ''} at ${r2(r.x)},${r2(r.y)}, door ${r2(r.door)}, walls ${r.wall}${r.spot ? `, place ${r2(r.spot.x)},${r2(r.spot.y)}${r.spot.bed ? ' (bed)' : ''}${r.spot.soft ? ' (soft)' : ''}` : ''} — «${r.label ?? ''}»`);
}
console.log(`places: ${cost.n} chosen in ${cost.ms.toFixed(1)} ms, the dearest ${cost.max.toFixed(1)} ms`);
console.log('faults:', JSON.stringify(k.faults.list().map((f) => `${f.key}: ${f.message}`).slice(0, 8)));
process.exit(0);
