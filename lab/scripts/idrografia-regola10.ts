// T703 (ADR-0378): the rule 10 with the rivers, measured on new worlds (no call, the local models). Two measures:
//   --cascate: around the high falls of the first sheet of a Far West, the network of every place with and without the falls (what the
//              world gives as reachable and no ramp reaches, the ramps, the enclaves kept, those behind a fall);
//   --traversate: along the longest rivers of a world, the fords and the footbridges the kernel laid, and the places people live in.
// npx vite-node lab/scripts/idrografia-regola10.ts -- --cascate [--semi 1337,7]
// npx vite-node lab/scripts/idrografia-regola10.ts -- --traversate [--mondo colline|vero] [--seme 1337] [--borghi]
import { firstSheet, longRivers, placesOf, wateredWorld } from '../../tests/idrografia-mondo';
import { asVillage, composing } from '../../tests/world';
import { fallsOf, frameOf } from '../../src/kernel/hydro';
import type { Kernel } from '../../src/kernel/kernel';
import type { ChunkPlan } from '../../src/kernel/agents/cartography';
import type { Network } from '../../src/kernel/network';

const args = process.argv.slice(2);
const opt = (name: string, fallback: string): string => {
  const i = args.indexOf(name);
  return i >= 0 && args[i + 1] && !args[i + 1].startsWith('--') ? args[i + 1] : fallback;
};

interface Inside {
  layoutOf(ch: object, plan: ChunkPlan, path: string, quiet: boolean): { result: object };
  networkOf(ch: object, plan: ChunkPlan, result: object, tiles: string, lots: readonly object[]): Network;
  pathCode(): string;
  crossingCodesOf(): { ford: string; footbridge: string } | undefined;
  modules: Map<string, { manifest: { persona?: unknown } }>;
}
const inside = (k: Kernel) => k as unknown as Inside;

async function falls(seed: number): Promise<void> {
  const k = await wateredWorld('true', seed, 'western');
  await k.planAhead(0, 0);
  const sheet = firstSheet(k);
  const f = frameOf(sheet);
  const place = (c: number): [number, number] => [f.px0 + Math.floor((c % f.n) / f.per), f.py0 + Math.floor(Math.floor(c / f.n) / f.per)];
  const near = new Map<string, [number, number]>();
  for (const x of fallsOf(sheet).filter((fl) => fl.high)) for (const p of [place(x.from), place(x.to)]) if (Math.hypot(p[0], p[1]) < 14) near.set(p.join(), p);
  const sum = { places: 0, stranded: [0, 0], ramps: [0, 0], kept: [0, 0], behind: 0 };
  for (const [cx, cy] of near.values()) {
    await k.planAhead(cx, cy);
    const ch = k.chunks.get(`${cx},${cy}`);
    if (!ch?.plan) continue;
    sum.places++;
    const { result } = inside(k).layoutOf(ch, ch.plan, inside(k).pathCode(), true);
    const lots = ch.blockLot ? [ch.blockLot, ...ch.lots] : ch.lots;
    const before = inside(k).networkOf(ch, { ...ch.plan, hydro: false }, result, ch.tiles, lots);
    const now = ch.network!;
    sum.stranded[0] += before.stranded.length;
    sum.stranded[1] += now.stranded.length;
    sum.ramps[0] += before.ramps.length;
    sum.ramps[1] += now.ramps.length;
    sum.kept[0] += before.enclaves.filter((e) => e.kept).length;
    sum.kept[1] += now.enclaves.filter((e) => e.kept).length;
    sum.behind += now.enclaves.filter((e) => e.fall).length;
  }
  console.log(`Far West ${seed}: ${sum.places} luoghi attorno alle cascate alte; isolate ${sum.stranded[0]} → ${sum.stranded[1]}, rampe ${sum.ramps[0]} → ${sum.ramps[1]}, enclavi tenute ${sum.kept[0]} → ${sum.kept[1]} (dietro una cascata ${sum.behind})`);
}

async function crossings(nature: 'hills' | 'true', seed: number, villages: boolean): Promise<void> {
  const k = await wateredWorld(nature, seed, nature === 'true' ? 'western' : undefined);
  if (villages) composing(k, undefined, (p, cx, cy) => (cx === 0 && cy === 0 ? p : asVillage(p)));
  await k.planAhead(0, 0);
  const sheet = firstSheet(k);
  const places = [...new Map(longRivers(sheet).slice(0, 6).flatMap((rv) => placesOf(sheet, rv)).map((p) => [p.join(), p])).values()];
  const codes = inside(k).crossingCodesOf();
  let fords = 0, footbridges = 0, lived = 0, crossed = 0;
  for (const [cx, cy] of places) {
    await k.planAhead(cx, cy);
    const ch = k.chunks.get(`${cx},${cy}`);
    if (!ch?.plan) continue;
    const f = [...ch.tiles].filter((t) => t === codes?.ford).length, b = [...ch.tiles].filter((t) => t === codes?.footbridge).length;
    fords += f;
    footbridges += b;
    const people = ch.lots.length > 0 || ch.plan.objects.some((o) => !!inside(k).modules.get(o.module)?.manifest.persona);
    if (people) lived++;
    if (people && f + b) crossed++;
  }
  console.log(`${nature === 'true' ? 'Far West' : 'colline'} ${seed}${villages ? ' coi borghi' : ''}: ${places.length} luoghi lungo i fiumi, ${fords} caselle di guado, ${footbridges} di passerella; ${lived} abitati, ${crossed} con una traversata`);
}

if (args.includes('--cascate')) for (const seed of opt('--semi', '1337,7').split(',').map(Number)) await falls(seed);
if (args.includes('--traversate')) await crossings(opt('--mondo', 'colline') === 'vero' ? 'true' : 'hills', Number(opt('--seme', '1337')), args.includes('--borghi'));
