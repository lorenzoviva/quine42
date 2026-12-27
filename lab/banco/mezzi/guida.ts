// T833: how a land vehicle goes through the streets of a town, without a world: blocks of streets drawn tile by tile (a street of 2 · 4 · 2 tiles, a lane of 1 · 2 · 1), their walls,
// the lamps on the kerbs, cars parked now and then. Whoever drives holds the key of the street they are in, and at a crossing the one of the next, a little early or a little late, as a
// person does. Round a block both ways, from a place by the kerb: how long it takes, how many times it hits something, how long it stands still; the tracks drawn.
//
//   npx vite-node lab/banco/mezzi/guida.ts -- [bicycle,car,…] [--vicolo] [--ferme] [--carta] [--prima | --dritto]
//
// `--prima`: as it went before T833 (a boat on the land); `--dritto`: on wheels, but steering where the key says whatever is there.
import { LAND_KINDS, LANDCRAFT, isLandKind, type LandKind } from '../../../src/mj/classes';
import { HELM_WAYS, helmCourse, helmOrders, hullPoints, newVehicle, ordersToward, toWorld, vehicleSpecOf, vehicleStep, type VehicleState } from '../../../src/kernel/vehicle';
import { drive, GRAZE, grazed, hullBox, hullRim, landStep, newDriver } from '../../../src/kernel/wheels';

const argv = process.argv.slice(2).filter((a) => a !== '--');
const has = (f: string) => argv.includes(f) && !!argv.splice(argv.indexOf(f), 1);
const lane = has('--vicolo'), avenue = has('--viale'), parked = has('--ferme'), drawn = has('--carta'), before = has('--prima'), straight = has('--dritto');
const kinds = (argv[0]?.split(',') ?? LAND_KINDS).filter(isLandKind) as LandKind[];

/** The numbers the Physicist gave the vehicles of the three worlds of T743. */
const SAID: Record<LandKind, { speed: number; accel: number; turn: number }> = {
  bicycle: { speed: 7.5, accel: 2.2, turn: 1.6 },
  motorbike: { speed: 7.5, accel: 3, turn: 1.4 },
  handcart: { speed: 2.5, accel: 1, turn: 0.8 },
  cart: { speed: 1.5, accel: 0.4, turn: 0.4 },
  carriage: { speed: 4, accel: 1.2, turn: 0.55 },
  car: { speed: 7, accel: 1.8, turn: 0.9 },
  van: { speed: 6, accel: 1.4, turn: 0.8 },
  bus: { speed: 5, accel: 1, turn: 0.7 },
};

const W = lane ? 1 : avenue ? 3 : 2, R = lane ? 2 : avenue ? 6 : 4, T = 2 * W + R, B = 14, N = 3, SIDE = N * B + (N + 1) * T;
const street = (v: number) => v % (B + T) < T;
const key = (x: number, y: number) => `${x},${y}`;
const solid = new Set<string>();
for (let y = -3; y < SIDE + 3; y++) for (let x = -3; x < SIDE + 3; x++) if (x < 0 || y < 0 || x >= SIDE || y >= SIDE || (!street(x) && !street(y))) solid.add(key(x, y));
/** The lamps on the kerb tile of the sidewalks, leaning on the kerb: posts of a quarter of a tile. */
const posts: Array<[number, number]> = [];
if (!lane)
  for (let s = 0; s <= N; s++)
    for (let v = 3; v < SIDE; v += 8) {
      const at = s * (B + T);
      if (!street(v)) posts.push([at + W - 0.25, v + 0.5], [v + 0.5, at + W + R + 0.25]);
      if (!street(v + 4)) posts.push([at + W + R + 0.25, v + 4.5], [v + 4.5, at + W - 0.25]);
    }
/** The cars parked with two wheels on the sidewalk, one a block and a side. */
const cars: Array<{ x: number; y: number; h: number }> = [];
if (parked) for (let s = 0; s <= N; s++) for (let b = 0; b < N; b++) cars.push({ x: s * (B + T) + W + 0.5, y: b * (B + T) + T + 9.5, h: 0 }, { x: b * (B + T) + T + 9.5, y: s * (B + T) + W + R - 0.5, h: Math.PI / 2 });

