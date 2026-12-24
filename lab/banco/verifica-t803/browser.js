// T803: helpers for the console of the page (README.md): the people of the world with what they wear, the forks one sees, the runners of the hippodrome,
// in the tab of who plays alone, of the master and of a player. Loaded with <script src="/lab/banco/verifica-t803/browser.js"> from the development server.
(() => {
  const thin = () => window.session ?? (window.rune?.session ? window.rune : undefined);
  const k = () => thin()?.k ?? window.quine ?? window.rune;
  const e = (id, c) => k().ecs.get(id, c);
  const r2 = (n) => Math.round(n * 100) / 100;
  const T = {
    k,
    /** The wanderer never starves, the light is that of noon (only drawn). */
    keep() {
      clearInterval(T.keeper);
      T.keeper = setInterval(() => {
        for (const id of k().ecs.query('needs')) for (const f of ['hunger', 'thirst', 'energy', 'health', 'oxygen']) if (typeof e(id, 'needs')[f] === 'number') e(id, 'needs')[f] = 100;
      }, 2000);
      k().daylight = () => 1;
      return 'ok';
    },
    /** The wanderer at a tile of the world, the carpet stopped (alone). */
    go(x, y) {
      const c = k().carpet(), p = k().wandererPos();
      c.active = false;
      Object.assign(p, { x: 0, y: 0 });
      Object.assign(c, { ox: x, oy: y });
      return { x, y };
    },
    /** Everybody in the world who has an identity: trade, garments on, what they are doing. */
    people: () =>
      k().ecs.query('identity', 'pos').map((id) => {
        const who = e(id, 'identity'), inv = e(id, 'inventory');
        return {
          id, name: who.name, job: who.job, at: [r2(e(id, 'pos').x), r2(e(id, 'pos').y)],
          worn: Object.fromEntries(Object.entries(inv?.worn ?? {}).map(([z, i]) => [z, typeof i === 'number' ? inv.slots[i]?.item : i])),
          on: e(id, 'worn') ?? e(id, 'dressed'), job_: e(id, 'job'), work: e(id, 'work'), act: e(id, 'activity')?.kind,
        };
      }),
    runners: () =>
      k().ecs.query('module', 'pos').filter((id) => e(id, 'module').id === 'npc.cavallo').map((id) => {
        const p = e(id, 'pos'), t = e(id, 'track_runner');
        const tile = k().tileAt?.(Math.floor(p.x), Math.floor(p.y));
        return { id, x: r2(p.x), y: r2(p.y), yaw: r2(e(id, 'form')?.yaw ?? NaN), tint: e(id, 'form')?.tint, act: e(id, 'activity')?.kind, run: t?.running, more: t?.more_laps, lane: t && r2(t.lane), speed: t && r2(t.speed), tile: tile?.id ?? tile?.name ?? tile };
      }),
    /** Samples the runners once a frame for `s` seconds: into T.log. */
    record(s = 10) {
      const log = (T.log = []), t0 = performance.now();
      const step = () => {
        const t = performance.now();
        log.push({ t: Date.now(), w: k().time, r: T.runners().map((h) => [h.id, h.x, h.y, h.yaw, h.act]) });
        if (t - t0 < s * 1000) requestAnimationFrame(step);
        else T.done = true;
      };
      T.done = false;
      step();
      return 'recording';
    },
    /** From T.log: per runner the path, the longest step in a frame against its time, the worst angle between the heading and the move. */
    judge() {
      const out = {};
      for (let i = 1; i < T.log.length; i++) {
        const a = T.log[i - 1], b = T.log[i], dt = (b.t - a.t) / 1000;
        for (const [id, x, y, yaw, act] of b.r) {
          const p = a.r.find((q) => q[0] === id);
          const o = (out[id] ??= { frames: 0, path: 0, maxStep: 0, maxSpeed: 0, worstAngle: 0, still: 0, acts: {} });
          o.acts[act] = (o.acts[act] ?? 0) + 1;
          if (!p) continue;
          const d = Math.hypot(x - p[1], y - p[2]);
          o.frames++; o.path = r2(o.path + d); o.maxStep = Math.max(o.maxStep, r2(d));
          if (dt > 0.005) o.maxSpeed = Math.max(o.maxSpeed, r2(d / dt));
          if (d < 0.001) o.still++;
          if (d > 0.05) {
            const w = Math.atan2(x - p[1], y - p[2]);
            let g = Math.abs(w - yaw) % (2 * Math.PI);
            if (g > Math.PI) g = 2 * Math.PI - g;
            o.worstAngle = Math.max(o.worstAngle, r2(g));
          }
        }
      }
      const gaps = T.log.slice(1).map((b, i) => b.t - T.log[i].t);
      return { samples: T.log.length, seconds: (T.log.at(-1).t - T.log[0].t) / 1000, maxGapMs: Math.max(...gaps), out };
    },
    /** Goes to every place in the list and writes down who is there and what they wear, against a recording of societa-registra.ts (its url): T.toured. */
    async tour(places, url, wait = 9000) {
      const name = Object.keys((T.rec = await (await fetch(url)).json()).universes)[0];
      const want = new Map(T.rec.universes[name].outfits.map((o) => [o.name, o]));
      T.toured = { met: {}, wrong: [], done: false };
      for (const [cx, cy] of places) {
        T.go(cx * 18 + 9, cy * 18 + 9);
        await new Promise((r) => setTimeout(r, wait));
        for (const p of T.people()) {
          const w = want.get(p.name), norm = (o) => JSON.stringify(Object.entries(o ?? {}).sort());
          if (!w && !Object.keys(p.worn).length) continue;
          T.toured.met[p.name] = { job: p.job, worn: p.worn, at: p.at, same: !!w && norm(w.outfit) === norm(p.worn) };
          if (!w || norm(w.outfit) !== norm(p.worn)) T.toured.wrong.push([p.name, p.job, p.worn, w?.outfit]);
        }
      }
      T.toured.done = true;
    },
    faults: () => [...(k().faults?.list?.() ?? k().faults?.all?.() ?? [])].map((f) => [f.key, f.message]),
  };
  window.T803 = T;
})();
