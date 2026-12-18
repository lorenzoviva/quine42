// The console helpers of T724 (the complexes woven on their plans, in the browser): paste them in the page of the game
// (`?skip&offline&universo=<name>`), after `window.quine` is there. They read the plan the form carries (`ComplexInfo.plan`) and walk
// with the kernel's own collision (`bodyFree`, `floorAt`, what `stepWanderer` uses) on a grid of 1/8 of a tile, as those of T714
// (lab/banco/sottosuolo-t714/console.js). The page forbids `eval` (CSP): paste the whole file, never load it from a string. A call of
// more than 45 s freezes the tab: the long ones are started with `T724.run(name, promise)` and read later with `T724.got(name)`.

window.T724 = { jobs: {} };

/** A long measure: started now, read later. */
window.T724.run = (name, promise) => {
  const j = (window.T724.jobs[name] = { done: false, t0: performance.now() });
  promise.then((v) => Object.assign(j, { done: true, value: v, ms: Math.round(performance.now() - j.t0) }), (e) => Object.assign(j, { done: true, error: String(e && e.stack ? e.stack : e) }));
  return 'started ' + name;
};
window.T724.got = (name) => {
  const j = window.T724.jobs[name];
  return !j ? 'no job' : !j.done ? { running: Math.round((performance.now() - j.t0) / 1000) + ' s', note: j.note } : j.error ? { error: j.error } : { ms: j.ms, value: j.value };
};

/** The complexes the world shows now: entity, model, where, and what their forms say (the plan, the proof), or that they are still woven. */
window.T724.list = () => {
  const k = window.quine, out = [];
  for (const id of k.ecs.query('structure', 'form')) {
    const fc = k.ecs.get(id, 'form'), p = k.ecs.get(id, 'pos');
    if (!/^complex-/.test(String(fc.model))) continue;
    const f = k.forms.get(fc.model, fc.seed, fc.tint, fc.stratum), c = f && f.result && f.result.complex;
    out.push({ id, model: fc.model, at: [Math.round(p.x), Math.round(p.y)], status: f && f.status, ...(c ? { seed: c.seed, late: !!c.late, massing: c.massing, quarter: c.quarter, plan: c.plan ? { units: c.plan.units.length, rooms: c.plan.rooms.length, doors: c.plan.doors.length, made: c.plan.made, problems: c.plan.problems || [] } : null, storeysOut: c.proof.storeysOut ? c.proof.storeysOut.length : null, problems: c.problems || [] } : {}) });
  }
  return out;
};

/**
 * The geometry of a complex: its form, its grid, where its voxels stand in the world. The world lays a complex turned (`form.yaw`, a
 * quarter turn or more): `world` and `local` are the kernel's own transform (`toLocal` of forms.ts, as `interiorPoints` uses it), the
 * local ones in tiles from the grid's corner.
 */
window.T724.geo = (id) => {
  const k = window.quine, fc = k.ecs.get(id, 'form'), p = k.ecs.get(id, 'pos');
  const f = k.forms.get(fc.model, fc.seed, fc.tint, fc.stratum), g = f.result.grid, c = f.result.complex;
  const hx = g.X / f.vpt / 2, hy = g.Y / f.vpt / 2, yaw = fc.yaw || 0, co = Math.cos(yaw), si = Math.sin(yaw);
  // Local tiles from the grid's corner → world, and back.
  const world = (lx, ly) => { const dx = lx - hx, dz = ly - hy; return { x: p.x + dx * co + dz * si, y: p.y - dx * si + dz * co }; };
  const local = (wx, wy) => { const dx = wx - p.x, dz = wy - p.y; return { x: dx * co - dz * si + hx, y: dx * si + dz * co + hy }; };
  const h = Math.max(hx, hy);
  return { id, f, g, c, vpt: f.vpt, base: f.base || 0, yaw, world, local, x0: p.x - h, y0: p.y - h, x1: p.x + h, y1: p.y + h, ground: k.groundAt(p.x, p.y), bay: 32 / f.vpt, storey: c.storey / f.vpt };
};

/** A bay of the plan in the world: its middle, its box and the height of its floor (the ground's, storeys up). */
window.T724.bay = (geo, b) => {
  const m = geo.world((b[0] + 0.5) * geo.bay, (b[1] + 0.5) * geo.bay), h = geo.bay / 2;
  return { x0: m.x - h, y0: m.y - h, x1: m.x + h, y1: m.y + h, cx: m.x, cy: m.y, z: geo.ground + b[2] * geo.storey };
};

