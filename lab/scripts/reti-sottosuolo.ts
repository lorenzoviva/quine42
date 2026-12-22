// T735 (ADR-0404): the nets under the ground in the places of a universe on the disk, without opening it in a browser and without
// writing anything in it. Its tracked files as the browser takes them (`prepareUniverse`), a kernel on the local models with its plans
// kept in memory, a square of places around a point planned as the deferred generation plans them (`planAhead`): the map of what each
// place has under it, the share of the places a line crosses where it is dug (the number of the study: 3-8 % before), its manholes, the
// mouths of its stations, the complexes with a seam beside a gallery. With `--via`, the complexes are woven one by one until one has
// its spur and a way under the ground to a platform three places away: the points of the walk, for who proves it in a browser.
//   npx vite-node lab/scripts/reti-sottosuolo.ts -- universes/<nome> [--centro cx,cy] [--raggio 3] [--via] [--tessuti 8]
import { promises as fs } from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { bundledFiles } from '../../src/kernel/bundle';
import { prepareUniverse } from '../../src/kernel/universes';
import { readConfig } from '../../src/kernel/universe';
import { Kernel } from '../../src/kernel/kernel';
import { memoryStore } from '../../src/kernel/repo';
import { MemoryChunks } from '../../src/kernel/chunks';
import { MockAiModels } from '../../src/kernel/ai/mock';
import { LEVEL } from '../../src/kernel/relief';
import { readBlockMark } from '../../src/kernel/block';
import { placeSeat } from '../../src/kernel/netseat';
import { SignedNets, UNDER_MARK, readPlanNets } from '../../src/kernel/netsign';
import { NO_WORK } from '../../src/kernel/seatworks';
import { UNDER_KINDS } from '../../src/kernel/netunder';
import { STRIPS, STRIP_TRAITS, workGallery } from '../../src/kernel/worldnet';
import { OnDemand, chunkOf, kindAt, walkWay, wayUnder } from '../../tests/reti-sottosuolo-criteri';

const args = process.argv.slice(2).filter((a) => a !== '--');
const opt = (name: string) => (args.includes(name) ? args[args.indexOf(name) + 1] : undefined);
const dir = path.resolve(args.find((a, k) => !a.startsWith('--') && !args[k - 1]?.startsWith('--')) ?? 'universe');
const [mx, my] = (opt('--centro') ?? '0,0').split(',').map(Number);
const R = Number(opt('--raggio') ?? 3);

const tracked = execFileSync('git', ['ls-files', '-z'], { cwd: dir, encoding: 'utf8', maxBuffer: 1e9 }).split('\0').filter(Boolean);
const files: Record<string, string> = {};
for (const p of tracked) if (!p.startsWith('maps/') && !p.startsWith('.')) files[p] = await fs.readFile(path.join(dir, p), 'utf8');
const up = prepareUniverse(files, bundledFiles);
const cfg = readConfig(up.files).config;
const runner = new OnDemand();
const k = await Kernel.boot({ files: up.files, store: memoryStore(), ai: new MockAiModels(), chunks: new MemoryChunks(), forms: runner });
const S = k.config.chunkSize;
console.log(`${cfg.name}, seme ${cfg.seed}: tipi di rete ${k.netKinds().map((t) => `${t.id} (${t.level}, ${t.route})`).join(', ') || 'nessuno'}; migrazioni ${up.applied.map((a) => a.split(':')[0]).join(', ') || 'nessuna'}`);
const places: Array<[number, number]> = [];
for (let y = my - R; y <= my + R; y++) for (let x = mx - R; x <= mx + R; x++) places.push([x, y]);
places.sort((a, b) => Math.max(Math.abs(a[0] - mx), Math.abs(a[1] - my)) - Math.max(Math.abs(b[0] - mx), Math.abs(b[1] - my)) || a[1] - b[1] || a[0] - b[0]);
const t0 = performance.now();
for (const [cx, cy] of places) await k.planAhead(cx, cy);
console.log(`${places.length} luoghi attorno a ${mx},${my} in ${Math.round(performance.now() - t0)} ms; guasti ${k.faults.list().length}`);
k.carpet()!.active = false;

