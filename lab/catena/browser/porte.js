// The console helpers of T726 (the real doors, in the browser): paste them in the page of the game (`?skip&offline&universo=<name>`, alone
// or with `&viandante=<id>` in a multiplayer game), after the kernel is there: `window.quine` alone or in the master's tab, `window.rune.k`
// in another wanderer's tab (the mirror). They read the doors of a complex as the kernel has them (`doorSpotsOf`, the form's `doors`) and
// walk with the kernel's own collision (`bodyFree`, `floorAt`), as those of T724 (console.js) do. A call of more than 45 s freezes the tab:
// the walk goes a step a frame and is read later with `T726.walking()`.

window.T726 = {};

/** The kernel of this tab: the master's mirror or the world alone (`quine`), another wanderer's mirror (`rune.k`). */
window.T726.k = () => (window.rune && window.rune.k) || window.quine;

/** The complexes this tab sees: entity, model, where, how many doors with a leaf and how many open now. */
window.T726.complexes = () => {
  const k = window.T726.k(), out = [];
  for (const id of k.ecs.query('form', 'pos')) {
    const fc = k.ecs.get(id, 'form');
    if (!/^complex-/.test(String(fc.model))) continue;
    const p = k.ecs.get(id, 'pos'), d = k.doorsNow(id);
    out.push({ id, model: fc.model, at: [Math.round(p.x), Math.round(p.y)], doors: d ? d.open.length : null, open: d ? d.open.filter(Boolean).length : null, flips: fc.doors || [] });
  }
  return out;
};

/** The doors of a complex where they stand: key, type, how it opens, open or not, its middle, across it, its floor. */
window.T726.doors = (id) => {
  const k = window.T726.k(), s = k.solidOwners.get(id);
  if (!s || typeof s !== 'object') return 'il complesso non è ancora solido (la sua forma arriva)';
  const leaves = s.form.result.doors || [];
  return k.doorSpotsOf(s).map((sp, i) => ({ i, key: sp.key, type: leaves[i] && leaves[i].type, how: leaves[i] && leaves[i].how, open: sp.open, x: +sp.x.toFixed(2), y: +sp.y.toFixed(2), nx: +sp.nx.toFixed(2), ny: +sp.ny.toFixed(2), floor: +sp.floor.toFixed(2) }));
};

/** Where the wanderer of this tab is (carpet space) and how high their feet. */
window.T726.me = () => {
  const k = window.T726.k(), c = k.wandererCarpet(), p = k.wandererPos();
  return { x: +c.x.toFixed(2), y: +c.y.toFixed(2), z: p && Number.isFinite(p.z) ? +p.z.toFixed(2) : null, facing: k.wandererComp() && k.wandererComp().facing };
};

/**
 * A way on foot to a point (carpet space): a search in breadth on a grid of `cell` tiles over the kernel's collision of the wanderer
 * (`bodyFree`, the feet following the floors), from the free cells around them; the points of it, or undefined.
 */
window.T726.path = (tx, ty, cell = 0.25, reach = 60) => {
  const k = window.T726.k(), me = k.wandererCarpet(), r = 0.3;
  const x0 = Math.min(me.x, tx) - 6, y0 = Math.min(me.y, ty) - 6, W = Math.ceil((Math.abs(me.x - tx) + 12) / cell), H = Math.ceil((Math.abs(me.y - ty) + 12) / cell);
  if (W * H > 2_500_000 || Math.hypot(me.x - tx, me.y - ty) > reach) return undefined;
  const at = (i) => ({ x: x0 + ((i % W) + 0.5) * cell, y: y0 + (Math.floor(i / W) + 0.5) * cell });
  const z = new Float32Array(W * H).fill(NaN), from = new Int32Array(W * H).fill(-1), q = [];
  const ci = (x, y) => Math.floor((x - x0) / cell) + Math.floor((y - y0) / cell) * W;
  const start = ci(me.x, me.y), feet = k.wandererPos().z;
  for (let dy = -2; dy <= 2; dy++)
    for (let dx = -2; dx <= 2; dx++) {
      const i = start + dx + dy * W, p = at(i), h = k.floorAt(p.x, p.y, feet);
      if (k.bodyFree(p.x, p.y, r, h)) (z[i] = h), (from[i] = i), q.push(i);
    }
  const goal = ci(tx, ty);
  for (let h = 0; h < q.length; h++) {
    const i = q[h];
    if (i === goal) break;
    const cx = i % W, cy = Math.floor(i / W);
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = cx + dx, ny = cy + dy;
      if (nx < 0 || ny < 0 || nx >= W || ny >= H) continue;
      const n = nx + ny * W;
      if (from[n] >= 0) continue;
      const p = at(n), hz = k.floorAt(p.x, p.y, z[i]);
      if (Math.abs(hz - z[i]) > 0.25 || !k.bodyFree(p.x, p.y, r, hz)) continue;
      (z[n] = hz), (from[n] = i), q.push(n);
    }
  }
  if (from[goal] < 0) return undefined;
  const out = [];
  for (let i = goal; i !== from[i]; i = from[i]) out.push(at(i));
  return out.reverse();
};

/**
 * A way on foot through the doors (`freeAsWay`: every door open, as the people's ways see them), for `walkOpening`: the same search as
 * `path`, on the kernel's collision of the ways.
 */
