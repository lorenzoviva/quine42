// T807: helpers for the console of the page (README.md), over those of T803 (/lab/banco/verifica-t803/browser.js, loaded first): who walks, who works, who is
// indoors, one of them kept in view, their path recorded a frame at a time. From the development server:
//   <script src="/lab/banco/verifica-t803/browser.js">, then <script src="/lab/banco/gente-cammina/browser.js">
(() => {
  const T = window.T803, k = T.k, e = (id, c) => k().ecs.get(id, c), r2 = (n) => Math.round(n * 100) / 100;
  const G = {
    /** Everybody known: where, what they do, where they go, whether something stops their body where it is. */
    who: () =>
      k().ecs.query('mind', 'pos').filter((id) => e(id, 'module')).map((id) => {
        const p = e(id, 'pos'), a = e(id, 'activity'), g = e(id, 'goal'), b = e(id, 'body');
        return { id, name: e(id, 'identity')?.name ?? e(id, 'module').id, job: e(id, 'identity')?.job, at: [r2(p.x), r2(p.y), r2(p.z ?? k().groundAt(p.x, p.y))], act: a && `${a.kind}${a.still ? ' still' : ''}`, goal: g?.x !== undefined ? [r2(g.x), r2(g.y)] : undefined, solid: b?.solid, r: b?.r, stopped: !k().free(p.x, p.y, Math.min(0.15, b?.r ?? 0.15), p.z), says: k().bubbles.get(id)?.text };
      }),
    /** The wanderer beside someone, and there every half second (alone): the carpet stopped, the camera on them. */
    follow(name, dx = 0, dy = 2.2) {
      clearInterval(G.following);
      const step = () => {
        const id = k().ecs.query('mind', 'pos').find((i) => (e(i, 'identity')?.name ?? '').includes(name));
        if (id === undefined) return;
        const p = e(id, 'pos'), c = k().wandererCarpet();
        if (Math.hypot(p.x + dx - c.x, p.y + dy - c.y) > 1.5) T.go(p.x + dx, p.y + dy);
      };
      step();
      G.following = setInterval(step, 500);
    },
    stop() {
      clearInterval(G.following);
    },
    /** The clock of the world to a phase of the day of today (`dayPhase`: morning 0, day 0.12, evening 0.42, night 0.58). */
    phase(when) {
      const day = k().daySeconds?.() ?? 600, n = Math.floor(k().time / day + 0.12) + 1;
      k().time = (n + { morning: 0, day: 0.12, evening: 0.42, night: 0.58 }[when] - 0.12) * day + 1;
      return k().time;
    },
    /** Everybody, once a frame for `s` seconds: into G.log ([t, [[id, x, y, still, yaw]…]]). */
    record(s = 60) {
      const log = (G.log = []), t0 = performance.now();
      G.done = false;
      const step = () => {
        log.push([Date.now(), k().ecs.query('mind', 'pos').filter((id) => e(id, 'module')).map((id) => [id, e(id, 'pos').x, e(id, 'pos').y, e(id, 'activity')?.still ? 1 : 0])]);
        if (performance.now() - t0 < s * 1000) requestAnimationFrame(step);
        else G.done = true;
      };
      step();
    },
    /** The world stopped (still drawn), for a photo, and going again. */
    freeze(on) {
      G.tick ??= k().tick.bind(k());
      k().tick = on ? () => {} : G.tick;
    },
    /** Everybody loaded gets who they are, as if met. */
    async meet() {
      for (const id of k().ecs.query('mind', 'pos')) await k().ensureIdentity(id);
      return G.who().length;
    },
    doorsNear(p, d = 1.6) {
      const out = [];
      for (const s of k().ecs.query('structure', 'pos')) {
        const o = k().solidOwners.get(s);
        if (o && typeof o === 'object') for (const sp of k().doorSpotsOf(o)) if (Math.hypot(sp.x - p.x, sp.y - p.y) < d) out.push(sp);
      }
      return out;
    },
    /** Waits until someone is in a doorway whose door is open, or `test` says so, stops the world there and puts the wanderer beside, to look. */
    async catchAt(name, seconds, dx = 0.5, dy = 2.2, test = (p, doors) => doors.some((s) => s.open && Math.hypot(s.x - p.x, s.y - p.y) < 0.5)) {
      const t0 = performance.now(), trace = [];
      while (performance.now() - t0 < seconds * 1000) {
        const id = k().ecs.query('identity').find((i) => e(i, 'identity').name.includes(name));
        if (id === undefined) return 'nobody';
        const p = e(id, 'pos'), doors = G.doorsNear(p);
        trace.push(`${r2(p.x)},${r2(p.y)} ${doors.map((s) => s.open)}`);
        if (test(p, doors, e(id, 'activity'))) {
          G.freeze(true);
          T.go(p.x + dx, p.y + dy);
          return { at: [r2(p.x), r2(p.y)], doors: doors.map((d) => [r2(d.x), r2(d.y), d.open]) };
        }
        await new Promise((r) => setTimeout(r, 25));
      }
      return { missed: trace.filter((_, i) => i % 30 === 0).slice(-20) };
    },
    /** From G.log: the path of each, the longest step in a frame against its time, how long they walked. */
    judge() {
      const out = {};
      for (let i = 1; i < G.log.length; i++) for (const [id, x, y, still] of G.log[i][1]) {
        const p = G.log[i - 1][1].find((q) => q[0] === id), dt = (G.log[i][0] - G.log[i - 1][0]) / 1000;
        const o = (out[id] ??= { name: e(id, 'identity')?.name, path: 0, maxStep: 0, jumps: 0, still: 0, frames: 0 });
        if (!p) continue;
        const d = Math.hypot(x - p[1], y - p[2]);
        (o.path += d), o.frames++, (o.still += still), (o.maxStep = Math.max(o.maxStep, r2(d)));
        // A jump: a third of a tile beyond what the fastest of the people walk in that time.
        if (d > 4.5 * dt + 0.33) o.jumps++;
      }
      for (const o of Object.values(out)) o.path = r2(o.path);
      return out;
    },
  };
  window.T807 = G;
})();
