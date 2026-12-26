// Helpers for the browser check of T831: copy in dist/ and load with a <script src> (the CSP of the page forbids eval).
// window.T831.keep()        keeps the wanderer fed and watered; hour(f): the hour of the day as a share of it (0.2 day, 0.7 night), light with it
// window.T831.go(x, y)      the wanderer at a point of the world, the carpet stopped; plan(cx, cy, r): the places around composed
// window.T831.horses()      what the runners do: where they stand, their state; stables(): where the stables are
// window.T831.things(re)    the things of the loaded places whose module matches, where they stand
(() => {
  const k = () => window.quine;
  const S = () => k().config.chunkSize;
  const r2 = (v) => Math.round(v * 100) / 100;
  const T = {
    keep() {
      clearInterval(T.keeper);
      T.keeper = setInterval(() => {
        for (const e of k().ecs.query('needs')) {
          const n = k().ecs.get(e, 'needs');
          for (const key of ['hunger', 'thirst', 'energy', 'health', 'mana', 'oxygen']) if (typeof n[key] === 'number') n[key] = 100;
        }
      }, 2000);
      return 'ok';
    },
    hour(f) {
      // The day begins at the share 0.12 of the clock (`hourNow`): the time that gives the share asked.
      const len = k().hourNow().length;
      const day = Math.floor(k().time / len) + 1;
      k().time = day * len;
      const now = k().hourNow().seconds / len;
      k().time += ((f - now + 1) % 1) * len;
      return k().hourNow();
    },
    go(x, y) {
      const c = k().carpet(), p = k().wandererPos();
      c.active = false;
      Object.assign(c, { ox: x - p.x, oy: y - p.y });
      delete p.z;
      return 'ok';
    },
    async plan(cx, cy, r = 1) {
      for (let y = cy - r; y <= cy + r; y++) for (let x = cx - r; x <= cx + r; x++) await k().planAhead(x, y);
      return 'ok';
    },
    horses: () =>
      k().ecs.query('track_runner', 'pos').map((e) => {
        const p = k().ecs.get(e, 'pos'), t = k().ecs.get(e, 'track_runner');
        return { module: k().ecs.get(e, 'module').id, x: r2(p.x), y: r2(p.y), state: t.state, running: t.running, yaw: r2(k().ecs.get(e, 'form').yaw) };
      }),
    stables: () => k().ecs.query('structure', 'form', 'pos').filter((e) => k().ecs.get(e, 'form').model === 'impianto-scuderia').map((e) => ({ ...k().ecs.get(e, 'pos'), yaw: k().ecs.get(e, 'form').yaw })),
    things: (re) =>
      k().ecs.query('module', 'pos', 'origin').filter((e) => re.test(k().ecs.get(e, 'module').id)).map((e) => {
        const p = k().ecs.get(e, 'pos');
        return { id: e, module: k().ecs.get(e, 'module').id, origin: k().ecs.get(e, 'origin').key, x: r2(p.x), y: r2(p.y), z: p.z === undefined ? undefined : r2(p.z), sign: k().ecs.get(e, 'sign')?.text };
      }),
    place: (cx, cy) => k().chunks.get(`${cx},${cy}`),
    size: S,
  };
  window.T831 = T;
})();
