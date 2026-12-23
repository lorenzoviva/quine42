// T738 (ADR-0411): the helpers of the proof of the trains in the browser, to paste in the console of a game alone (`window.quine` the kernel):
// where the runs are, standing beside a point of a line, waiting for a stop. The carpet stays on: who rides is carried as in the game.
(() => {
  const k = window.quine;
  const T = (window.T738 = {
    k,
    /** The runs near: the stretch, where it is along its way, its cars, its stops with the seconds to wait. */
    runs: () => k.runsSeen().map((r) => ({ key: r.key, s: +r.now.s.toFixed(1), v: +r.now.speed.toFixed(2), standing: r.now.standing, open: r.now.open, stop: r.now.stop, way: r.now.way, left: +r.now.left.toFixed(1), late: +r.late.toFixed(3), cars: r.cars, stops: r.stops.map((s) => [+s.x.toFixed(1), +s.y.toFixed(1), Math.round(s.wait), s.way]) })),
    run: (key) => k.runsSeen().find((r) => r.key === key),
    /** The wanderer at a point of the world, on the ground there. */
    stand(x, y) {
      const p = k.wandererPos();
      delete p.z;
      Object.assign(k.carpet(), { ox: x - p.x, oy: y - p.y });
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
    /** What the menu of an entity offers: what it says, and why not. */
    menu: (id) => k.actionsFor(id).map((o) => `${o.id}: ${o.label}${o.enabled ? '' : ` (${o.reason})`}`),
    /** Every car of a run: where it is, how it looks, its piece of track, its gates. */
    cars: (key) => (T.run(key)?.cars ?? []).map((id) => id && { id, x: +k.ecs.get(id, 'pos').x.toFixed(2), y: +k.ecs.get(id, 'pos').y.toFixed(2), heading: +k.ecs.get(id, 'vehicle').heading.toFixed(3), piece: k.railAt(id)?.piece, arc: k.railAt(id)?.arc, run: k.ecs.get(id, 'vehicle').run, done: k.ecs.get(id, 'form').done }),
  });
  k.daylight = () => 1;
  return 'T738';
})();
