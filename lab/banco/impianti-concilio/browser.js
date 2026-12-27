// Helpers for the browser check of the precincts and the delves of the Council (T795), beside those of lab/banco/impianti and lab/banco/ipogei:
// copy the three in dist/ and load them with a <script src> (the CSP of the page forbids eval).
// T795.round()        one whole round of the ring of the first racecourse on foot, with the kernel's steps: how many tiles of it were walked
// T795.stables()      from the track into the stables, along the aisle: how far from each point one ended
// T795.runners()      the state of who runs, the module it is of
// T795.look(d, p)     the camera at a distance, with a pitch
(() => {
  const k = () => window.quine;
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  const T = {
    ring: () => k().precinctsSeen().find((p) => p.ring && p.runs),
    look(distance, pitch) {
      window.view.godMode = true;
      Object.assign(window.view, { distance, pitch });
    },
    tiles() {
      const v = T.ring(), host = k().sandbox.host;
      const at = [[0, 18], [-18, 0], [0, -18], [18, 0], [0, 18]].map(([x, y]) => host.net_near(v.ring, v.x + x, v.y + y, 12));
      const out = [];
      for (let i = 0; i < 4; i++) for (const q of host.net_route(v.ring, at[i].x, at[i].y, at[i + 1].x, at[i + 1].y)) if (!out.length || out[out.length - 1][0] !== q.x || out[out.length - 1][1] !== q.y) out.push([q.x, q.y]);
      return out;
    },
    /** One step after the other to a point of the world; how far from it one ended. */
    to(x, y) {
      const id = k().wanderer().id;
      for (let s = 0; s < 200; s++) {
        const c = k().wandererCarpet();
        if (Math.hypot(x - c.x, y - c.y) < 0.06) break;
        k().stepWanderer(id, { x, y }, 0.1);
      }
      const c = k().wandererCarpet();
      return +Math.hypot(x - c.x, y - c.y).toFixed(2);
    },
    async round() {
      const way = T.tiles();
      window.T742.go(way[0][0] + 0.5, way[0][1] + 0.5);
      await wait(1500);
      let far = 0, walked = 0;
      for (const [x, y] of way) {
        const d = T.to(x + 0.5, y + 0.5);
        far = Math.max(far, d);
        if (d < 0.3) walked++;
      }
      return { tiles: way.length, walked, far };
    },
    async stables() {
      const st = k().ecs.query('structure', 'form').find((e) => k().ecs.get(e, 'form').model === 'impianto-scuderia');
      const p = k().ecs.get(st, 'pos'), form = k().ecs.get(st, 'form'), yaw = form.yaw ?? 0;
      const at = (lx, ly) => [p.x + lx * Math.cos(yaw) + ly * Math.sin(yaw), p.y - lx * Math.sin(yaw) + ly * Math.cos(yaw)];
      window.T742.go(...at(0, 5.5));
      await wait(1500);
      const off = [[0, 3.4], [0, 1.6], [0, -1.25], [-3.6, -1.25]].map(([x, y]) => T.to(...at(x, y)));
      const made = k().forms.ready('impianto-scuderia', form.seed);
      return { off, interior: k().forms.interiorSpec('impianto-scuderia'), furniture: made?.result?.furniture?.length ?? 0, barns: k().forms.hasRoleInterior('farm') };
    },
    runners: () => k().ecs.query('track_runner').map((e) => [k().ecs.get(e, 'module').id, k().ecs.get(e, 'track_runner').state]),
  };
  window.T795 = T;
})();