/** The bay a place of the world stands in (column and storey), and how far its height is from that storey's floor. */
window.T724.bayOf = (geo, p) => {
  const l = geo.local(p.x, p.y), bz = Math.round((p.z - geo.ground) / geo.storey);
  return { bay: [Math.floor(l.x / geo.bay), Math.floor(l.y / geo.bay), bz], off: p.z - geo.ground - bz * geo.storey };
};

/** What the plan of a complex says, counted: the units by what they are, the rooms by function, the doors by type, the terraces by owner. */
window.T724.plan = (id) => {
  const geo = window.T724.geo(id), pl = geo.c.plan;
  if (!pl) return { plan: null };
  const count = (list, key) => { const o = {}; for (const v of list) { const kk = key(v); o[kk] = (o[kk] || 0) + 1; } return o; };
  const dwell = pl.units.filter((u) => u.kind === 'dwelling' || u.kind === 'house');
  const usesOf = (u) => u.rooms.map((r) => pl.rooms[r].use);
  // The doors of the plan on the boundary of a unit (one side in it, the other out), of the types asked.
  const ways = (u, types) => {
    const set = new Set(u.bays.map((b) => b.join())), D = [[1, 0], [0, 1], [-1, 0], [0, -1]];
    let n = 0;
    for (const d of pl.doors) {
      if (!types.includes(d.type)) continue;
      const a = set.has(d.at.join()), b = set.has([d.at[0] + D[d.d][0], d.at[1] + D[d.d][1], d.at[2]].join());
      if (a !== b) n++;
    }
    return n;
  };
  return {
    massing: geo.c.massing, seed: geo.c.seed, late: !!geo.c.late, storeyVoxels: geo.c.storey,
    buildings: geo.c.buildings.map((b) => b.typology + ':' + b.use + ':' + b.storeys + (b.annex ? ':annesso' : '')),
    units: count(pl.units, (u) => u.kind + (u.type ? '/' + u.type : '')),
    rooms: count(pl.rooms, (r) => r.use), doors: count(pl.doors, (d) => d.type + (d.off ? '.' + d.off : '')),
    terraces: count(pl.terraces, (t) => (typeof t.owner === 'number' ? 'unit' : t.owner)),
    storeys: count(pl.rooms, (r) => 'p' + r.storey),
    dwellings: dwell.length,
    dwellingsWithKitchenBathBed: dwell.filter((u) => { const s = usesOf(u); return (s.includes('kitchen') || s.includes('living')) && s.includes('bathroom') && s.includes('bedroom'); }).length,
    // The door of a home (`front`) on its boundary: one. The doors of its own stair (`stair`: a whole house lives around the stair of its
    // building) and a terrace's at the head of an outdoor stair are not its entrance.
    dwellingsOneDoor: dwell.filter((u) => ways(u, ['front']) === 1).length,
    dwellingsOtherWays: dwell.filter((u) => ways(u, ['main', 'shop', 'garage', 'terrace']) > 0).length,
    made: pl.made, mended: pl.mended, problems: pl.problems || [], small: geo.c.small, proof: { storeysOut: (geo.c.proof.storeysOut || []).length, personOut: (geo.c.proof.personOut || []).length, problems: geo.c.problems || [] },
  };
};

/**
 * A storey of the plan as letters, a bay two letters: the function of its room (`L` living, `K` kitchen, `B` bedroom, `W` bathroom, `s`
 * shop, `f` fitting rooms, `h` hall or gallery, `G` garage, `M` storeroom, `D`/`T` where one sits, `R` a room to let) and its unit (`a`,
 * `b`…); ` ^` a roof nobody reaches, ` T` a common terrace, ` t` a unit's. The rows as the grid's (the world turns it by `form.yaw`).
 */
window.T724.map = (id, storey) => {
  const g = window.T724.geo(id), pl = g.c.plan, X = g.g.X / 32, Y = g.g.Y / 32;
  const L = { shop: 's', fitting: 'f', living: 'L', kitchen: 'K', bedroom: 'B', bathroom: 'W', hall: 'h', garage: 'G', 'dining-hall': 'D', tavern: 'T', saloon: 'T', bar: 'T', storeroom: 'M', 'hotel-room': 'R', entrance: 'e', vending: 'v' };
  const rows = [];
  for (let y = 0; y < Y; y++) rows.push(new Array(X).fill(' .'));
  for (const r of pl.rooms) for (const b of r.bays) if (b[2] === storey) rows[b[1]][b[0]] = (L[r.use] || '?') + String.fromCharCode(97 + (r.unit % 26));
  for (const t of pl.terraces) for (const b of t.bays) if (b[2] === storey && rows[b[1]][b[0]] === ' .') rows[b[1]][b[0]] = t.owner === 'none' ? ' ^' : t.owner === 'common' ? ' T' : ' t';
  return rows.map((r) => r.join('')).join('\n');
};