// What each place has under it, against what the mark of its plan asks.
const count = { marked: 0, crossed: { upper: 0, lower: 0 }, dug: { upper: 0, lower: 0 }, tiles: { upper: 0, lower: 0 }, manholes: 0, mouths: 0, complexes: 0, seams: 0 };
const rows: string[] = [];
const lots: Array<{ id: number; cx: number; cy: number; under: number; model: string }> = [];
for (let y = my - R; y <= my + R; y++) {
  let row = `${String(y).padStart(4)}  `;
  for (let x = mx - R; x <= mx + R; x++) {
    const ch = chunkOf(k, x, y);
    const nets = readPlanNets(ch?.plan?.nets);
    if (!ch?.plan) {
      row += '?? ';
      continue;
    }
    const mark = readBlockMark(ch.plan.block);
    if (mark && (mark.side ?? 2) === 1) count.complexes++;
    if (mark?.under) count.seams++;
    let asks = { upper: 0, lower: 0 };
    if (nets && nets.v >= UNDER_MARK) {
      count.marked++;
      const seat = placeSeat(new SignedNets(S, x, y, nets), x, y);
      for (const [slot, layer] of [['upper', seat.layers.under], ['lower', seat.layers.deep]] as const) {
        if (!layer) continue;
        for (let i = 0; i < S * S; i++) if (layer.net[i] && workGallery(layer.work[i]) && STRIP_TRAITS[STRIPS[layer.strip[i] - 1]]?.walk) asks[slot]++;
      }
    }
    const u = ch.under;
    const has = { upper: 0, lower: 0 };
    if (u) for (let i = 0; i < S * S; i++) (u.upper[i] !== NO_WORK && has.upper++, u.lower[i] !== NO_WORK && has.lower++);
    for (const slot of ['upper', 'lower'] as const) {
      if (asks[slot]) count.crossed[slot]++;
      if (asks[slot] && has[slot]) count.dug[slot]++;
      count.tiles[slot] += has[slot];
    }
    count.manholes += u?.manholes.length ?? 0;
    count.mouths += u?.mouths.length ?? 0;
    // F a sewer, M the railway under it too, m the railway alone; S a station's mouth; C a complex, c one with a seam; the digit: its manholes.
    const what = u?.mouths.length ? 'S' : has.upper && has.lower ? 'M' : has.lower ? 'm' : has.upper ? 'F' : '.';
    row += what + (mark ? (mark.under ? 'c' : 'C') : String(Math.min(9, u?.manholes.length ?? 0))) + ' ';
  }
  rows.push(row);
}
for (const id of k.ecs.query('structure', 'form')) {
  const fc = k.ecs.get(id, 'form');
  const ch = k.chunks.get(k.ecs.get(id, 'chunk').key);
  const model = String(fc.wanted ?? fc.model);
  if (!ch || !model.startsWith('complex-')) continue;
  lots.push({ id, cx: ch.cx, cy: ch.cy, under: readBlockMark(ch.plan?.block)?.under ?? 0, model });
}
console.log(`      ${Array.from({ length: 2 * R + 1 }, (_, i) => String(mx - R + i).padStart(2)).join(' ')}`);
console.log(rows.join('\n'));
console.log('F fogna · M fogna e metropolitana · m metropolitana sola · S bocca di una stazione · . niente; poi i tombini del luogo, o C un complesso, c un complesso con la cucitura accanto a una galleria');
const pct = (a: number, b: number) => (b ? `${((100 * a) / b).toFixed(0)} %` : 'n.d.');
console.log(`piani che scavano ${count.marked} su ${places.length}; strato di sopra: scavato in ${count.dug.upper} luoghi su ${count.crossed.upper} che attraversa (${pct(count.dug.upper, count.crossed.upper)}), ${count.tiles.upper} caselle; strato di sotto: ${count.dug.lower} su ${count.crossed.lower} (${pct(count.dug.lower, count.crossed.lower)}), ${count.tiles.lower} caselle`);
console.log(`tombini ${count.manholes}, bocche di stazione ${count.mouths}; complessi ${count.complexes}, con una cucitura accanto a una galleria ${count.seams}`);

