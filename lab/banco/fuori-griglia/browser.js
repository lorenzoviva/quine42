// T744 (ADR-0413): the helpers of the proof of the ways of the field in the browser, to load in the console of a game (`window.quine`
// the kernel alone; in a game of many the mirror of this tab: there the graph of the nets is the server's, and what a mirror knows of a way
// is the tiles and the tracks of the places it was sent). The carpet stays on: who rides is carried as in the game.
(() => {
  const k = window.quine?.wandererPos ? window.quine : window.rune.k;
  const S = k.config.chunkSize;
  const T = (window.T744 = {
    k,
    /** The wanderer at a point of the world, on the ground there (alone: in a game of many the server says where one stands). */
    stand(x, y) {
      const p = k.wandererPos();
      delete p.z;
      Object.assign(k.carpet(), { ox: x - p.x, oy: y - p.y });
    },
    /** Where this tab's wanderer is in the world. */
    here() {
      const c = k.wandererCarpet ? k.wandererCarpet() : k.carpet();
      const p = k.wandererPos();
      return { x: +(c.x ?? c.ox + p.x).toFixed(2), y: +(c.y ?? c.oy + p.y).toFixed(2) };
    },
    /** Waits until `f` holds, looking ten times a second; the seconds it took, or undefined after `max`. */
    async until(f, max = 40) {
      const t0 = performance.now();
      while (performance.now() - t0 < max * 1000) {
        if (f()) return +((performance.now() - t0) / 1000).toFixed(1);
        await new Promise((r) => setTimeout(r, 100));
      }
      return undefined;
    },
    /** Walks this tab's wanderer through some points of the world, one after the other, holding the keys as a player would; resolves with where it got. */
    walk(points, max = 30) {
      return new Promise((done) => {
        let next = 0;
        const t0 = performance.now();
        const keys = ['right', 'left', 'down', 'up'];
        const stop = (ok) => {
          clearInterval(timer);
          for (const a of keys) k.input.setHeld(a, false);
          done({ ok, ...T.here(), seconds: +((performance.now() - t0) / 1000).toFixed(1) });
        };
        const timer = setInterval(() => {
          const at = T.here();
          while (next < points.length && Math.hypot(points[next][0] - at.x, points[next][1] - at.y) < 0.6) next++;
          if (next >= points.length) return stop(true);
          if (performance.now() - t0 > max * 1000) return stop(false);
          const dx = points[next][0] - at.x, dy = points[next][1] - at.y;
          k.input.setHeld('right', dx > 0.3);
          k.input.setHeld('left', dx < -0.3);
          k.input.setHeld('down', dy > 0.3);
          k.input.setHeld('up', dy < -0.3);
        }, 50);
      });
    },
    /** What the menu of an entity offers: what it says, and why not. */
    menu: (id) => k.actionsFor(id).map((o) => `${o.id}: ${o.label}${o.enabled ? '' : ` (${o.reason})`}`),
    /** The spans off the grid around the start, alone (the graph is the kernel's): the net, its nodes, the corners of its way, how long. */
    ways(reach = 1) {
      const nets = k.worldNets?.();
      if (!nets) return 'il grafo è del server';
      return nets
        .spansIn(-reach - 1, -reach - 1, reach, reach)
        .filter((s) => s.made && s.field)
        .map((s) => ({ id: s.id, from: s.from, to: s.to, way: [s.corners[s.field.gap], s.corners[s.field.gap + 1]], len: Math.round(s.field.len), points: s.field.points.map((p) => [Math.round(p.x), Math.round(p.y)]) }));
    },
    /** The pieces of track of the places loaded that are of a way of the field: straights askew of the lattice, arcs. */
    free() {
      const out = [];
      for (const ch of k.chunks.values()) for (const p of ch.track?.pieces ?? []) if (p.free) out.push({ place: `${ch.cx},${ch.cy}`, id: p.id, arc: !!p.arc, len: +p.len.toFixed(1), from: [p.x0, p.y0], to: [p.x1, p.y1] });
      return out;
    },
    /** The tiles of the place under a point that a way of the field holds: how many, and at what levels. */
    carved(x, y) {
      const ch = k.chunks.get(`${Math.floor(x / S)},${Math.floor(y / S)}`);
      const fields = ch?.plan?.nets?.fields ?? [];
      const pins = Object.values(ch?.pins ?? {});
      return { place: ch ? `${ch.cx},${ch.cy}` : undefined, fields: fields.length, held: ch?.seat?.held?.size, pins: pins.length, levels: [Math.min(...pins), Math.max(...pins)] };
    },
    /** Every vehicle the tab sees: where, its heading, its piece of track. */
    vehicles: () => k.ecs.query('vehicle', 'pos').map((id) => ({ id, module: k.ecs.get(id, 'module')?.id, x: +k.ecs.get(id, 'pos').x.toFixed(2), y: +k.ecs.get(id, 'pos').y.toFixed(2), heading: +k.ecs.get(id, 'vehicle').heading.toFixed(3), piece: k.railAt?.(id)?.piece, run: k.ecs.get(id, 'vehicle').run })),
    /**
     * Waits for a car of a run standing open within `reach` tiles of this tab's wanderer and gets on it, as «Sali» does; the car here, or
     * undefined after `max` seconds (the ids of a mirror are its own: the other tab has others for the same car).
     */
    async board(max = 40, reach = 5) {
      let car;
      const open = () => {
        const at = T.here();
        car = T.vehicles()
          .filter((v) => v.run === 'open' && Math.hypot(v.x - at.x, v.y - at.y) <= reach && k.actionsFor(v.id).some((o) => o.id === 'board' && o.enabled))
          .sort((a, b) => Math.hypot(a.x - at.x, a.y - at.y) - Math.hypot(b.x - at.x, b.y - at.y))[0];
        return !!car;
      };
      if ((await T.until(open, max)) === undefined) return undefined;
      await k.perform(car.id, 'board');
      await T.until(() => k.aboard() !== undefined, 3);
      return k.aboard();
    },
    /**
     * Records the ride of this tab ten times a second into `T.log`, for `max` seconds: the hour of the machine (the two tabs share it), where
     * its wanderer is, the car under their feet with its pose, its piece of track and the point of its floor they stand at (across, along).
     */
    record(max = 240) {
      clearInterval(T.rec);
      T.log = [];
      const t0 = Date.now();
      T.rec = setInterval(() => {
        const id = k.aboard();
        const pose = id === undefined ? undefined : k.vehiclePose(id);
        const at = T.here();
        let on;
        if (pose) {
          const dx = at.x - pose.x, dy = at.y - pose.y, c = Math.cos(pose.heading), s = Math.sin(pose.heading);
          on = [+(dx * c - dy * s).toFixed(3), +(dx * s + dy * c).toFixed(3)];
        }
        T.log.push({ t: Date.now(), at, id, car: pose && [+pose.x.toFixed(2), +pose.y.toFixed(2), +pose.heading.toFixed(3)], piece: id === undefined ? undefined : k.railAt?.(id)?.piece, on });
        if (Date.now() - t0 > max * 1000) clearInterval(T.rec);
      }, 100);
      return 'registro';
    },
    /** What the record says: how long, how much of it aboard, the pieces of way ridden (straights askew, arcs), how far the wanderer slid on the floor. */
    ridden() {
      const log = T.log ?? [];
      const aboard = log.filter((e) => e.car);
      const first = aboard[0]?.on;
      const pieces = [...new Set(aboard.map((e) => e.piece).filter(Boolean))];
      return {
        seconds: log.length ? +((log[log.length - 1].t - log[0].t) / 1000).toFixed(1) : 0,
        samples: log.length,
        aboard: aboard.length,
        offAfterOn: log.slice(log.findIndex((e) => e.car)).filter((e) => !e.car).length,
        way: pieces.filter((p) => p.startsWith('f')).length,
        arcs: pieces.filter((p) => p.startsWith('f') && p.split(':').length > 3).length,
        slid: first ? +Math.max(...aboard.map((e) => Math.hypot(e.on[0] - first[0], e.on[1] - first[1]))).toFixed(3) : undefined,
        from: log[0]?.at,
        to: log[log.length - 1]?.at,
      };
    },
    /**
     * Holds this page still for so many seconds, one after the other, `gap` seconds apart (T767): nothing is drawn nor heard meanwhile, as when a
     * place comes in; then every word of the server together. What was there each time: `T.froze`.
     */
    async freeze(seconds, gap = 4) {
      T.froze = [];
      for (const s of seconds) {
        const id = k.aboard(), from = id === undefined ? undefined : { ...k.ecs.get(id, 'pos') };
        const t0 = performance.now();
        while (performance.now() - t0 < s * 1000);
        await new Promise((r) => setTimeout(r, 400));
        const to = id === undefined ? undefined : k.ecs.get(id, 'pos');
        T.froze.push({ t: Date.now(), s, at: T.here(), same: k.aboard() === id, went: from && to ? +Math.hypot(to.x - from.x, to.y - from.y).toFixed(1) : undefined });
        await new Promise((r) => setTimeout(r, gap * 1000));
      }
      return T.froze;
    },
    /**
     * The jumps on the floor (T767): every pair of samples in a row aboard whose place on it differs by more than `by` tiles, or whose car is
     * another; with the hour of the machine, where, the piece of track, and how far they had gone since they got on.
     */
    jumps(by = 0.03) {
      const out = [], log = T.log ?? [];
      let from;
      for (let i = 1; i < log.length; i++) {
        const a = log[i - 1], b = log[i];
        if (b.car && !from) from = b.at;
        if (!a.car || !b.car) {
          if (a.car && !b.car) out.push({ t: b.t, at: b.at, off: true });
          continue;
        }
        const d = Math.hypot(b.on[0] - a.on[0], b.on[1] - a.on[1]);
        if (d > by || a.id !== b.id) out.push({ t: b.t, at: b.at, piece: b.piece, from: a.on, to: b.on, ...(a.id !== b.id ? { car: [a.id, b.id] } : {}), gone: +Math.hypot(b.at.x - from.x, b.at.y - from.y).toFixed(1) });
      }
      return out;
    },
    /** The car under the feet every `every` samples of the record, for comparing two tabs: seconds of the machine's hour, x, y, heading, piece. */
    series: (every = 5) => (T.log ?? []).filter((e, i) => e.car && i % every === 0).map((e) => [+((e.t % 1e7) / 1000).toFixed(2), ...e.car, e.piece]),
  });
  k.daylight = () => 1;
  return 'T744';
})();
