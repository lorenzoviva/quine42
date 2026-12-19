// The console helpers of T725 (the openings from the pool of the library, in the browser), over those of T724 (console.js, loaded first):
// what the doors of a complex wear (`ComplexInfo.plan.doors[].opening`) and going before one of them, from outside or from the room.

window.T725 = {};

/** The doors of a complex counted: by type, by voice, why the bare ones are bare; `openings` as the form says them. */
window.T725.doors = (id) => {
  const g = window.T724.geo(id), p = g.c.plan;
  const by = {}, voices = {}, bare = {};
  for (const d of p.doors) {
    by[d.type] = (by[d.type] || 0) + 1;
    if (d.opening && d.opening.model) voices[d.opening.model] = (voices[d.opening.model] || 0) + 1;
    else bare[`${d.type}:${d.opening ? d.opening.bare : '-'}`] = (bare[`${d.type}:${d.opening ? d.opening.bare : '-'}`] || 0) + 1;
  }
  return { model: g.f.model, doors: p.doors.length, by, voices, bare, openings: g.c.openings };
};

/**
 * Before the n-th door of a type (in the plan's order, among those that wear a leaf unless `any`): `out` tiles beyond its wall from the bay
 * the plan says it of (negative, into that bay), along it by `side` tiles. The wanderer stands there, the carpet stopped.
 */
window.T725.toDoor = (id, type, n = 0, out = 1.2, side = 0, any = false) => {
  const T = window.T724, g = T.geo(id), p = g.c.plan;
  const list = p.doors.filter((d) => d.type === type && (any || (d.opening && d.opening.model)));
  const d = list[n];
  if (!d) return `nessuna porta ${type} n. ${n} (ce ne sono ${list.length})`;
  const D = [[1, 0], [0, 1], [-1, 0], [0, -1]][d.d];
  const along = (d.off === 'lo' ? -0.5 : d.off === 'hi' ? 0.5 : 0) * (g.bay / 2) + side;
  const lx = (d.at[0] + 0.5) * g.bay + D[0] * (g.bay / 2 + out) + (D[0] ? 0 : along);
  const ly = (d.at[1] + 0.5) * g.bay + D[1] * (g.bay / 2 + out) + (D[1] ? 0 : along);
  const m = g.world(lx, ly);
  return { door: d, went: T.go(m.x, m.y, g.ground + d.at[2] * g.storey) };
};
