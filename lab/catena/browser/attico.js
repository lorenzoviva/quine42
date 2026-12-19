// The console helpers of T728 (the attic and the walkable balconies, in the browser): load them after T724's (console.js), with a
// `<script src>` from the same origin (the CSP forbids `eval`). They lay a complex of neapolis by hand on the ground of the place, find the
// attic's terrace and the balconies in the plan its form carries, put the wanderer in the room behind them and walk it out with the
// kernel's own step (`stepWanderer`), on a path the kernel's collision finds (`T724.bfs`).

window.T728 = { jobs: {} };

/** A complex of a module laid by hand at (x, y), its seed as the form's: the entity, as the world lays one (a glyph, so it is drawn). */
window.T728.place = (model, seed, x, y) => {
  const k = window.quine;
  const z = k.groundAt(x, y);
  return k.ecs.spawn({ pos: { x, y, z }, glyph: { ch: '▦', color: '#999999' }, body: { r: 1, solid: true }, form: { model, seed, yaw: 0 }, structure: { concept: 'un isolato di palazzine', class: 'structure', size: 'gargantuan', stage: 1 } });
};

/** The attic terraces of a complex (a home's terrace under the top of its building) and its balconies, as the plan says them. */
window.T728.find = (id) => {
  const g = window.T724.geo(id), pl = g.c.plan;
  const attics = pl.terraces.filter((t) => typeof t.owner === 'number' && t.layer < g.c.buildings[t.building].storeys);
  return { seed: g.c.seed, attics, balconies: pl.balconies || [], balconiesOut: g.c.proof.balconiesOut || [], doorsTerrace: pl.doors.filter((d) => d.type === 'terrace') };
};

/** The box of a balcony's slab in the world (inside its railing), at the floor of its storey. */
window.T728.slab = (geo, b) => {
  const D = [[1, 0], [0, 1], [-1, 0], [0, -1]][b.d];
  const bay = geo.bay, cx = (b.at[0] + 0.5) * bay, cy = (b.at[1] + 0.5) * bay;
  // One tile out of the wall, across the bay less its margins.
  const out = (bay / 2) + 0.5, half = bay / 2 - 0.3;
  const m = geo.world(cx + D[0] * out, cy + D[1] * out);
  const a = geo.world(cx + D[0] * out - (D[1] ? half : 0.35), cy + D[1] * out - (D[0] ? half : 0.35));
  const c = geo.world(cx + D[0] * out + (D[1] ? half : 0.35), cy + D[1] * out + (D[0] ? half : 0.35));
  return { cx: m.x, cy: m.y, x0: Math.min(a.x, c.x), y0: Math.min(a.y, c.y), x1: Math.max(a.x, c.x), y1: Math.max(a.y, c.y), z: geo.ground + b.at[2] * geo.storey };
};

/**
 * From the room behind (the bay `from` of the plan) out onto a place (`goal(x, y, z)`): the wanderer stands in the room, the kernel's
 * collision finds the way, the kernel's step walks it. Started now, read with `T728.got(name)`.
 */
window.T728.out = (name, id, from, goal) => {
  const T = window.T724, g = T.geo(id);
  const st = T.standIn(g, from);
  if (!st) return 'nessun posto libero nella stanza';
  T.go(st.x, st.y, st.z);
  const box = [g.x0 - 3.5, g.y0 - 3.5, g.x1 + 3.5, g.y1 + 3.5];
  const j = (window.T728.jobs[name] = { done: false });
  (async () => {
    const w = await T.bfs(st, box, { step: 1 / 16, goal: (c) => goal(c.x, c.y, c.z) });
    const walked = w.found ? await T.walk(w.path) : null;
    Object.assign(j, { done: true, value: { from: st, found: w.found, steps: w.path.length, seen: w.seen, walked, at: { ...window.quine.wandererPos() } } });
  })().catch((e) => Object.assign(j, { done: true, error: String(e && e.stack ? e.stack : e) }));
  return 'started ' + name;
};
window.T728.got = (name) => {
  const j = window.T728.jobs[name];
  return !j ? 'no job' : !j.done ? 'running' : j.error ? { error: j.error } : j.value;
};