window.T726.wayPath = (tx, ty, cell = 0.25, reach = 60) => {
  const k = window.T726.k();
  const bodyFree = k.bodyFree;
  k.bodyFree = (x, y, r, z) => k.freeAsWay(x, y, r, z);
  try {
    return window.T726.path(tx, ty, cell, reach);
  } finally {
    k.bodyFree = bodyFree;
  }
};

/**
 * A walk through shut doors: as `walk`, but where the next step is not free for the body and a door is in front, the wanderer faces it
 * and presses E (`interact`), once every half second, then goes on.
 */
window.T726.walkOpening = (points) => {
  const k = window.T726.k(), w = (window.T726.walkState = { left: points.slice(), done: false, steps: 0, opened: 0, wait: 0 });
  const frame = () => {
    if (w.stop || !w.left.length) return void (w.done = true);
    const c = k.carpet(), me = k.wandererCarpet(), p = w.left[0];
    const dx = p.x - me.x, dy = p.y - me.y, d = Math.hypot(dx, dy);
    const f = k.wandererComp();
    if (f) f.facing = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : dy > 0 ? 'down' : 'up';
    if (d < 0.02) w.left.shift();
    else {
      const s = Math.min(d, 0.06), nx = me.x + (dx / d) * s, ny = me.y + (dy / d) * s;
      if (!k.bodyFree(nx, ny, 0.3, k.floorAt(nx, ny, k.wandererPos().z))) {
        if (w.wait-- <= 0 && k.doorInFront()) {
          void k.interact();
          w.opened++;
          w.wait = 30;
        }
      } else {
        c.ox += (dx / d) * s;
        c.oy += (dy / d) * s;
        w.steps++;
      }
    }
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
  return `in cammino per le porte: ${points.length} punti`;
};

/** The walk under way: a step of at most 0,06 tiles a frame toward each point in turn, by the carpet (the client sends the steps). */
window.T726.walk = (points) => {
  const k = window.T726.k(), w = (window.T726.walkState = { left: points.slice(), done: false, steps: 0 });
  const frame = () => {
    if (w.stop || !w.left.length) return void (w.done = true);
    const c = k.carpet(), me = k.wandererCarpet(), p = w.left[0];
    const dx = p.x - me.x, dy = p.y - me.y, d = Math.hypot(dx, dy);
    if (d < 0.02) w.left.shift();
    else {
      const s = Math.min(d, 0.06);
      c.ox += (dx / d) * s;
      c.oy += (dy / d) * s;
      w.steps++;
      const f = k.wandererComp();
      if (f) f.facing = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : dy > 0 ? 'down' : 'up';
    }
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
  return `in cammino: ${points.length} punti`;
};
window.T726.walking = () => {
  const w = window.T726.walkState;
  return w ? { done: w.done, left: w.left.length, steps: w.steps, me: window.T726.me() } : 'nessun cammino';
};

/** Walks before a door of a complex (`d` tiles from its wall, on the side `side` = 1 or -1 of its normal) and faces it. */
window.T726.toDoor = (id, i, side = 1, d = 0.9) => {
  const sp = window.T726.doors(id)[i];
  if (!sp || typeof sp !== 'object') return 'nessuna porta ' + i;
  const tx = sp.x + sp.nx * side * d, ty = sp.y + sp.ny * side * d;
  const way = window.T726.path(tx, ty);
  if (!way) return 'nessuna via fin lì';
  window.T726.walk([...way, { x: tx, y: ty }]);
  window.T726.facing = { x: sp.x, y: sp.y };
  return { door: sp, points: way.length };
};

/** Faces the door it walked to (`toDoor`), as the keys would turn the wanderer. */
window.T726.face = () => {
  const k = window.T726.k(), me = k.wandererCarpet(), f = window.T726.facing;
  if (!f) return 'nessuna porta';
  const dx = f.x - me.x, dy = f.y - me.y;
  k.wandererComp().facing = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : dy > 0 ? 'down' : 'up';
  return { facing: k.wandererComp().facing, door: k.doorInFront() ? k.doorInFront().key : null };
};

/** The people near a point (entities with a mind): where, where they go. */
window.T726.people = (x, y, r = 12) => {
  const k = window.T726.k(), out = [];
  for (const id of k.ecs.query('pos')) {
    if (!k.ecs.has(id, 'mind') && !k.ecs.has(id, 'identity')) continue;
    const p = k.ecs.get(id, 'pos');
    if (Math.hypot(p.x - x, p.y - y) > r) continue;
    const g = k.ecs.get(id, 'goal');
    out.push({ id, name: (k.ecs.get(id, 'identity') || {}).name || (k.ecs.get(id, 'module') || {}).id, x: +p.x.toFixed(2), y: +p.y.toFixed(2), goal: g && g.x !== undefined ? [+g.x.toFixed(2), +g.y.toFixed(2)] : null });
  }
  return out;
};

/** Keeps the wanderer of this tab alive through a long look (the needs full, T725's note: «Sei morto» stops the world). */
window.T726.keepAlive = () => {
  const k = window.T726.k();
  if (window.T726.alive) return 'già';
  window.T726.alive = setInterval(() => {
    for (const id of k.ecs.query('needs')) Object.assign(k.ecs.get(id, 'needs'), { hunger: 100, thirst: 100, energy: 100, health: 100 });
  }, 2000);
  return 'ok';
};
