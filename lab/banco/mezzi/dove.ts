// T833: the land vehicles of a copy of a universe, as the kernel parks and drives them. Around a place: where each is, in which model, how much way it leaves on either side; then the wanderer
// gets on each in turn, holds the key of the way it faces for some seconds and the opposite one: how far it goes, how many times it hits something. Nothing is written.
//
//   npx vite-node lab/banco/mezzi/dove.ts -- <universe folder> [--a cx,cy] [--raggio n] [--guida s] [--carta]
import { open } from '../gente-cammina/mondo';
import { crossingOf } from '../../../src/kernel/nature';
import type { Kernel } from '../../../src/kernel/kernel';
import { isRoad, sidewalkOf } from '../../../src/kernel/streets';
import type { TerrainDef } from '../../../src/kernel/types';

const argv = process.argv.slice(2).filter((a) => a !== '--');
const flag = (name: string): string | undefined => {
  const i = argv.indexOf(name);
  return i < 0 ? undefined : argv.splice(i, 2)[1];
};
const map = argv.includes('--carta') && !!argv.splice(argv.indexOf('--carta'), 1);
const R = Number(flag('--raggio') ?? 1), drives = Number(flag('--guida') ?? 0);
const [cx, cy] = (flag('--a') ?? '0,0').split(',').map(Number);
const { k, keep, turn } = await open(argv[0], cx, cy);
const S = k.config.chunkSize;
type Inside = {
  palette: Record<string, TerrainDef>;
  tileAt(x: number, y: number): string | undefined;
  solidTiles: Set<string>;
  solidForms: Map<string, Array<{ id: number }>>;
  vehicleBox(m: unknown): [number, number];
  hullOf(id: number): { length: number; points: Float64Array };
  vehicleSpec(id: number): unknown;
  hullHits(id: number, spec: unknown, at: { x: number; y: number; heading: number }, ignore: ReadonlySet<number>, points: Float64Array): number;
};
const inner = k as unknown as Inside;
const r1 = (n: number) => Math.round(n * 10) / 10;
const walk = sidewalkOf(inner.palette, '');
const code = (x: number, y: number) => inner.tileAt(Math.floor(x), Math.floor(y)) ?? '?';
const what = (x: number, y: number) => ((c) => (inner.palette[c] ? (isRoad(inner.palette[c], c) ? 'strada' : c === walk ? 'marciapiede' : inner.palette[c].name) : '?'))(code(x, y));
/** Whether a wheel passes at a point, as the hull of a vehicle finds it. */
const passes = (x: number, y: number, self: number) => inner.hullHits(self, inner.vehicleSpec(self), { x, y, heading: 0 }, new Set([self]), Float64Array.from([0, 0])) === 0;
for (let y = cy - R; y <= cy + R; y++) for (let x = cx - R; x <= cx + R; x++) await k.planAhead(x, y);
for (let i = 0; i < 240; i++) k.tick(1 / 60), keep(), i % 10 || (await turn());
const rides = k.ecs.query('vehicle', 'pos').filter((id) => k.modules.get(k.ecs.get(id, 'module')?.id)?.manifest.vehicle?.medium === 'land');
await Promise.all(rides.map((id) => ((f) => k.forms.wait(f.model, f.seed, f.tint))(k.ecs.get(id, 'form'))));
for (let i = 0; i < 10; i++) k.tick(1 / 60), keep();
console.log(`${rides.length} mezzi di terra attorno a ${cx},${cy}`);
const press = (kk: Kernel, key: 'up' | 'down' | 'left' | 'right', s: number): number => {
  const id = kk.atHelm();
  let way = 0;
  kk.input.setHeld(key, true);
  for (let i = 0; i < s * 60; i++) {
    const p = id === undefined ? undefined : { ...kk.ecs.get(id, 'pos') };
    kk.tick(1 / 60);
    keep();
    if (p && id !== undefined) way += Math.hypot(kk.ecs.get(id, 'pos').x - p.x, kk.ecs.get(id, 'pos').y - p.y);
  }
  kk.input.setHeld(key, false);
  return way;
};
for (const id of rides) {
  if (!k.ecs.alive.has(id)) continue;
  const p = k.ecs.get(id, 'pos'), v = k.ecs.get(id, 'vehicle'), m = k.modules.get(k.ecs.get(id, 'module')?.id)!.manifest;
  const [across, along] = inner.vehicleBox(m), hull = inner.hullOf(id);
  const side = (s: number) => {
    let least = 9;
    for (let w = -along / 2 - 0.5; w <= along / 2 + 0.5; w += 0.5) {
      let far = 0;
      for (; far < 9; far += 0.25) {
        const u = s * (across / 2 + far + 0.1);
        if (!passes(p.x + Math.cos(v.heading) * u + Math.sin(v.heading) * w, p.y - Math.sin(v.heading) * u + Math.cos(v.heading) * w, id)) break;
      }
      least = Math.min(least, far);
    }
    return least;
  };
  let line = `${m.name} [${m.vehicle?.kind}] ${k.ecs.get(id, 'form').model} ${across}×${along}, scafo lungo ${r1(hull.length)}, a ${r1(p.x)},${r1(p.y)} (${Math.floor(p.x / S)},${Math.floor(p.y / S)}) verso ${Math.round((v.heading * 180) / Math.PI)}°, su «${what(p.x, p.y)}», passaggio ${r1(side(-1))} | ${r1(side(1))}`;
  if (drives) {
    const h = v.heading, at = { x: p.x, y: p.y };
    const c = k.carpet()!;
    // Beside it, where a body stands.
    let near: [number, number] | undefined;
    for (let d = 0.6; d < 3 && !near; d += 0.3) for (let a = 0; a < 16 && !near; a++) if (k.free(p.x + Math.cos((a * Math.PI) / 8) * d, p.y + Math.sin((a * Math.PI) / 8) * d, 0.35)) near = [p.x + Math.cos((a * Math.PI) / 8) * d, p.y + Math.sin((a * Math.PI) / 8) * d];
    if (near) {
      Object.assign(k.wandererPos(), { x: 0, y: 0 });
      delete k.wandererPos().z;
      Object.assign(c, { ox: near[0], oy: near[1] });
      k.tick(1 / 60);
      const got = k.boardDeck(id);
      if (!got) line += `; NON CI SI SALE (${k.canBoard(id)})`;
      else {
        let bumps = 0;
        const off = k.bus.on('vehicle:bumped', () => bumps++);
        const key = Math.abs(Math.sin(h)) > 0.7 ? (Math.sin(h) > 0 ? 'right' : 'left') : Math.cos(h) > 0 ? 'down' : 'up';
        const back = { right: 'left', left: 'right', down: 'up', up: 'down' } as const;
        const go = press(k, key, drives), there = { ...k.ecs.get(id, 'pos') };
        const come = press(k, back[key], drives), then = { ...k.ecs.get(id, 'pos') };
        const q = k.ecs.get(id, 'vehicle');
        line += `; «${key}» ${r1(go)} caselle (${r1(there.x - at.x)},${r1(there.y - at.y)}), «${back[key]}» ${r1(come)} (${r1(then.x - there.x)},${r1(then.y - there.y)}), verso ${Math.round((q.heading * 180) / Math.PI)}°, urti detti ${bumps}`;
        if (typeof off === 'function') off();
        k.leaveDeck(id);
        k.tick(1 / 60);
      }
    } else line += '; nessun posto accanto';
  }
  console.log(line);
}
if (map) {
  // The tens of the columns over it, the rows beside it.
  console.log('      ' + Array.from({ length: (2 * R + 1) * S }, (_, i) => ((x) => (x % 10 === 0 ? String(Math.abs(x / 10) % 10) : ' '))((cx - R) * S + i)).join(''));
  for (let y = (cy - R) * S; y < (cy + R + 1) * S; y++) {
    let row = '';
    for (let x = (cx - R) * S; x < (cx + R + 1) * S; x++) {
      const c = code(x, y), t = inner.palette[c], key = `${x},${y}`;
      const mine = (inner.solidForms.get(key) ?? []).some((s) => k.ecs.has(s.id, 'vehicle') && ((q, h) => {
        const pts = inner.hullOf(s.id).points, yaw = h as number;
        for (let i = 0; i < pts.length; i += 2) if (Math.floor(q.x + pts[i] * Math.cos(yaw) + pts[i + 1] * Math.sin(yaw)) === x && Math.floor(q.y - pts[i] * Math.sin(yaw) + pts[i + 1] * Math.cos(yaw)) === y) return true;
        return false;
      })(k.ecs.get(s.id, 'pos'), k.ecs.get(s.id, 'vehicle').heading));
      const solid = inner.solidTiles.has(key) || (inner.solidForms.get(key) ?? []).some((s) => !k.ecs.has(s.id, 'vehicle'));
      row += mine ? '@' : solid ? '#' : t && isRoad(t, c) ? '=' : c === walk ? '-' : t && crossingOf(t) === 'walk' ? '.' : '~';
    }
    console.log(String(y).padStart(5) + ' ' + row);
  }
}
process.exit(0);
