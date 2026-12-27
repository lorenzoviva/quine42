// The castle walked in the browser (T837): copy into `dist/` with lab/catena/browser/console.js (as `t724.js`) and load both with a `<script src>` (the page
// allows its own files, not `eval`). Alone, `?skip&offline&universo=<name>`. The walks are the wanderer's own steps (`stepWanderer`: the kernel's collision and
// floors), along a way found with the same collision; nothing is written but where the wanderer is.
//
//   CASTELLO.keep()             fed and watered, or who starves stops the world
//   CASTELLO.go(x, y)           the wanderer and the carpet at a point of the world (the places around are composed as one arrives)
//   CASTELLO.list()             the castles there are, whether their form is ready
//   CASTELLO.stops(id)          the way to walk: outside, gate, court, stair, walls, tower, keep, top, dungeon, chapel, hall, armoury: where each is
//   CASTELLO.walk(id, stop)     started now (a call over 45 s freezes the tab); CASTELLO.got() says how it went
//   CASTELLO.look(distance, pitch, hour)   the camera, the hour of the day (0,13 the morning)
window.CASTELLO = (() => {
  const k = () => window.quine, T = () => window.T724;
  const D = [[1, 0], [0, 1], [-1, 0], [0, -1]];
  let job = { idle: true };
  const keep = () => {
    clearInterval(keep.at);
    keep.at = setInterval(() => {
      for (const e of k().ecs.query('needs')) {
        const n = k().ecs.get(e, 'needs');
        for (const f of ['hunger', 'thirst', 'energy', 'health', 'mana', 'oxygen']) if (typeof n[f] === 'number') n[f] = 100;
      }
    }, 1500);
    return 'ok';
  };
  const go = (x, y) => {
    const c = k().carpet(), p = k().wandererPos();
    c.active = false;
    Object.assign(c, { ox: x, oy: y });
    Object.assign(p, { x: 0, y: 0, z: k().floorAt(x, y, k().groundAt(x, y) + 0.4) });
    return { x, y, z: p.z, place: k().chunkAt(x, y)?.place?.name };
  };
  const list = () => T().list().filter((c) => /castle/.test(c.model));
  /** The bays of the plan with a brick or a tag, as the record says them. */
  const bays = (g, f) => g.c.record.bays.filter(f).map((b) => b.at);
  /** A free place of a bay where a body stands, by its floor (under the ground too). */
  const stand = (g, b, z) => {
    const at = T().bay(g, b), floor = z ?? at.z;
    let best;
    for (let y = at.y0 + 0.2; y < at.y1; y += 0.125)
      for (let x = at.x0 + 0.2; x < at.x1; x += 0.125) {
        const h = k().floorAt(x, y, floor + 0.4);
        if (!Number.isFinite(h) || Math.abs(h - floor) > 0.45 || !k().bodyFree(x, y, 0.22, h)) continue;
        const d = Math.hypot(x - at.cx, y - at.cy);
        if (!best || d < best.d) best = { x, y, z: h, d };
      }
    return best;
  };
  const stops = (id) => {
    const g = T().geo(id), p = g.c.plan, out = {};
    const room = (use, building) => {
      const r = p.rooms.find((q) => q.use === use && (building === undefined || g.c.buildings[p.units[q.unit].building].typology === building));
      return r && r.bays.map((b) => stand(g, b)).find(Boolean);
    };
    out.outside = T().street(g);
    const gate = bays(g, (b) => b.brick === 'portone' && b.at[2] === 0)[0];
    out.gate = gate && stand(g, gate);
    // The court: the yard of the record farthest from the gate that a body stands in.
    const far = (b) => Math.abs(b[0] - gate[0]) + Math.abs(b[1] - gate[1]);
    const yards = bays(g, (b) => b.at[2] === 0 && b.tags.includes('yard') && b.brick !== 'vialetto').sort((a, b) => far(b) - far(a));
    out.court = yards.map((b) => stand(g, b)).find(Boolean);
    const walls = p.terraces.filter((t) => g.c.buildings[t.building].typology === 'castello-cortina').flatMap((t) => t.bays);
    out.walls = walls.sort((a, b) => far(b) - far(a)).map((b) => stand(g, b)).find(Boolean);
    const tops = bays(g, (b) => b.brick === 'chiocciola-cima').sort((a, b) => far(b) - far(a));
    out.tower = tops.map((b) => stand(g, b)).find(Boolean);
    out.gatetower = tops.sort((a, b) => far(a) - far(b)).map((b) => stand(g, b)).find(Boolean);
    const keepOf = g.c.buildings.findIndex((b) => b.typology === 'castello-mastio');
    const high = Math.max(...p.rooms.filter((r) => p.units[r.unit].building === keepOf).map((r) => r.storey));
    out.keep = p.rooms.filter((r) => p.units[r.unit].building === keepOf && r.storey === high).flatMap((r) => r.bays).map((b) => stand(g, b)).find(Boolean);
    out.top = p.terraces.filter((t) => t.building === keepOf).flatMap((t) => t.bays).map((b) => stand(g, b)).find(Boolean);
    // The dungeon: under the keep, a storey down.
    const box = g.c.buildings[keepOf].box;
    for (let y = box[1]; y <= box[3] && !out.dungeon; y++) for (let x = box[0]; x <= box[2] && !out.dungeon; x++) out.dungeon = stand(g, [x, y, 0], g.ground - g.storey);
    out.chapel = room('worship', 'castello-cappella') ?? room('worship');
    out.hall = room('dining-hall', 'castello-sala') ?? room('dining-hall', 'castello-mastio');
    out.armoury = room('armoury');
    out.dormitory = room('dormitory');
    return Object.fromEntries(Object.entries(out).map(([n, s]) => [n, s ? { x: +s.x.toFixed(3), y: +s.y.toFixed(3), z: +s.z.toFixed(2) } : null]));
  };
  /** From where the wanderer stands to a stop, on foot; `cut` stops the walk part of the way (a picture on the stairs). */
  const walk = (id, stop, cut = 1) => {
    const to = typeof stop === 'string' ? stops(id)[stop] : stop;
    if (!to) return 'nessun posto: ' + stop;
    job = { stop, running: true, t0: performance.now() };
    (async () => {
      const g = T().geo(id), at = k().wandererCarpet(), z = k().wandererPos().z;
      const box = [g.x0 - 4, g.y0 - 4, g.x1 + 4, g.y1 + 4];
      const found = await T().bfs({ x: at.x, y: at.y, z }, box, { goal: (q) => Math.hypot(q.x - to.x, q.y - to.y) < 0.2 && Math.abs(q.z - to.z) < 0.5 });
      if (!found.found) return { found: false, seen: found.seen };
      const path = found.path.slice(0, Math.max(2, Math.ceil(found.path.length * cut)));
      const went = await T().walk(path);
      return { found: true, tiles: +(path.length * 0.125).toFixed(1), end: went.end, worst: +went.worst.toFixed(3), to };
    })().then((v) => (job = { stop, done: true, ms: Math.round(performance.now() - job.t0), ...v }), (e) => (job = { stop, done: true, error: String(e.stack || e) }));
    return 'in cammino verso ' + stop;
  };
  const look = (distance, pitch, hour) => {
    const v = window.view;
    v.godMode = true;
    if (distance) v.distance = distance;
    if (pitch) v.pitch = pitch;
    if (hour !== undefined) k().time = k().daySeconds() * hour;
    return { distance: v.distance, pitch: v.pitch, yaw: v.yaw };
  };
  return { keep, go, list, stops, walk, look, got: () => job, D, stand };
})();
