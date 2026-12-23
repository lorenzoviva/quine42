// Helpers for the browser check of the delves (T736): copy in dist/ and load with a <script src> (the CSP of the page forbids eval).
// window.T736.bound()          the delves bound in this world (world/delves.json), with where their mouths are
// window.T736.keep()           keeps the wanderer fed and watered (a long session kills them, and «Sei morto» stops the world)
// window.T736.day()            always the light of noon (the drawing only: nothing is saved)
// window.T736.floors(x, y)     the floors (levels) a body stands on at a world tile: the bores of every layer, a pit; on the tile before a mouth its ground
// window.T736.mouth(i)         the tile before the mouth of the i-th delve, and its ground (levels)
// window.T736.go(x, y, f)      the wanderer at a world tile, its feet on the floor `f` (levels): the carpet stopped, its offset moved
// window.T736.way(goal, from)  the way from a tile and floor (default the mouth) to the first that `goal(x, y, f)` says, within a step
// window.T736.walk(way, n)     the wanderer along a way with the kernel's steps (stepWanderer), n tiles at most: where it stopped
// window.T736.where()          the tile, the feet (levels), the depth under the ground
// window.T736.bottom(i)        the tile of the bottom floor of the i-th delve farthest from its mouth, and the way there
(() => {
  const k = () => window.quine;
  const S = () => k().config.chunkSize;
  const LEVEL = 0.25;
  const NEAR = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  const T = {
    bound: () =>
      k()
        .delvesBound()
        .map((b) => ({ id: b.id, x: b.x, y: b.y, w: b.w, h: b.h, region: b.region, floors: Object.values(b.marks)[0]?.f, mouth: Object.entries(b.marks).find(([, m]) => m.o)?.[0] })),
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
    under(x, y) {
      const ch = k().chunks.get(`${Math.floor(x / S())},${Math.floor(y / S())}`);
      return ch?.under ? { ch, u: ch.under, i: (y - ch.cy * S()) * S() + (x - ch.cx * S()) } : undefined;
    },
    floors(x, y) {
      const at = T.under(x, y);
      if (!at) return [];
      const { u, i } = at;
      const out = [];
      if (u.upper[i] !== -32768) out.push(u.upper[i]);
      if (u.lower[i] !== -32768) out.push(u.lower[i]);
      for (const l of u.more ?? []) if (l.level[i] !== -32768) out.push(l.level[i]);
      if (u.pits[i] !== undefined) out.push(u.pits[i]);
      else if (u.mouths.includes(i)) out.push(Math.round(k().groundAt(x + 0.5, y + 0.5) / LEVEL));
      return out;
    },
    mouth(n = 0) {
      const b = k().delvesBound()[n];
      for (const [key, m] of Object.entries(b.marks)) {
        if (!m.o) continue;
        const [cx, cy] = key.split(',').map(Number);
        for (const i of m.o) {
          const x = cx * S() + (i % S()), y = cy * S() + Math.floor(i / S());
          const at = T.under(x, y);
          if (!at || at.u.pits[i] !== undefined) continue;
          const g = Math.round(k().groundAt(x + 0.5, y + 0.5) / LEVEL);
          for (const [dx, dy] of NEAR) {
            const n2 = T.under(x + dx, y + dy);
            if (n2 && n2.ch === at.ch && n2.u.pits[n2.i] !== undefined && g - n2.u.pits[n2.i] <= 2 && g >= n2.u.pits[n2.i]) return [x, y, g];
          }
        }
      }
      return undefined;
    },
    go(x, y, f) {
      const c = k().carpet();
      c.active = false;
      const p = k().wandererPos();
      Object.assign(c, { ox: x + 0.5 - p.x, oy: y + 0.5 - p.y });
      p.z = k().floorAt(x + 0.5, y + 0.5, f * LEVEL);
      return T.where();
    },
    way(goal, from) {
      const start = from ?? T.mouth();
      const key = (p) => p.join(',');
      const prev = new Map([[key(start), null]]);
      const queue = [start];
      for (let q = 0; q < queue.length && q < 60000; q++) {
        const at = queue[q];
        if (goal(...at) && q > 0) {
          const path = [];
          for (let p = at; p; p = prev.get(key(p))) path.push(p);
          return path.reverse();
        }
        for (const [dx, dy] of NEAR)
          for (const f of T.floors(at[0] + dx, at[1] + dy)) {
            const next = [at[0] + dx, at[1] + dy, f];
            if (Math.abs(f - at[2]) > 2 || prev.has(key(next))) continue;
            prev.set(key(next), at);
            queue.push(next);
          }
      }
      return undefined;
    },
    walk(way, n = Infinity) {
      const id = k().wanderer().id;
      let done = 0;
      if (Math.hypot(way[0][0] + 0.5 - k().wandererCarpet().x, way[0][1] + 0.5 - k().wandererCarpet().y) > 0.5) T.go(...way[0]);
      for (const [x, y] of way.slice(1)) {
        if (done >= n) break;
        for (let s = 0; s < 40; s++) {
          const c = k().wandererCarpet();
          if (Math.hypot(x + 0.5 - c.x, y + 0.5 - c.y) < 0.05) break;
          k().stepWanderer(id, { x: x + 0.5, y: y + 0.5 }, 0.1);
        }
        const c = k().wandererCarpet();
        if (Math.hypot(x + 0.5 - c.x, y + 0.5 - c.y) > 0.3) return { stopped: [x, y], at: T.where() };
        done++;
      }
      return { walked: done, at: T.where() };
    },
    where() {
      const c = k().wandererCarpet();
      return { x: +c.x.toFixed(2), y: +c.y.toFixed(2), feet: +((k().wandererPos().z ?? 0) / LEVEL).toFixed(2), depth: k().underground()?.depth };
    },
    bottom(n = 0) {
      const b = k().delvesBound()[n];
      const floors = Object.values(b.marks)[0].f;
      const last = floors[floors.length - 1];
      // The way to the bottom floor, then on along it as far as it goes.
      let best;
      const start = T.mouth(n);
      const key = (p) => p.join(',');
      const prev = new Map([[key(start), null]]);
      const queue = [start];
      for (let q = 0; q < queue.length && q < 60000; q++) {
        const at = queue[q];
        if (at[2] === last) best = at;
        for (const [dx, dy] of NEAR)
          for (const f of T.floors(at[0] + dx, at[1] + dy)) {
            const next = [at[0] + dx, at[1] + dy, f];
            if (Math.abs(f - at[2]) > 2 || prev.has(key(next))) continue;
            prev.set(key(next), at);
            queue.push(next);
          }
      }
      if (!best) return undefined;
      const path = [];
      for (let p = best; p; p = prev.get(key(p))) path.push(p);
      return path.reverse();
    },
  };
  window.T736 = T;
})();
