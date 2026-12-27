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
