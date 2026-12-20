// Helpers for the browser check of the precincts (T742): load with a <script src> or paste in the console of the game.
// window.T742.bound()            the precincts bound in this world (world/precincts.json)
// window.T742.keep()             keeps the wanderer fed and watered (a long session kills them, and «Sei morto» stops the world)
// window.T742.day()              always the light of noon
// window.T742.go(x, y)           the wanderer at the world tile (x, y): the carpet stopped, its offset moved
// window.T742.center(id)         the world point of the middle of a bound precinct
// window.T742.race(at)           the time of the world `at` seconds into a race of the hippodrome (default 8)
// window.T742.horses()           where the runners of the services are
// window.T742.places(id)         the letter of each place of a precinct and what stands on its lot
(() => {
  const k = () => window.quine;
  const S = () => k().config.chunkSize;
  const T = {
    bound: () => k().precinctsBound(),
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
    day() {
      k().daylight = () => 1;
      return 'ok';
    },
    go(x, y) {
      const c = k().carpet();
      c.active = false;
      const p = k().wandererPos();
      Object.assign(p, { x: 0, y: 0 });
      Object.assign(c, { ox: x - p.x, oy: y - p.y });
      return { x, y };
    },
    center(id) {
      const b = T.bound().find((x) => x.id === id);
      return b ? { x: (b.x + b.w / 2) * S(), y: (b.y + b.h / 2) * S() } : undefined;
    },
    race(at = 8) {
      const v = k().precinctVoices().find((x) => x.service);
      const every = v?.service?.every ?? 120;
      k().time = Math.floor(k().time / every) * every + every + at;
      return k().time;
    },
    horses() {
      return k().ecs.query('service').map((e) => ({ id: e, pos: { ...k().ecs.get(e, 'pos') }, yaw: k().ecs.get(e, 'form')?.yaw, activity: k().ecs.get(e, 'activity') }));
    },
    /** The complex of a massing loaded in the world: its entity, its form, its position. */
    complex(massing = 'galleria') {
      const sid = k().ecs.query('structure', 'form').find((e) => String(k().ecs.get(e, 'form').model).includes(`-${massing}`));
      if (sid === undefined) return undefined;
      const fc = k().ecs.get(sid, 'form');
      const f = k().forms.ready(fc.model, fc.seed, fc.tint, fc.stratum);
      return { sid, fc, f, pos: { ...k().ecs.get(sid, 'pos') } };
    },
    /** The world points of the middles of the bays of the units of a kind (its id) on a storey of a complex, turned as it stands. */
    unitPoints(type, storey = 0, massing = 'galleria') {
      const c = T.complex(massing);
      const plan = c?.f?.result?.complex?.plan;
      if (!plan) return [];
      const g = c.f.result.grid, vpt = c.f.vpt, yaw = c.fc.yaw;
      const cs = Math.cos(yaw), sn = Math.sin(yaw);
      const out = [];
      plan.units.forEach((u, n) => {
        if (u.type !== type || u.storey !== storey) return;
        for (const b of u.bays) {
          if (b[2] !== storey) continue;
          const lx = (b[0] * 32 + 16 - g.X / 2) / vpt, lz = (b[1] * 32 + 16 - g.Y / 2) / vpt;
          out.push({ unit: n, x: c.pos.x + lx * cs + lz * sn, y: c.pos.y - lx * sn + lz * cs });
        }
      });
      return out;
    },
    places(id) {
      const b = T.bound().find((x) => x.id === id);
      if (!b) return [];
      const out = [];
      for (let j = 0; j < b.h; j++)
        for (let i = 0; i < b.w; i++) {
          const ch = k().chunks.get(`${b.x + i},${b.y + j}`);
          out.push({ at: [b.x + i, b.y + j], part: ch?.plan?.precinct?.part, structures: ch?.plan?.structures, block: ch?.plan?.block, lot: ch?.blockLot });
        }
      return out;
    },
  };
  window.T742 = T;
})();
