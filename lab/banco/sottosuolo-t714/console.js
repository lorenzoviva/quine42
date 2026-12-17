// The console helpers of T714 (the underground of the complexes in the browser): paste them in the page of the game
// (`?skip&offline&universo=<name>`), after `window.quine` is there. They walk with the kernel's own collision: `bodyFree` and
// `floorAt`, the same `stepWanderer` uses, on a grid of 1/8 of a tile (a landing of the switchback stairs is half a tile deep).
// The page forbids `eval` (CSP): paste the whole file, never load it from a string.

window.T714 = {};

/** Breadth-first walk from `start` inside `box` ([x0, y0, x1, y1], world tiles); never down more than a tile at once. */
window.T714.bfs = async (start, goalFn, box, step = 0.125, r = 0.22, maxN = 4e6) => {
  const k = window.quine;
  const key = (x, y, z) => Math.round(x / step) + ',' + Math.round(y / step) + ',' + Math.round(z * 4);
  const z0 = start.z ?? k.floorAt(start.x, start.y, k.groundAt(start.x, start.y));
  const s = { x: start.x, y: start.y, z: z0, prev: null };
  const seen = new Map([[key(s.x, s.y, s.z), s]]);
  let q = [s], n = 0, found = null;
  const D = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];
  while (q.length && !found && n < maxN) {
    const nq = [];
    for (const c of q) {
      for (const [dx, dy] of D) {
        const nx = c.x + dx * step, ny = c.y + dy * step;
        if (nx < box[0] || ny < box[1] || nx > box[2] || ny > box[3]) continue;
        if (!k.bodyFree(nx, ny, r, c.z, { x: c.x, y: c.y })) continue;
        // A diagonal only where both axes are free: the walk goes axis by axis.
        if (dx && dy && (!k.bodyFree(nx, c.y, r, c.z, { x: c.x, y: c.y }) || !k.bodyFree(c.x, ny, r, c.z, { x: c.x, y: c.y }))) continue;
        const nz = k.floorAt(nx, ny, c.z);
        n++;
        if (!Number.isFinite(nz) || c.z - nz > 1.01) continue;
        const kk = key(nx, ny, nz);
        if (seen.has(kk)) continue;
        const t = { x: nx, y: ny, z: nz, prev: c };
        seen.set(kk, t);
        nq.push(t);
        if (goalFn(t)) { found = t; break; }
      }
      if (found) break;
    }
    q = nq;
    if (n % 5000 < 8) await new Promise((res) => setTimeout(res, 0));
  }
  window.T714.lastSeen = seen;
  const path = [];
  for (let c = found; c; c = c.prev) path.unshift({ x: c.x, y: c.y, z: c.z });
  return { found: !!found, n, seen: seen.size, path };
};

/** The wanderer walks a path with the kernel's step (`stepWanderer`), the tappeto stopped first; `worst` is how far it ever stayed from it. */
window.T714.walk = async (path, sub = 1 / 16) => {
  const k = window.quine, id = k.wanderer().id;
  let worst = 0;
  for (const p of path) {
    for (let i = 0; i < 20; i++) {
      const at = k.stepWanderer(id, p, sub);
      if (Math.hypot(at.x - p.x, at.y - p.y) < 1e-3) break;
    }
    const c = k.wandererCarpet();
    worst = Math.max(worst, Math.hypot(c.x - p.x, c.y - p.y));
  }
  const c = k.wandererCarpet();
  return { end: { x: c.x, y: c.y, z: k.wandererPos().z }, worst };
};

/** Every place a body stands under the ground in `box` (one and two layers down), and how many of them the walk from `start` reaches. */
window.T714.survey = async (start, box, step = 0.125) => {
  const k = window.quine, all = [];
  for (let y = box[1]; y <= box[3]; y += step)
    for (let x = box[0]; x <= box[2]; x += step) {
      const g = k.groundAt(x, y);
      for (const zq of [g - 1.9, g - 3.9]) {
        const f = k.floorAt(x, y, zq);
        if (Number.isFinite(f) && f < g - 1 && Math.abs(f - zq) < 1.2 && k.bodyFree(x, y, 0.22, f)) all.push([x, y, f]);
      }
    }
  await window.T714.bfs(start, () => false, box, step);
  const reached = new Set();
  for (const t of window.T714.lastSeen.values())
    if (t.z < k.groundAt(t.x, t.y) - 1) reached.add(Math.round(t.x / step) + ',' + Math.round(t.y / step) + ',' + Math.round(t.z * 2));
  const miss = all.filter(([x, y, f]) => !reached.has(Math.round(x / step) + ',' + Math.round(y / step) + ',' + Math.round(f * 2)));
  return { underCells: all.length, reached: all.length - miss.length, missing: miss.length, miss };
};

/** Where, from what the walk reaches, a free step would drop the body more than a tile (rule 10: never a fall into the void). */
window.T714.falls = async (box, start, step = 0.125) => {
  const k = window.quine;
  await window.T714.bfs(start, () => false, box, step);
  const falls = [];
  for (const c of window.T714.lastSeen.values())
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = c.x + dx * step, ny = c.y + dy * step;
      if (!k.bodyFree(nx, ny, 0.22, c.z, { x: c.x, y: c.y })) continue;
      const nz = k.floorAt(nx, ny, c.z);
      if (c.z - nz > 1.01) falls.push([nx, ny, c.z, nz]);
    }
  return { cells: window.T714.lastSeen.size, falls: falls.length, ex: falls.slice(0, 10) };
};

/** A complex's box with two tiles of street around it. */
window.T714.box = (id) => {
  const k = window.quine, fc = k.ecs.get(id, 'form'), p = k.ecs.get(id, 'pos');
  const f = k.forms.get(fc.model, fc.seed, fc.tint, fc.stratum);
  const h = f.result.grid.X / f.vpt / 2;
  return [p.x - h - 2, p.y - h - 2, p.x + h + 2, p.y + h + 2];
};

// Going there: the tappeto stopped and moved, the wanderer at the centre of the circle at the floor's height.
//   const k = window.quine, c = k.carpet(); c.active = false; c.ox = X; c.oy = Y;
//   Object.assign(k.wandererPos(), { x: 0, y: 0, z: k.floorAt(X, Y, k.groundAt(X, Y) - 1.9) });
// The underpasses the world laid: `k.underpasses` (key `sewer:<x0>,<y0>` → entity).