/**
 * Breadth-first walk with the kernel's collision from `start` inside `box` ([x0, y0, x1, y1], world tiles), never down more than a
 * tile at once; `forbid(x, y, z)` closes places (a door, to see what only it lets in). The places seen stay in `T724.seen`.
 */
window.T724.bfs = async (start, box, opts = {}) => {
  const k = window.quine, step = opts.step || 0.125, r = opts.r || 0.22, maxN = opts.maxN || 2e7, forbid = opts.forbid, goal = opts.goal;
  const key = (x, y, z) => Math.round(x / step) + ',' + Math.round(y / step) + ',' + Math.round(z * 4);
  const z0 = start.z !== undefined ? start.z : k.floorAt(start.x, start.y, k.groundAt(start.x, start.y));
  const s = { x: start.x, y: start.y, z: z0, prev: null };
  const seen = new Map([[key(s.x, s.y, s.z), s]]);
  let q = [s], n = 0, found = null, t = performance.now();
  const D = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];
  while (q.length && !found && n < maxN) {
    const nq = [];
    for (const c of q) {
      for (const [dx, dy] of D) {
        const nx = c.x + dx * step, ny = c.y + dy * step;
        if (nx < box[0] || ny < box[1] || nx > box[2] || ny > box[3]) continue;
        if (!k.bodyFree(nx, ny, r, c.z, { x: c.x, y: c.y })) continue;
        if (dx && dy && (!k.bodyFree(nx, c.y, r, c.z, { x: c.x, y: c.y }) || !k.bodyFree(c.x, ny, r, c.z, { x: c.x, y: c.y }))) continue;
        const nz = k.floorAt(nx, ny, c.z);
        n++;
        if (!Number.isFinite(nz) || c.z - nz > 1.01) continue;
        if (forbid && forbid(nx, ny, nz)) continue;
        const kk = key(nx, ny, nz);
        if (seen.has(kk)) continue;
        const tt = { x: nx, y: ny, z: nz, prev: c };
        seen.set(kk, tt);
        nq.push(tt);
        if (goal && goal(tt)) { found = tt; break; }
      }
      if (found) break;
      if (performance.now() - t > 30) { await new Promise((res) => setTimeout(res, 0)); t = performance.now(); }
    }
    q = nq;
  }
  window.T724.seen = seen;
  const path = [];
  for (let c = found; c; c = c.prev) path.unshift({ x: c.x, y: c.y, z: c.z });
  return { found: !!found, n, seen: seen.size, path };
};

/** A place of the street beside a complex where a body stands: the first free one along its edges, two tiles out. */
window.T724.street = (geo) => {
  const k = window.quine;
  for (let out = 1; out <= 3; out += 0.5)
    for (let t = 0; t <= 1; t += 1 / 32)
      for (const [x, y] of [[geo.x0 + t * (geo.x1 - geo.x0), geo.y0 - out], [geo.x0 + t * (geo.x1 - geo.x0), geo.y1 + out], [geo.x0 - out, geo.y0 + t * (geo.y1 - geo.y0)], [geo.x1 + out, geo.y0 + t * (geo.y1 - geo.y0)]]) {
        const z = k.floorAt(x, y, k.groundAt(x, y) + 0.4);
        if (Number.isFinite(z) && Math.abs(z - k.groundAt(x, y)) < 0.6 && k.bodyFree(x, y, 0.22, z)) return { x, y, z };
      }
  return undefined;
};

/**
 * The walk of a complex from the street, on every storey: for every room of the plan how many of its bays the body stands in (a place
 * seen inside the bay's box, at the height of its storey), the same for the terraces; what is not reached, by storey.
 */
