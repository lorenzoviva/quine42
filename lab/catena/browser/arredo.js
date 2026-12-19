// The console helpers of T727 (C5: the furniture by unit, the zones, the households in the homes, the vehicle in the garage), to load after
// those of T724 (`console.js`, `window.T724`) with a `<script src>`: what each room of a complex holds by its function, the zones of its plan,
// where the household of a place lives, the vehicles parked in the garages.

window.T727 = {};

/** The pieces of a complex by the function of the room they stand in (the plan's), by name; and the zones of its plan. */
window.T727.rooms = (id) => {
  const k = window.quine, T = window.T724, geo = T.geo(id), pl = geo.c.plan, use = new Map(), out = {};
  pl.rooms.forEach((r) => r.bays.forEach((b) => use.set(b.join(), r.use)));
  for (const e of k.ecs.query('fitted', 'pos')) {
    const ft = k.ecs.get(e, 'fitted'), p = k.ecs.get(e, 'pos'), l = geo.local(p.x, p.y);
    if (l.x < 0 || l.y < 0 || l.x > geo.g.X / geo.vpt || l.y > geo.g.Y / geo.vpt) continue;
    const at = T.bayOf(geo, { x: p.x, y: p.y, z: Number.isFinite(p.z) ? p.z : geo.ground }).bay;
    const u = use.get(at.join()) || (at[2] < 0 ? 'cantina' : '?');
    (out[u] ??= {})[ft.name] = (out[u][ft.name] || 0) + 1;
  }
  const rooms = {};
  for (const r of pl.rooms) rooms[r.use] = (rooms[r.use] || 0) + 1;
  return { rooms, pieces: out, zones: (pl.zones || []).map((z) => z.zone + '@' + z.bay.join(',') + ':' + z.d) };
};

/** The first room of a function in a complex (its unit, its storey), with a piece in it if one has. */
window.T727.find = (id, use, withPiece) => {
  const T = window.T724, geo = T.geo(id), pl = geo.c.plan, k = window.quine;
  const held = new Set();
  for (const e of k.ecs.query('fitted', 'pos')) {
    const p = k.ecs.get(e, 'pos'), l = geo.local(p.x, p.y);
    if (l.x < 0 || l.y < 0 || l.x > geo.g.X / geo.vpt || l.y > geo.g.Y / geo.vpt) continue;
    held.add(T.bayOf(geo, { x: p.x, y: p.y, z: Number.isFinite(p.z) ? p.z : geo.ground }).bay.join());
  }
  const list = pl.rooms.map((r, i) => ({ r, i })).filter(({ r }) => r.use === use && (!withPiece || r.bays.some((b) => held.has(b.join()))));
  return list.map(({ r, i }) => ({ room: i, unit: r.unit, storey: r.storey, bays: r.bays }));
};

/** Where the people of the places of a complex go home: the household's dwelling (`homePoints`), and who of them stands in it now. */
window.T727.homes = () => {
  const k = window.quine, out = [];
  for (const e of k.ecs.query('mind', 'pos', 'chunk')) {
    const key = k.ecs.get(e, 'chunk').key, [cx, cy] = key.split(',').map(Number);
    const pts = k.homePoints({ cx, cy, key });
    if (!pts) continue;
    const p = k.ecs.get(e, 'pos'), near = Math.min(...pts.map((q) => Math.hypot(q.x - p.x, q.y - p.y)));
    out.push({ id: e, key, name: (k.ecs.get(e, 'identity') || {}).name || k.ecs.get(e, 'module')?.id, points: pts.length, home: pts[0], near: Math.round(near * 10) / 10 });
  }
  return out;
};

/** The vehicles parked in the garages of the complexes (`<building>#garage<unit>`). */
window.T727.garages = () => {
  const k = window.quine;
  return k.ecs.query('vehicle', 'origin').filter((e) => /#garage\d+$/.test(k.ecs.get(e, 'origin').key)).map((e) => ({ id: e, origin: k.ecs.get(e, 'origin').key, module: k.ecs.get(e, 'module')?.id, pos: k.ecs.get(e, 'pos') }));
};