if (args.includes('--via')) {
  const self = k as unknown as { rebuildSolids(): void; laySpurs(): void };
  const limit = Number(opt('--tessuti') ?? 8);
  const near = (l: { cx: number; cy: number }) => Math.max(Math.abs(l.cx - mx), Math.abs(l.cy - my));
  let woven = 0, found = false;
  for (const l of lots.filter((x) => x.under).sort((a, b) => near(a) - near(b))) {
    if (found || woven >= limit) break;
    const fc = k.ecs.get(l.id, 'form');
    const model = String(fc.wanted ?? fc.model);
    const t = performance.now();
    k.forms.get(model, fc.seed);
    runner.release(model, k.forms.request(model, fc.seed)?.seed);
    const f = await k.forms.settled(model, fc.seed);
    woven++;
    const edges = f?.result?.complex?.under?.edges?.length ?? 0;
    console.log(`complesso di ${l.cx},${l.cy} (lati ${l.under}): ${f?.status}, cuciture ${edges}, ${Math.round(performance.now() - t)} ms`);
    if (f?.status !== 'ready' || !edges) continue;
    await new Promise((r) => setTimeout(r, 20));
    self.rebuildSolids();
    self.laySpurs();
    const ch = chunkOf(k, l.cx, l.cy)!;
    const spur: Array<[number, number, number]> = [];
    for (let i = 0; i < S * S; i++) if (ch.under && UNDER_KINDS[ch.under.upperKind[i] - 1] === 'spur') spur.push([l.cx * S + (i % S), l.cy * S + Math.floor(i / S), ch.under.upper[i]]);
    if (!spur.length) {
      console.log('  nessun allaccio');
      continue;
    }
    const far = (x: number, y: number) => Math.max(Math.abs(Math.floor(x / S) - l.cx), Math.abs(Math.floor(y / S) - l.cy)) >= 3;
    const way = wayUnder(k, spur[0], (x, y, f2) => kindAt(k, x, y, f2) === 'platform' && far(x, y), 60000);
    if (!way) {
      console.log(`  allaccio a ${spur[0].join(',')}, ma nessuna via fino a una banchina a tre luoghi`);
      continue;
    }
    found = true;
    const [sx, sy, sf] = way[0];
    const inward = ([[1, 0], [-1, 0], [0, 1], [0, -1]] as const).find(([dx, dy]) => sx + dx >= l.cx * S + 2 && sx + dx <= l.cx * S + 15 && sy + dy >= l.cy * S + 2 && sy + dy <= l.cy * S + 15) ?? [0, 0];
    const inside = { x: sx + 0.5 + inward[0] * 1.2, y: sy + 0.5 + inward[1] * 1.2 };
    const floor = k.floorAt(inside.x, inside.y, sf * LEVEL);
    const walked = walkWay(k, way);
    // The points where the way turns or changes what it is: enough to walk it by hand.
    const turns: string[] = [];
    way.forEach(([x, y, f2], n) => {
      const prev = way[n - 1], next = way[n + 1];
      const kind = kindAt(k, x, y, f2);
      const turn = !prev || !next || next[0] - x !== x - prev[0] || next[1] - y !== y - prev[1] || kindAt(k, prev[0], prev[1], prev[2]) !== kind;
      if (turn) turns.push(`${x},${y} q${f2} ${kind}`);
    });
    const [ex, ey, ef] = way[way.length - 1];
    const end = chunkOf(k, Math.floor(ex / S), Math.floor(ey / S))!;
    const crossed = new Set(way.map(([x, y]) => `${Math.floor(x / S)},${Math.floor(y / S)}`));
    console.log(`  la via: ${way.length} caselle per ${crossed.size} luoghi (${[...crossed].join(' ')}), ${walked.stopped ?? `percorsa intera, i piedi entro ${walked.off.toFixed(2)} livelli dai pavimenti`}`);
    console.log(`  dentro il complesso, alla cucitura: ${inside.x.toFixed(2)},${inside.y.toFixed(2)} piedi a ${floor.toFixed(3)} caselle; allaccio ${sx},${sy} quota ${sf}`);
    console.log(`  la banchina: ${ex},${ey} quota ${ef} nel luogo ${end.cx},${end.cy}; le sue bocche (pozzi): ${Object.entries(end.under?.pits ?? {}).map(([i, lv]) => `${end.cx * S + (Number(i) % S)},${end.cy * S + Math.floor(Number(i) / S)} q${lv}`).join(' ') || 'in un altro luogo attorno al nodo'}`);
    console.log(`  le svolte: ${turns.join(' → ')}`);
  }
  if (!found) console.log(`nessun complesso con l'allaccio e una via fino a una banchina a tre luoghi (${woven} tessuti)`);
}
process.exit(0);
