// T835: helpers for the check in the browser. Bundled (the CSP of the page takes files of its own origin, not eval):
//   npx esbuild lab/banco/strada/browser.ts --bundle --format=iife --target=es2022 --outfile=dist/t835.js
// then, from the page: const s = document.createElement('script'); s.src = '/t835.js'; document.head.append(s)
import type { Kernel } from '../../../src/kernel/kernel';
import { walkedFrom } from '../../../tests/cammino';

type Loose = Record<string, any>;
const W = window as unknown as Loose;
const k = (): Kernel & Loose => W.quine;
const r1 = (n: number) => Math.round(n * 10) / 10;
const DIR: Record<string, [number, number]> = { '↑': [0, -1], '↗': [1, -1], '→': [1, 0], '↘': [1, 1], '↓': [0, 1], '↙': [-1, 1], '←': [-1, 0], '↖': [-1, -1] };
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
const here = () => ({ x: k().carpet()!.ox + k().wandererPos().x, y: k().carpet()!.oy + k().wandererPos().y });
let keeper: ReturnType<typeof setInterval> | undefined;

const T = {
  log: [] as string[],
  walking: false,
  walked: 0,
  async ready() {
    for (let i = 0; i < 80 && !W.quine?.corona; i++) await wait(500);
    return !!W.quine?.corona;
  },
  /** Fed, watered, at the light said. */
  keep(day = 1) {
    clearInterval(keeper);
    keeper = setInterval(() => {
      for (const e of k().ecs.query('needs')) for (const [key, v] of Object.entries(k().ecs.get(e, 'needs') as Loose)) if (typeof v === 'number') k().ecs.get(e, 'needs')[key] = 100;
    }, 1000);
    k().daylight = () => day;
    return 'ok';
  },
  here,
  /** The wanderer at a point of the world, on its ground, the carpet stopped. */
  go(x: number, y: number) {
    const c = k().carpet() as Loose, p = k().wandererPos() as Loose;
    c.active = false;
    Object.assign(p, { x: 0, y: 0 });
    delete p.z;
    Object.assign(c, { ox: x, oy: y });
    return [x, y];
  },
  look(yaw = 0, d = 15, pitch?: number) {
    const v = W.view;
    v.godMode = true;
    v.yawGoal = v.yaw = (yaw * Math.PI) / 2;
    v.distance = d;
    if (pitch !== undefined) v.pitch = pitch;
    v.fitView?.();
    return [v.yaw, v.distance, v.pitch];
  },
  /** What stands along the streets loaded, the nearest first: what, where, which model, what it says. */
  things(name?: string, n = 20) {
    const S = k().config.chunkSize, at = here();
    const out: Loose[] = [];
    for (const ch of k().chunks.values())
      for (const r of (ch as Loose).street ?? []) {
        if (r.id === undefined) continue;
        const p = k().ecs.get(r.id, 'pos'), what = r.thing?.name ?? r.name;
        if (name && !`${what} ${r.name}`.includes(name)) continue;
        out.push({ id: r.id, what, spot: r.name, x: r1(p.x), y: r1(p.y), model: r.shown ?? k().ecs.get(r.id, 'form')?.model, show: k().ecs.get(r.id, 'form')?.show, says: k().ecs.get(r.id, 'sign')?.text, place: `${ch.cx},${ch.cy}`, d: r1(Math.hypot(p.x - at.x, p.y - at.y)), S });
      }
    return out.sort((a, b) => a.d - b.d).slice(0, n);
  },
  count() {
    const n: Record<string, number> = {};
    for (const t of T.things(undefined, 1e6)) n[`${t.spot} · ${t.what} · ${t.model}`] = (n[`${t.spot} · ${t.what} · ${t.model}`] ?? 0) + 1;
    return n;
  },
  posts: () => T.things('road.signpost', 1e6).filter((t) => t.says),
  /**
   * On foot along the way of a body, `v` tiles a second of the clock, to a point of the world: the same way as the tests' (`tests/cammino.ts`), the camera and
   * the places following as for whoever walks.
   */
  async walkTo(x: number, y: number, near = 2, v = 7): Promise<number | undefined> {
    const from = here(), S = k().config.chunkSize;
    for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) await k().planAhead(Math.floor(from.x / S) + dx, Math.floor(from.y / S) + dy);
    const w = walkedFrom(k(), from.x, from.y, 34), way = w.way(x, y, near);
    if (!way) return undefined;
    let t0 = performance.now(), i = 0;
    while (i < way.length - 1) {
      await wait(30);
      const t = performance.now(), n = Math.max(1, Math.round((v * (t - t0)) / 1000 / 0.5));
      t0 = t;
      i = Math.min(way.length - 1, i + Math.min(n, 6));
      T.go(way[i].x, way[i].y);
    }
    return w.to(x, y, near);
  },
  /** From where one stands to a place, knowing only what the signs say (as `segui.ts`); what is read goes in T835.log. */
  async follow(goal: string, sight = 14) {
    const read = new Set<number | string>(), S = k().config.chunkSize;
    let way: [number, number] | undefined, left = 0;
    T.log = [];
    T.walked = 0;
    T.walking = true;
    try {
      for (let step = 0; step < 60; step++) {
        const at = here(), name = k().chunkAt(at.x, at.y)?.place?.name;
        if (name === goal) return T.log.push(`arrivato a «${name}»: ${Math.round(T.walked)} passi, ${read.size} pali letti`);
        const seen = T.posts().filter((p) => !read.has(`${p.x},${p.y}`) && p.says.includes(goal) && p.d <= sight + (read.size ? 0 : 12))[0];
        let to: [number, number];
        if (seen) {
          read.add(`${seen.x},${seen.y}`);
          const line = (seen.says as string).split('\n').find((l) => l.includes(goal))!;
          way = DIR[line[0]];
          left = Number(/(\d+) passi/.exec(line)![1]);
          T.log.push(`palo a ${seen.x},${seen.y} (${seen.place}, «${name}»): ${line}`);
          to = [seen.x, seen.y];
        } else {
          if (!way) return T.log.push('nessun palo in vista alla partenza');
          if (left < -60) return T.log.push(`perso a ${at.x},${at.y}`);
          const n = Math.hypot(...way), leg = Math.min(18, Math.max(10, left));
          to = [at.x + (way[0] / n) * leg, at.y + (way[1] / n) * leg];
        }
        // What stands in the way (a palace, a wall) is gone round, as anybody would: further off the point, then a little to a side.
        let d = await T.walkTo(to[0], to[1], 6);
        for (const [turn, near] of [[0, 12], [0.6, 8], [-0.6, 8], [1.2, 8], [-1.2, 8]]) {
          if (d !== undefined || !way) break;
          const a = Math.atan2(to[1] - at.y, to[0] - at.x) + turn, leg = Math.hypot(to[0] - at.x, to[1] - at.y);
          d = await T.walkTo(at.x + Math.cos(a) * leg, at.y + Math.sin(a) * leg, near);
        }
        if (d === undefined) return T.log.push(`fermo a ${r1(at.x)},${r1(at.y)} (${Math.floor(at.x / S)},${Math.floor(at.y / S)})`);
        T.walked += d;
        if (!seen) left -= d;
        await wait(600);
      }
      T.log.push('troppe tratte');
    } finally {
      T.walking = false;
    }
  },
};
W.T835 = T;