const hit = (px: number, py: number): boolean => {
  if (solid.has(key(Math.floor(px), Math.floor(py)))) return true;
  for (const [a, b] of posts) if (Math.abs(px - a) < 0.25 && Math.abs(py - b) < 0.25) return true;
  for (const c of cars) {
    const u = (px - c.x) * Math.cos(c.h) - (py - c.y) * Math.sin(c.h), v = (px - c.x) * Math.sin(c.h) + (py - c.y) * Math.cos(c.h);
    if (Math.abs(u) < 0.95 && Math.abs(v) < 1.95) return true;
  }
  return false;
};

/** How early (tiles before the middle of the crossing) the new key is pressed at each corner: a person is never just on time. */
const EARLY = [1.5, 0, 3, -1];
const report: string[] = [];
for (const kind of kinds) {
  const [w, l] = LANDCRAFT[kind].tiles;
  const X = Math.round(w * 20 * 0.92), Y = Math.round(l * 20 * 0.97);
  const pts = hullPoints(new Uint8Array(X * Y).fill(1), X, Y, 20), long = ((b) => b[3] - b[2])(hullBox(pts));
  const spec = vehicleSpecOf({ medium: 'land', kind, ...SAID[kind] })!;
  const fits = (x: number, y: number, h: number): boolean => {
    for (let i = 0; i < pts.length; i += 2) {
      const [dx, dy] = toWorld(pts[i], pts[i + 1], h);
      if (hit(x + dx, y + dy)) return false;
    }
    return true;
  };
  // Who looks ahead looks with the rim of it.
  const edge = hullRim(pts);
  const rim = (x: number, y: number, h: number): boolean => {
    for (let i = 0; i < edge.length; i += 2) {
      const [dx, dy] = toWorld(edge[i], edge[i + 1], h);
      if (hit(x + dx, y + dy)) return false;
    }
    return true;
  };
  const c = (i: number) => i * (B + T) + T / 2;
  for (const [way, route] of [['a destra', [[2, 1], [2, 2], [1, 2], [1, 1]]], ['a sinistra', [[1, 2], [2, 2], [2, 1], [1, 1]]]] as const) {
    // From where it was parked, two wheels on the sidewalk, its bow along the first street.
    const across = way === 'a destra', along = across ? Math.PI / 2 : 0, o = B + T;
    const start = across ? { x: o + T + 3.5, y: o + W + R - 0.5 } : { x: o + W + 0.5, y: o + T + 3.5 };
    const v: VehicleState = { ...newVehicle(along), anchored: false, helm: 'me' };
    let { x, y } = [start, ...[4, 5, 6, 2, 1, 0].map((k) => (across ? { x: o + T + k, y: o + T / 2 } : { x: o + T / 2, y: o + T + k }))].find((p) => fits(p.x, p.y, along)) ?? start;
    let t = 0, next = 0, bumps = 0, still = 0, was = false, astern = 0, grazes = 0, from: readonly [number, number] = [1, 1];
    const who = newDriver();
    const track: Array<[number, number]> = [];
    for (; t < 180 && next < route.length; t += 1 / 60) {
      const to = route[next], sx = Math.sign(to[0] - from[0]), sy = Math.sign(to[1] - from[1]);
      const left = sx ? (c(to[0]) - x) * sx : (c(to[1]) - y) * sy;
      if (left < EARLY[next]) {
        from = to;
        next++;
        continue;
      }
      const key = sx ? (sx > 0 ? 'right' : 'left') : sy > 0 ? 'down' : 'up', held = (q: string) => q === key;
      Object.assign(v, before ? helmOrders(held, v) : straight ? ordersToward(helmCourse(held)!, v, HELM_WAYS.wheels) : drive(who, held, v, spec, long, { x, y }, t, rim));
      if (process.env.DBG && next === Number(process.env.DBG) && Math.round(t * 60) % 6 === 0) console.log(t.toFixed(1), x.toFixed(2), y.toFixed(2), 'h', ((v.heading * 180) / Math.PI).toFixed(0), 'v', v.speed.toFixed(1), JSON.stringify(who.doing), v.bumped ? 'URTO' : '');
      let tries: Array<{ x: number; y: number; h: number }>, moving: boolean;
      if (before) {
        const st = vehicleStep(v, spec, 1 / 60);
        (v.speed = st.speed), (v.turn = st.turn), (moving = Math.abs(st.dx) + Math.abs(st.dy) > 1e-9);
        tries = [{ x: x + st.dx, y: y + st.dy, h: v.heading + st.dyaw }, { x, y, h: v.heading + st.dyaw }, { x: x + st.dx, y: y + st.dy, h: v.heading }];
      } else {
        const st = landStep(v, spec, long, 1 / 60);
        (v.speed = st.speed), (v.turn = st.turn), (moving = Math.abs(st.speed) > 1e-6);
        tries = [{ x: x + st.dx, y: y + st.dy, h: v.heading + st.dyaw }, { x: x + st.pivot[0], y: y + st.pivot[1], h: v.heading + st.dyaw }, { x: x + st.ahead[0], y: y + st.ahead[1], h: v.heading }];
      }
      if (v.speed < -0.01) astern += 1 / 60;
      let k = tries.findIndex((p) => (p.x !== x || p.y !== y || p.h !== v.heading) && fits(p.x, p.y, p.h));
      if (moving && k < 0 && !before) {
        const g = grazed({ x, y, heading: v.heading }, Math.sign(v.speed) || 1, 1 / 60, fits);
        if (g) {
          grazes += 1 / 60;
          (tries[3] = { x: g.x, y: g.y, h: g.heading }), (k = 3);
          v.speed = Math.sign(v.speed) * Math.min(Math.abs(v.speed), GRAZE.way);
        }
      }
      if (moving && (k < 0 || k === 1)) {
        v.speed = 0;
        v.bumped = true;
        if (!was) bumps++;
        was = true;
      } else if (moving) delete v.bumped, (was = false);
      if (k < 0) {
        still += 1 / 60;
        continue;
      }
      ({ x, y } = tries[k]);
      v.heading = tries[k].h;
      if (Math.round(t * 60) % 6 === 0) track.push([x, y]);
    }
    report.push(`${kind.padEnd(10)} ${way.padEnd(11)} ${next === route.length ? `${t.toFixed(0).padStart(3)} s` : `fermo verso la svolta ${next + 1} (${x.toFixed(1)},${y.toFixed(1)} ${((v.heading * 180) / Math.PI).toFixed(0)}°)`}, ${bumps} urti, ${still.toFixed(1)} s fermo, ${grazes.toFixed(1)} s di striscio, ${astern.toFixed(1)} s in retromarcia (${((4 * (B + T)) / spec.speed).toFixed(0)} s a tutta velocità)`);
    if (drawn) {
      const map: string[][] = Array.from({ length: SIDE }, (_, j) => Array.from({ length: SIDE }, (_, i) => (solid.has(key(i, j)) ? '#' : '.')));
      for (const [a, b] of posts) if (map[Math.floor(b)]) map[Math.floor(b)][Math.floor(a)] = '!';
      for (const q of cars) map[Math.floor(q.y)][Math.floor(q.x)] = '@';
      for (const [a, b] of track) if (map[Math.floor(b)]?.[Math.floor(a)]) map[Math.floor(b)][Math.floor(a)] = 'o';
      report.push(...map.map((r) => r.join('')));
    }
  }
}
console.log(`${lane ? 'vicoli 1 · 2 · 1' : avenue ? 'viali 3 · 6 · 3' : 'strade 2 · 4 · 2'}${parked ? ', con le auto in sosta' : ''}${before ? ', col moto di prima' : straight ? ', dritti dove dice il tasto' : ''}, isolati di ${B}`);
console.log(report.join('\n'));
