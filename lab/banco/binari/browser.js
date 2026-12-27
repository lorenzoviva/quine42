// Helpers for the browser check of T828: copy in dist/ and load with a <script src> (the CSP of the page forbids eval).
// T828.keep()             keeps the wanderer fed and watered, in the light of noon
// T828.go(x, y)           the wanderer at a point of the world, on the ground, the carpet stopped
// T828.down(x, y)         the same on the floor of the lowest gallery of the nets under that tile
// T828.look(yaw, d, p)    the camera: quarters turned, how far, how steep (god mode keeps it there)
// T828.runs()             the runs of the lines near: where their cars are, on which level
// T828.film(id, s)        for `s` seconds, a frame at a time, where a car is and how high: into T828.log
(() => {
  const k = () => window.quine;
  const r2 = (v) => (v === undefined ? undefined : Math.round(v * 100) / 100);
  const put = (x, y, z) => {
    const c = k().carpet(), p = k().wandererPos();
    c.active = false;
    Object.assign(p, { x: 0, y: 0 });
    Object.assign(c, { ox: x, oy: y });
    if (z === undefined) delete p.z;
    else p.z = z;
    return [x, y, z];
  };
  const T = {
    async ready() {
      for (let i = 0; i < 70 && !window.quine?.corona; i++) await new Promise((r) => setTimeout(r, 500));
      return !!window.quine?.corona;
    },
    keep(day = 1) {
      clearInterval(T.keeper);
      T.keeper = setInterval(() => {
        for (const e of k().ecs.query('needs')) {
          const n = k().ecs.get(e, 'needs');
          for (const key of ['hunger', 'thirst', 'energy', 'health', 'mana', 'oxygen']) if (typeof n[key] === 'number') n[key] = 100;
        }
      }, 1000);
      if (day !== undefined) k().daylight = () => day;
      return 'ok';
    },
    go: (x, y) => put(x, y),
    down(x, y) {
      const lv = k().boreAt(Math.floor(x), Math.floor(y), k().groundAt(x, y) - 1.6) ?? k().boreAt(Math.floor(x), Math.floor(y), k().groundAt(x, y));
      return lv === undefined ? 'no bore' : put(x, y, lv * 0.25);
    },
    look(yaw = 0, d = 15, pitch) {
      const v = window.view;
      v.godMode = true;
      v.yawGoal = v.yaw = (yaw * Math.PI) / 2;
      v.distance = d;
      if (pitch !== undefined) v.pitch = pitch;
      v.fitView?.();
      return [v.yaw, v.distance, v.pitch];
    },
    runs: () =>
      k().runsSeen().map((r) => ({
        key: r.key, s: r2(r.now.s), v: r2(r.now.speed), stand: r.now.standing,
        cars: r.cars.map((id) => id && [id, r2(k().ecs.get(id, 'pos').x), r2(k().ecs.get(id, 'pos').y), r2(k().ecs.get(id, 'pos').z)]),
        stops: r.stops.map((s) => [r2(s.x), r2(s.y), Math.round(s.wait)]),
      })),
    film(id, s = 20) {
      const log = (T.log = []), t0 = performance.now();
      const step = () => {
        const p = k().ecs.get(id, 'pos'), o = window.view?.entities?.views?.get(id)?.root?.position?.y;
        if (p) log.push([r2((performance.now() - t0) / 1000), r2(p.x), r2(p.y), r2(p.z), r2(o)]);
        if (performance.now() - t0 < s * 1000) requestAnimationFrame(step);
      };
      step();
      return 'ok';
    },
    /** The pieces of track of the places near a point whose levels change, with where. */
    steps(x, y, reach = 30) {
      const out = [];
      for (const p of k().rails().pieces.values())
        for (let i = 1; i < p.levels.length; i++) if (p.levels[i] !== p.levels[i - 1]) {
          const tx = (p.x1 - p.x0) / p.len, ty = (p.y1 - p.y0) / p.len, X = p.x0 + tx * i, Y = p.y0 + ty * i;
          if (Math.hypot(X - x, Y - y) <= reach) out.push([p.id, p.layer, r2(X), r2(Y), p.levels[i - 1], p.levels[i]]);
        }
      return out;
    },
  };
  window.T828 = T;
})();
// T828.at(x, y, ...)       go there and compose the places around; T828.places = what the photos of docs/catture/T828 look at
(() => {
  const T = window.T828;
  T.places = { neapolis: { a: [-18, -36], b: [90, 36], station: [37.5, -5.5], curve: [34.5, -16.5] }, orichalcum: { a: [72, 108] } };
  T.at = async (x, y, r = 1) => {
    T.go(x, y);
    const S = quine.config.chunkSize, cx = Math.floor(x / S), cy = Math.floor(y / S);
    for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) await quine.planAhead(cx + i, cy + j);
    await new Promise((f) => setTimeout(f, 1500));
    return [quine.wandererCarpet().x, quine.wandererCarpet().y, quine.dead];
  };
})();
// T828.pass(key, x, y, d)  films the first car of a run within `d` tiles of a point, a frame at a time: [seconds, x, y, height in the kernel, height
//                          drawn]; at the point itself the world stands still (T828.still(false) and it goes on)
(() => {
  const T = window.T828;
  T.still = (on) => {
    T.tick ??= quine.tick.bind(quine);
    quine.tick = on ? () => {} : T.tick;
    return on;
  };
  T.pass = (key, x, y, d = 6, stop = true) => {
    const log = (T.log = []), t0 = performance.now();
    let near = Infinity, held = false;
    const step = () => {
      const id = quine.runsSeen().find((r) => r.key === key)?.cars[0], p = id && quine.ecs.get(id, 'pos');
      const e = p ? Math.hypot(p.x - x, p.y - y) : Infinity;
      if (e <= d) log.push([(performance.now() - t0) / 1000, p.x, p.y, quine.railHeight(id, p) ?? quine.groundAt(p.x, p.y), window.view.entities.views.get(id)?.root.position.y].map((v) => Math.round(v * 1000) / 1000));
      if (stop && !held && e < 0.6 && e > near) (held = true), T.still(true);
      near = e;
      if (log.length < 5000 && !(log.length && e > d + 4)) requestAnimationFrame(step);
      else T.over = true;
    };
    T.over = false;
    step();
    return 'ok';
  };
})();
// T828.live(minutes)       the world goes on by itself for so many minutes, as fast as it can, still drawn; of everybody: how far they walked, the tiles
//                          they passed over (by terrain), how long they stood with a goal further than a tile and a half away, and where. T828.lived when done
(() => {
  const T = window.T828;
  T.live = (minutes, dt = 1 / 30) => {
    const k = quine, e = (id, c) => k.ecs.get(id, c);
    const by = new Map(), t0 = k.time, wall = performance.now();
    T.lived = undefined;
    T.tick ??= k.tick.bind(k);
    k.tick = () => {};
    let n = 0;
    const total = Math.round((minutes * 60) / dt);
    const look = () => {
      for (const id of k.ecs.query('mind', 'pos')) {
        if (!e(id, 'module')) continue;
        const p = e(id, 'pos'), a = e(id, 'activity'), g = e(id, 'goal');
        const o = by.get(id) ?? by.set(id, { id, name: e(id, 'identity')?.name ?? e(id, 'module').id, x: p.x, y: p.y, path: 0, over: {}, stuck: 0, worst: 0, where: undefined, run: 0 }).get(id);
        const d = Math.hypot(p.x - o.x, p.y - o.y);
        o.path += d;
        const name = k.palette[k.tileAt(Math.floor(p.x), Math.floor(p.y))]?.name ?? '?';
        if (d > 0.01) o.over[name] = (o.over[name] ?? 0) + 1;
        const far = g?.x !== undefined ? Math.hypot(g.x - p.x, g.y - p.y) : 0;
        if (far > 1.5 && d < 0.01 && !a?.still) {
          o.run += 0.5;
          if (o.run > o.worst) (o.worst = o.run), (o.where = [p.x, p.y, g.x, g.y].map((v) => Math.round(v * 10) / 10)), (o.when = Math.round(k.time - t0)), (o.act = a?.kind);
          if (o.run > 5) o.stuck += 0.5;
        } else o.run = 0;
        Object.assign(o, { x: p.x, y: p.y });
      }
    };
    const every = Math.round(0.5 / dt);
    const step = () => {
      const until = performance.now() + (document.hidden ? 900 : (T.slice ?? 60));
      while (n < total && performance.now() < until) {
        T.tick(dt);
        if (++n % every === 0) look();
      }
      T.at_ = n * dt;
      if (n < total && !T.halt) setTimeout(step, 0);
      else {
        k.tick = T.tick;
        T.halt = false;
        T.lived = { world: Math.round(k.time - t0), wall: Math.round((performance.now() - wall) / 1000), dead: k.dead, people: [...by.values()].map((o) => ({ ...o, path: Math.round(o.path), x: Math.round(o.x * 10) / 10, y: Math.round(o.y * 10) / 10 })) };
      }
    };
    step();
    return total;
  };
})();