window.T724.reach = async (id, opts = {}) => {
  const T = window.T724, geo = T.geo(id), pl = geo.c.plan;
  const start = opts.start || T.street(geo);
  if (!start) return { error: 'nessun posto libero in strada' };
  const box = [geo.x0 - 3.5, geo.y0 - 3.5, geo.x1 + 3.5, geo.y1 + 3.5];
  const walked = await T.bfs(start, box, opts);
  // The places seen, by bay and storey.
  const inBay = new Map();
  for (const p of T.seen.values()) {
    const at = T.bayOf(geo, p);
    if (Math.abs(at.off) > 0.45) continue;
    const kk = at.bay.join();
    inBay.set(kk, (inBay.get(kk) || 0) + 1);
  }
  // The furniture of every bay (the `fitted` things inside the grid): a bay the walk does not enter with pieces in it is one the
  // furniture closed, not the building (the proof of the form walks the bare building).
  const pieces = new Map();
  for (const e of window.quine.ecs.query('fitted', 'pos')) {
    const p = window.quine.ecs.get(e, 'pos'), l = geo.local(p.x, p.y);
    if (l.x < 0 || l.y < 0 || l.x > geo.g.X / geo.vpt || l.y > geo.g.Y / geo.vpt) continue;
    const kk = T.bayOf(geo, { x: p.x, y: p.y, z: Number.isFinite(p.z) ? p.z : geo.ground }).bay.join();
    pieces.set(kk, (pieces.get(kk) || 0) + 1);
  }
  const byStorey = {}, missing = [];
  pl.rooms.forEach((room, i) => {
    for (const b of room.bays) {
      const s = (byStorey['p' + b[2]] = byStorey['p' + b[2]] || { bays: 0, reached: 0 });
      s.bays++;
      if ((inBay.get(b.join()) || 0) >= 8) s.reached++;
      else missing.push({ room: i, use: room.use, unit: room.unit, bay: b, seen: inBay.get(b.join()) || 0, pieces: pieces.get(b.join()) || 0, roomBays: room.bays.length });
    }
  });
  let terr = 0, terrReached = 0;
  const terrMissing = [];
  for (const t of pl.terraces)
    for (const b of t.bays) {
      terr++;
      // A terrace's floor is the roof of the storey below its layer.
      if ((inBay.get(b.join()) || 0) >= 8) terrReached++;
      else if (t.owner !== 'none') terrMissing.push({ owner: t.owner, bay: b });
    }
  return { start, cells: walked.seen, steps: walked.n, byStorey, missing: missing.slice(0, 12), missingN: missing.length, terraces: { bays: terr, reached: terrReached, ownedMissing: terrMissing.slice(0, 8), ownedMissingN: terrMissing.length } };
};

/** Where a door of the plan stands in the world: the middle of its side of its bay (a door at an end of the side, a quarter in). */
window.T724.door = (geo, d) => {
  const D = [[1, 0], [0, 1], [-1, 0], [0, -1]][d.d];
  const along = d.off === 'lo' ? -0.5 : d.off === 'hi' ? 0.5 : 0;
  const m = geo.world((d.at[0] + 0.5) * geo.bay + D[0] * geo.bay / 2 + (D[0] ? 0 : along), (d.at[1] + 0.5) * geo.bay + D[1] * geo.bay / 2 + (D[1] ? 0 : along));
  return { x: m.x, y: m.y, z: geo.ground + d.at[2] * geo.storey };
};

/** Going there: the carpet stopped and moved, the wanderer at the centre of the circle at the floor's height. */
window.T724.go = (x, y, z) => {
  const k = window.quine, c = k.carpet();
  c.active = false; c.ox = x; c.oy = y;
  const f = z !== undefined ? k.floorAt(x, y, z + 0.4) : k.floorAt(x, y, k.groundAt(x, y) + 0.4);
  Object.assign(k.wandererPos(), { x: 0, y: 0, z: f });
  return { x, y, z: f, free: k.bodyFree(x, y, 0.22, f) };
};

/** For a picture: the panels of the HUD hidden (or back), the camera as far as asked (the god's view lets it go), the hour of the day (0-1). */
window.T724.hud = (on) => {
  for (const id of ['feed', 'handbar', 'topleft', 'helpbtn', 'messages']) {
    const e = document.getElementById(id);
    if (e) e.style.visibility = on ? '' : 'hidden';
  }
};
window.T724.look = (distance, hour) => {
  const v = window.view;
  v.godMode = true;
  if (distance) v.distance = distance;
  if (hour !== undefined) window.quine.time = window.quine.daySeconds() * hour;
  return { distance: v.distance, hour: window.quine.time / window.quine.daySeconds() };
};

/** A free place inside a bay at its storey (the nearest to its middle), or nothing. */
window.T724.standIn = (geo, b) => {
  const k = window.quine, at = window.T724.bay(geo, b);
  let best;
  for (let y = at.y0 + 0.25; y < at.y1; y += 0.125)
    for (let x = at.x0 + 0.25; x < at.x1; x += 0.125) {
      const z = k.floorAt(x, y, at.z + 0.4);
      if (!Number.isFinite(z) || Math.abs(z - at.z) > 0.45 || !k.bodyFree(x, y, 0.22, z)) continue;
      const d = Math.hypot(x - at.cx, y - at.cy);
      if (!best || d < best.d) best = { x, y, z, d };
    }
  return best;
};

