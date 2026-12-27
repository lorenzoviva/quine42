// T832: a day of the people of a copy, as the kernel moves them (the copy only read, `../gente-cammina/mondo.ts`): who sleeps on a bed, who on the floor, who eats, reads or
// chats on a seat and who on their feet; how many seats the place has, of which things; what the looks at the seats cost.
//   npx vite-node lab/banco/pose/giornata.ts -- <universe folder> [--a cx,cy] [--minuti 2] [--ore morning,day,evening,night] [--tutti]
import { open } from '../gente-cammina/mondo';

const argv = process.argv.slice(2).filter((a) => a !== '--');
const flag = (name: string): string | undefined => {
  const i = argv.indexOf(name);
  return i < 0 ? undefined : argv.splice(i, 2)[1];
};
const all = argv.includes('--tutti') && !!argv.splice(argv.indexOf('--tutti'), 1);
const [cx, cy] = (flag('--a') ?? '0,0').split(',').map(Number);
const minutes = Number(flag('--minuti') ?? 2);
const phases = (flag('--ore') ?? 'morning,day,evening,night').split(',');
const HZ = 60;
const { k, keep, turn } = await open(argv[0], cx, cy, HZ);
const people = () => k.ecs.query('mind', 'pos').filter((id) => !k.ecs.has(id, 'player'));
for (const id of people()) await k.ensureIdentity(id);
const r2 = (n: number) => Math.round(n * 100) / 100;
const nameOf = (id: number) => k.ecs.get(id, 'fitted')?.name ?? k.ecs.get(id, 'label')?.text ?? k.ecs.get(id, 'module')?.id ?? String(id);
const START: Record<string, number> = { morning: 0, day: 0.12, evening: 0.42, night: 0.58 };
const seconds = k.daySeconds();
const base = Math.ceil(k.time / seconds + 0.12);

// The pieces of the interiors come a moment after the forms: until no more of them do.
for (let had = -1, i = 0; i < 40; i++) {
  for (let n = 0; n < 5 * HZ; n++) {
    k.tick(1 / HZ);
    if (n % 6 === 0) await turn();
  }
  keep();
  const now = k.ecs.query('fitted').length;
  if (now === had && i > 3) break;
  had = now;
}

// What the seats of the place are, and of what.
const kinds = new Map<string, { things: number; sit: number; lie: number }>();
for (const id of k.ecs.query('pos', 'form')) {
  if (k.ecs.has(id, 'vehicle')) continue;
  const seats = k.seatsAt(id);
  if (!seats.length) continue;
  const key = `${k.ecs.get(id, 'fitted')?.model ?? k.ecs.get(id, 'form')?.model}${k.ecs.has(id, 'fitted') ? ' (in a house)' : ''}`;
  const t = kinds.get(key) ?? { things: 0, sit: 0, lie: 0 };
  t.things++;
  for (const s of seats) if (s.posture === 'lie') t.lie++;
    else t.sit++;
  kinds.set(key, t);
}
console.log('\nseats of the place:');
for (const [key, t] of [...kinds].sort((a, b) => b[1].things - a[1].things)) console.log(`  ${key}: ${t.things} things, ${t.sit} to sit, ${t.lie} to lie`);

const inner = k as unknown as { seatsNear(...a: unknown[]): unknown; takeSeat(...a: unknown[]): unknown };
const cost = { near: { n: 0, ms: 0, max: 0 }, take: { n: 0, ms: 0, max: 0, no: new Map<string, number>() } };
const near = inner.seatsNear.bind(k), take = inner.takeSeat.bind(k);
inner.seatsNear = (...a) => {
  const t = performance.now(), r = near(...a), ms = performance.now() - t;
  cost.near.n++, (cost.near.ms += ms), (cost.near.max = Math.max(cost.near.max, ms));
  return r;
};
inner.takeSeat = (...a) => {
  const t = performance.now(), r = take(...a), ms = performance.now() - t;
  cost.take.n++, (cost.take.ms += ms), (cost.take.max = Math.max(cost.take.max, ms));
  if (typeof r === 'string') cost.take.no.set(r, (cost.take.no.get(r) ?? 0) + 1);
  return r;
};

