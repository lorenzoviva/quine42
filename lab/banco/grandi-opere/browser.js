// The great works of the Council walked in the browser (T846): copy into `dist/` with lab/catena/browser/console.js (as `t724.js`) and
// lab/banco/castello/browser.js (as `castello.js`), load the three with a `<script src>`. Alone, `?skip&offline&universo=<name>` (prepara.ts).
//
//   CASTELLO.keep(); CASTELLO.go(x, y); CASTELLO.look(distance, pitch, hour)
//   OPERE.list()            the great works there are, whether their form is ready
//   OPERE.stops(id)         a stop for every kind of room on every storey, the court, the ways on the walls, the lookouts
//   OPERE.tour(id)          started now: from outside to every stop, one after the other, on foot; OPERE.got() says how it goes
window.OPERE = (() => {
  const k = () => window.quine, T = () => window.T724, C = () => window.CASTELLO;
  const works = () => new Set(k().complexModule().quarters.filter((q) => q.role).map((q) => q.name));
  const list = () => T().list().filter((c) => [...works()].some((w) => c.model.endsWith(`.${w}`) || c.model.includes(`.${w}~`)));
  const stops = (id) => {
    const g = T().geo(id), p = g.c.plan, out = {};
    out.outside = T().street(g);
    const bay = (name, list) => { const s = list.map((b) => C().stand(g, b)).find(Boolean); out[name] = s ? { x: s.x, y: s.y, z: s.z } : null; };
    for (const r of p.rooms) {
      const b = g.c.buildings[p.units[r.unit].building].typology, name = `${b}/${r.storey}/${r.use}`;
      if (!out[name]) bay(name, r.bays);
    }
    const at = (f) => g.c.record.bays.filter(f).map((b) => b.at);
    if (at((b) => b.brick === 'portone').length) bay('gate', at((b) => b.brick === 'portone' && b.at[2] === 0));
    bay('court', at((b) => b.at[2] === 0 && b.tags.includes('yard')));
    p.terraces.filter((t) => t.owner !== 'none').forEach((t, i) => bay(`terrace-${i}-${g.c.buildings[t.building].typology}`, t.bays));
    at((b) => b.brick === 'chiocciola-cima').forEach((b, i) => bay(`lookout-${i}`, [b]));
    return out;
  };
  let job = { idle: true };
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  const tour = (id) => {
    const all = stops(id), done = [];
    job = { running: true, done };
    (async () => {
      for (const [name, to] of Object.entries(all)) {
        if (name === 'outside') continue;
        if (!to) { done.push(`${name}: nessun posto`); continue; }
        job.now = name;
        C().walk(id, to);
        while (C().got().running) await wait(200);
        const r = C().got();
        done.push(`${name}: ${r.found ? `${r.tiles} caselle, a ${Math.hypot(r.end.x - to.x, r.end.y - to.y).toFixed(2)}` : r.error || `non si arriva (${r.seen})`}`);
      }
      job = { over: true, done };
    })().catch((e) => (job = { error: String(e.stack || e), done }));
    return Object.keys(all).length;
  };
  return { list, stops, tour, got: () => job };
})();