/** Into a room of a unit of the plan (its function, its storey): the wanderer on a free place of its first bay that has one. */
window.T724.enter = (id, unit, use, storey) => {
  const T = window.T724, g = T.geo(id), p = g.c.plan;
  const r = p.units[unit].rooms.map((i) => p.rooms[i]).find((x) => x.use === use && (storey === undefined || x.storey === storey));
  if (!r) return 'nessuna stanza';
  let st;
  for (const b of r.bays) {
    st = T.standIn(g, b);
    if (st) break;
  }
  if (!st) return 'nessun posto libero';
  return { room: r, went: T.go(st.x, st.y, st.z) };
};

/**
 * One way in: with the door of a home shut (the places within three quarters of a tile of its `front` door forbidden) the walk from the
 * street must stand in none of its bays. How many places it still stands in, and in which bays.
 */
window.T724.shut = async (id, unit) => {
  const T = window.T724, g = T.geo(id), p = g.c.plan, u = p.units[unit], set = new Set(u.bays.map((b) => b.join())), D = [[1, 0], [0, 1], [-1, 0], [0, -1]];
  const fronts = p.doors.filter((d) => d.type === 'front' && set.has(d.at.join()) !== set.has([d.at[0] + D[d.d][0], d.at[1] + D[d.d][1], d.at[2]].join()));
  const at = fronts.map((d) => T.door(g, d));
  const forbid = (x, y, z) => at.some((w) => Math.abs(z - w.z) < 1 && Math.hypot(x - w.x, y - w.y) < 0.75);
  await T.bfs(T.street(g), [g.x0 - 3.5, g.y0 - 3.5, g.x1 + 3.5, g.y1 + 3.5], { forbid });
  let inside = 0;
  const where = {};
  for (const q of T.seen.values()) {
    const b = T.bayOf(g, q);
    if (Math.abs(b.off) > 0.45 || !set.has(b.bay.join())) continue;
    inside++;
    where[b.bay.join()] = (where[b.bay.join()] || 0) + 1;
  }
  return { unit, fronts: fronts.map((d) => d.at.join('.') + '>' + d.d + (d.off || '')), doorsAt: at, cellsInsideWithDoorShut: inside, where };
};

/** The wanderer walks a path with the kernel's step (`stepWanderer`); `worst` is how far it ever stayed from it. */
window.T724.walk = async (path, sub = 1 / 16) => {
  const k = window.quine, id = k.wanderer().id;
  let worst = 0, t = performance.now();
  for (const p of path) {
    for (let i = 0; i < 20; i++) {
      const at = k.stepWanderer(id, p, sub);
      if (Math.hypot(at.x - p.x, at.y - p.y) < 1e-3) break;
    }
    const c = k.wandererCarpet();
    worst = Math.max(worst, Math.hypot(c.x - p.x, c.y - p.y));
    if (performance.now() - t > 30) { await new Promise((res) => setTimeout(res, 0)); t = performance.now(); }
  }
  const c = k.wandererCarpet();
  return { end: { x: c.x, y: c.y, z: k.wandererPos().z }, worst };
};

/** The furniture of a complex by storey (the `fitted` things of the entity), and the rooms of the plan that hold at least one piece. */
window.T724.furniture = (id) => {
  const k = window.quine, geo = window.T724.geo(id), pl = geo.c.plan, per = {}, inRoom = new Map();
  let n = 0;
  for (const e of k.ecs.query('fitted', 'pos')) {
    const ft = k.ecs.get(e, 'fitted'), p = k.ecs.get(e, 'pos');
    // `fitted.of` is the key of the building in its place, not the entity: the pieces of this complex are those inside its grid.
    const l = geo.local(p.x, p.y);
    if (l.x < 0 || l.y < 0 || l.x > geo.g.X / geo.vpt || l.y > geo.g.Y / geo.vpt) continue;
    n++;
    const at = window.T724.bayOf(geo, { x: p.x, y: p.y, z: Number.isFinite(p.z) ? p.z : geo.ground }).bay;
    per['p' + at[2]] = (per['p' + at[2]] || 0) + 1;
    inRoom.set(at.join(), (inRoom.get(at.join()) || 0) + 1);
  }
  const rooms = { withUse: 0, furnished: 0, bare: {} };
  for (const room of pl ? pl.rooms : []) {
    if (['hall', 'gallery', 'entrance'].includes(room.use)) continue;
    rooms.withUse++;
    if (room.bays.some((b) => inRoom.get(b.join()))) rooms.furnished++;
    else rooms.bare[room.use] = (rooms.bare[room.use] || 0) + 1;
  }
  return { pieces: n, byStorey: per, rooms };
};