for (const phase of phases) {
  k.time = (base + START[phase] - 0.12) * seconds + 1;
  const t0 = performance.now();
  // Who was at something still, and whether they were ever down for it: a supper is over before the minutes are.
  const ever = new Map<string, { still: number; down: number }>();
  for (let n = 0; n < minutes * 60 * HZ; n++) {
    k.tick(1 / HZ);
    if (n % 6 === 0) await turn();
    if (n % HZ) continue;
    keep();
    for (const id of people()) {
      const a = k.ecs.get(id, 'activity');
      if (!a?.still) continue;
      const e = ever.get(`${a.kind}|${id}`) ?? { still: 0, down: 0 };
      e.still++;
      const p = k.postureOf(id);
      if (p.kind !== 'stand') e.down++;
      ever.set(`${a.kind}|${id}`, e);
    }
  }
  const spent = ((performance.now() - t0) / (minutes * 60 * HZ)).toFixed(2);
  const by = new Map<string, { who: number; seated: number; ground: number; feet: number }>();
  const lines: string[] = [];
  for (const id of people()) {
    const a = k.ecs.get(id, 'activity');
    if (!a?.still) continue;
    const p = k.postureOf(id), c = k.ecs.get(id, 'carrier');
    const t = by.get(a.kind) ?? { who: 0, seated: 0, ground: 0, feet: 0 };
    t.who++;
    if (p.kind === 'stand') t.feet++;
    else if (p.seated) t.seated++;
    else t.ground++;
    by.set(a.kind, t);
    const at = k.ecs.get(id, 'pos');
    lines.push(`    ${k.ecs.get(id, 'identity')?.name ?? nameOf(id)}: ${a.kind}, ${p.kind}${p.seated ? ` on ${nameOf(c.by)}` : ''} at ${r2(at.x)},${r2(at.y)}, up ${r2(p.up)}`);
  }
  console.log(`\n${phase}: ${people().length} people, ${spent} ms a tick`);
  // Of who sleeps, who has a bed that is theirs, and who is on it: the others have none on the floor they walk (their beds are upstairs, or their home has none).
  const beds = (k.npc as unknown as { places: { bedOf(id: number): number | undefined } }).places;
  const asleep = people().filter((id) => k.ecs.get(id, 'activity')?.still && k.ecs.get(id, 'activity').kind === 'sleep');
  const theirs = asleep.filter((id) => beds.bedOf(id) !== undefined), off = theirs.filter((id) => k.ecs.get(id, 'carrier')?.by !== beds.bedOf(id));
  if (asleep.length) console.log(`  asleep: ${asleep.length}, ${theirs.length} have a bed, ${theirs.length - off.length} are on it${off.length ? `; not ${off.map((id) => `${k.ecs.get(id, 'identity')?.name} at ${r2(k.ecs.get(id, 'pos').x)},${r2(k.ecs.get(id, 'pos').y)}`).join(', ')}` : ''}`);
  for (const [kind, t] of by) console.log(`  at the end ${kind}: ${t.who} still, ${t.seated} on a seat or a bed, ${t.ground} on the floor, ${t.feet} on their feet`);
  const whole = new Map<string, { who: number; ever: number; share: number }>();
  for (const [key, e] of ever) {
    const kind = key.split('|')[0], t = whole.get(kind) ?? { who: 0, ever: 0, share: 0 };
    t.who++;
    if (e.down) t.ever++;
    t.share += e.down / e.still;
    whole.set(kind, t);
  }
  for (const [kind, t] of whole) console.log(`  in the ${minutes} minutes ${kind}: ${t.who} still at some moment, ${t.ever} of them down at some moment, ${Math.round((100 * t.share) / t.who)} % of the time`);
  if (all) for (const l of lines) console.log(l);
}
console.log(`\nseatsNear: ${cost.near.n} times, ${cost.near.ms.toFixed(1)} ms, the dearest ${cost.near.max.toFixed(2)}; takeSeat: ${cost.take.n} times, ${cost.take.ms.toFixed(1)} ms, the dearest ${cost.take.max.toFixed(2)}, refused ${JSON.stringify([...cost.take.no])}`);
console.log('faults:', JSON.stringify(k.faults.list().map((f) => `${f.key}: ${f.message}`).slice(0, 8)));
process.exit(0);
