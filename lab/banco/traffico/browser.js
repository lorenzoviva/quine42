// T839: helpers in the page, pasted in the console (`window.T839`). The carpet is stopped: one goes where one says.
window.T839 = (() => {
  const k = window.quine, K = k, S = k.config.chunkSize;
  const go = (x, y) => {
    const p = k.wandererPos(), c = k.carpet();
    c.active = false;
    delete p.z;
    Object.assign(c, { ox: x - p.x, oy: y - p.y });
    return [x, y];
  };
  const riders = () => K.wheels.ids().map((id) => { const s = K.wheels.seen(id), p = k.ecs.get(id, 'pos'), o = k.ecs.get(id, 'on_road'); return `${id} ${k.nameOf(id)} (${o?.role}, ${o?.kind}) ${p.x.toFixed(1)},${p.y.toFixed(1)} v${s.v.toFixed(1)}${s.why ? ` ${s.why}:${s.by ?? ''} da ${s.still.toFixed(0)} s` : ''}${s.open ? ' porte aperte' : ''}`; });
  const stops = () => [...k.chunks.values()].flatMap((ch) => (ch.street ?? []).filter((r) => r.name === 'road.stop' && r.id !== undefined).map((r) => ({ id: r.id, x: ch.cx * S + (r.tile % S), y: ch.cy * S + Math.floor(r.tile / S) })));
  /** What happens at a crossing while one looks: how many pass, how many at once, the longest stand, any two that touch. */
  const watch = (x, y, r = 7) => {
    const log = { since: k.time, through: 0, most: 0, longest: 0, touches: 0, kinds: {} }, inside = new Set();
    const tick = () => {
      const ids = K.wheels.ids();
      log.most = Math.max(log.most, ids.length);
      const boxes = [];
      for (const id of ids) {
        const p = k.ecs.get(id, 'pos'), s = K.wheels.seen(id);
        if (!p || !s) continue;
        const near = Math.hypot(p.x - x, p.y - y) < r;
        if (!s.open) log.longest = Math.max(log.longest, s.still);
        if (near && !inside.has(id)) { inside.add(id); log.through++; const n = k.nameOf(id); log.kinds[n] = (log.kinds[n] ?? 0) + 1; }
        const h = K.rolling(id);
        if (h && s.v > 0) boxes.push(h);
      }
      for (let i = 0; i < boxes.length; i++) for (let j = i + 1; j < boxes.length; j++) if (Math.hypot(boxes[i].pose.x - boxes[j].pose.x, boxes[i].pose.y - boxes[j].pose.y) < (boxes[i].roller.width + boxes[j].roller.width) / 2 - 0.1) log.touches++;
      log.for = Math.round(k.time - log.since);
    };
    log.stop = () => clearInterval(timer);
    const timer = setInterval(tick, 200);
    return (window.T839.log = log);
  };
  return { go, riders, stops, watch };
})();
