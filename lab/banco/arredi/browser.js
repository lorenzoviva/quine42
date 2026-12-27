// The outdoor things of the complexes in the browser (T834). Copied into `dist/arredi.js` and loaded with a script tag (the page's policy allows its
// own origin, not `eval`); then `ARREDI.go(...)` from the console. Alone (`quine`): it moves the carpet, never the plans.
window.ARREDI = (() => {
  const k = () => window.quine;
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  /** The wanderer never starves while one looks. */
  const feed = () => {
    for (const id of k().ecs.query('needs')) {
      const n = k().ecs.get(id, 'needs');
      for (const f of Object.keys(n)) if (typeof n[f] === 'number') n[f] = 100;
    }
  };
  setInterval(() => window.quine && feed(), 2000);
  /** The outdoor things of the complexes loaded: name, place in the world, light, how long (tiles). */
  const things = (name) =>
    k().ecs.query('fitted', 'pos').flatMap((id) => {
      const f = k().ecs.get(id, 'fitted'), p = k().ecs.get(id, 'pos'), l = k().ecs.get(id, 'light');
      return f.about === undefined || (name && !f.name.includes(name)) ? [] : [{ id, name: f.name, x: +p.x.toFixed(2), y: +p.y.toFixed(2), z: +p.z.toFixed(2), long: +(2 * Math.max(f.hx, f.hy)).toFixed(2), ...(l ? { lit: l.lit, high: l.high } : {}) }];
    });
  /** The complexes loaded: id, model, whether the form is ready, where. */
  const complexes = () =>
    k().ecs.query('structure', 'form', 'pos').flatMap((id) => {
      const fc = k().ecs.get(id, 'form'), p = k().ecs.get(id, 'pos');
      if (!String(fc.model).startsWith('complex-')) return [];
      const f = k().forms.ready(fc.model, fc.seed, fc.tint, fc.stratum);
      return [{ id, model: fc.model, seed: fc.seed, x: p.x, y: p.y, yaw: +fc.yaw.toFixed(2), ready: !!f, props: f?.result?.complex?.props, things: (f?.result?.furniture ?? []).filter((q) => q.prop).length }];
    });
  /** The wanderer (and the carpet) at a point of the world. */
  const go = (x, y, z) => {
    const c = k().carpet(), p = k().wandererPos();
    c.active = true;
    Object.assign(c, { ox: x, oy: y });
    Object.assign(p, { x: 0, y: 0, z: z ?? k().groundAt(x, y) });
    return { x, y, place: k().chunkAt(x, y)?.place?.name };
  };
  /** Beside a thing, on the side a body stands. */
  const beside = (id) => {
    const p = k().ecs.get(id, 'pos'), f = k().ecs.get(id, 'fitted');
    for (const d of [1, 1.4, 1.8, 2.2]) for (let a = 0; a < 16; a++) {
      const x = p.x + d * Math.cos((a * Math.PI) / 8), y = p.y + d * Math.sin((a * Math.PI) / 8);
      if (k().bodyFree(x, y, 0.25, p.z) && Math.abs(k().floorAt(x, y, p.z) - p.z) < 0.3) return { ...go(x, y, p.z), thing: f.name };
    }
    return go(p.x, p.y + 1.5, p.z);
  };
  /** What the cursor reads over a thing. */
  const read = (id) => {
    const p = k().ecs.get(id, 'pos'), c = k().carpet();
    return k().hoverAt(p.x - c.ox, p.y - c.oy);
  };
  const day = (v) => (v === undefined ? delete k().daylight : (k().daylight = () => v));
  return { things, complexes, go, beside, read, day, wait };
})();
