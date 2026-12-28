// T839: a picture from above of the roads round a point: the strips, what stands there, who drives by itself with what is left of its course, who walks.
import fs from 'node:fs';
import { png } from '../../scripts/png';
import { STRIPS } from '../../../src/kernel/worldnet';

/* eslint-disable @typescript-eslint/no-explicit-any */
const GROUND: Record<string, readonly number[]> = { roadway: [175, 175, 185], track: [235, 150, 150], sidewalk: [215, 215, 225], verge: [170, 215, 150] };
const HUES = [[0, 90, 220], [200, 30, 30], [0, 140, 60], [160, 0, 160], [200, 120, 0], [0, 150, 160], [90, 60, 200], [120, 120, 0]];

/** The square of the world from (x0, y0), so wide and so high (tiles), `P` pixels a tile. */
export function draw(K: any, x0: number, y0: number, w: number, h: number, out: string, P = 20): void {
  const S = K.config.chunkSize as number, W = Math.round(w * P), H = Math.round(h * P), data = new Uint8ClampedArray(W * H * 4).fill(255);
  const dot = (x: number, y: number, q: readonly number[]) => {
    const px = Math.round((x - x0) * P), py = Math.round((y - y0) * P);
    if (px >= 0 && py >= 0 && px < W && py < H) data.set(q, (py * W + px) * 4);
  };
  for (let py = 0; py < H; py++)
    for (let px = 0; px < W; px++) {
      const x = x0 + (px + 0.5) / P, y = y0 + (py + 0.5) / P, ch = K.chunks.get(`${Math.floor(x / S)},${Math.floor(y / S)}`), key = `${Math.floor(x)},${Math.floor(y)}`;
      if (!ch) {
        data.set([0, 0, 0], (py * W + px) * 4);
        continue;
      }
      const i = (Math.floor(y) - ch.cy * S) * S + (Math.floor(x) - ch.cx * S), strip = ch.seat?.held.has(i) ? STRIPS[ch.seat.strips[i] - 1] : undefined, t = K.palette[K.tileAt(Math.floor(x), Math.floor(y)) ?? ''];
      const solid = (K.solidForms.get(key) ?? []).find((s: any) => {
        const g = s.form.result.grid, c = Math.cos(s.yaw), n = Math.sin(s.yaw), dx = x - s.x, dy = y - s.y, vx = Math.floor((dx * c - dy * n) * s.form.vpt + g.X / 2), vy = Math.floor((dx * n + dy * c) * s.form.vpt + g.Y / 2);
        return !K.wheels.has(s.id) && vx >= 0 && vy >= 0 && vx < g.X && vy < g.Y && (s.vehicle ? K.builtColumns(s.form) : s.foot)[vx + vy * g.X];
      });
      data.set(solid ? (solid.vehicle ? [230, 120, 60] : [40, 40, 40]) : strip ? (GROUND[strip] ?? [240, 220, 120]) : t?.solid ? [90, 110, 90] : t?.layer === 'liquid' ? [140, 180, 240] : [238, 244, 234], (py * W + px) * 4);
    }
  for (const [n, id] of (K.wheels.ids() as number[]).entries()) {
    const r = K.rolling(id), hue = HUES[n % HUES.length];
    if (!r) continue;
    for (const c of K.wheels.courses(id)) for (let i = 0; i < c.most.length; i++) dot(c.at[3 * i], c.at[3 * i + 1], hue);
    const [a0, a1, b0, b1] = r.box, { x, y, heading } = r.pose, c = Math.cos(heading), s = Math.sin(heading), at = (u: number, v: number): [number, number] => [x + u * c + v * s, y - u * s + v * c];
    for (let t = 0; t <= 1; t += 0.005) {
      for (const [u, v] of [[a0, b0 + (b1 - b0) * t], [a1, b0 + (b1 - b0) * t], [a0 + (a1 - a0) * t, b0], [a0 + (a1 - a0) * t, b1], [a0 + (a1 - a0) * t, b1 - 0.3]]) dot(...at(u, v), hue);
    }
  }
  for (const id of [...K.ecs.query('mind', 'pos'), K.wandererEntity]) {
    const p = K.walkerNow(id);
    for (let a = 0; p && a < 6.3; a += 0.1) dot(p.x + Math.cos(a) * p.r, p.y + Math.sin(a) * p.r, id === K.wandererEntity ? [255, 0, 255] : [255, 120, 0]);
  }
  fs.writeFileSync(out, png({ w: W, h: H, data }));
}
