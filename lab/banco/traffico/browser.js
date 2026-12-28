// T839: helpers in the page, pasted in the console (`window.T839`). The carpet is stopped: one goes where one says; for a ride it is started again (`T839.ride()`), or one ends up out of the circle.
// A tab of Claude in Chrome draws once a second and the world with it: `T839.drive()` makes it go at its own pace all the same, until `T839.halt()`.
window.T839 = (() => {
  const k = window.quine, K = k, S = k.config.chunkSize;
  const T = { msgs: [], line: [], bad: [], heard: new Map(), pace: { ticks: 0, ms: 0, worst: 0 } };

  T.go = (x, y) => {
    const c = k.carpet(), p = k.wandererPos();
    c.active = false;
    delete p.z;
    Object.assign(p, { x: 0, y: 0 });
    Object.assign(c, { ox: x, oy: y });
    return [x, y];
  };
  T.at = () => [k.carpet().ox + k.wandererPos().x, k.carpet().oy + k.wandererPos().y];
  /** Who goes along the roads, one a line: the line of the main roads with an L, what holds each and for how long. */
  T.riders = () =>
    K.wheels.ids().flatMap((id) => {
      const s = K.wheels.seen(id), p = k.ecs.get(id, 'pos'), o = k.ecs.get(id, 'on_road');
      return p && s ? [`${id}${o?.role === 'line' ? 'L' : ''} ${k.nameOf(id).split(' ')[0]} ${p.x.toFixed(1)},${p.y.toFixed(1)} v${s.v.toFixed(1)}${s.why ? ` ${s.why}:${s.by ?? ''} da ${s.still.toFixed(0)} s` : ''}${s.open ? ' porte aperte' : ''}`] : [];
    });
  T.stops = () => [...k.chunks.values()].flatMap((ch) => (ch.street ?? []).filter((r) => r.name === 'road.stop' && r.id !== undefined).map((r) => ({ id: r.id, x: ch.cx * S + (r.tile % S), y: ch.cy * S + Math.floor(r.tile / S) })));

  // What the wanderer reads, and what the module hears of each vehicle.
  k.bus.on('ui:message', (m) => T.msgs.push([+k.time.toFixed(1), m.text]));
  const say = K.wheels.world.say;
  K.wheels.world.say = (event, d) => {
    const o = k.ecs.get(d.who, 'on_road'), what = `${k.time.toFixed(1)} ${event.slice(4)}${d.why ? `:${d.why}` : ''}${d.by !== undefined ? ` (${d.by}${d.tied ? '!' : ''})` : ''}`;
    (T.heard.get(d.who) ?? T.heard.set(d.who, []).get(d.who)).push(what);
    if (o?.role === 'line') T.line.push(`${what} ${d.who} verso ${o.way ?? ''} ${o.kind}${o.stop ? ` ${o.stop}` : ''}`);
    return say(event, d);
  };

  /** What happens at a crossing while one looks (`T839.log`): how many pass and of what kinds, how many at once, the longest stands, any two that touch; `T839.bad`: who stood for more than twenty seconds, and why. */
  T.watch = (x, y, r = 7) => {
    const log = { x, y, since: k.time, through: 0, most: 0, longest: 0, touches: 0, kinds: {} }, inside = new Set(), worst = new Map(), told = new Set();
    log.look = () => {
      const boxes = [], ids = K.wheels.ids();
      log.most = Math.max(log.most, ids.length);
      for (const id of ids) {
        const p = k.ecs.get(id, 'pos'), s = K.wheels.seen(id), h = K.rolling(id);
        // One its module has just let go is a rider till the next tick.
        if (!p || !s) continue;
        if (!s.open) worst.set(id, Math.max(worst.get(id) ?? 0, s.still));
        if (!s.open && s.still > log.longest) (log.longest = s.still), (log.who = `${id} ${s.why}:${s.by} a ${p.x.toFixed(1)},${p.y.toFixed(1)}`);
        if (!s.open && s.still > 20 && !told.has(id)) told.add(id), T.bad.push(`${k.time.toFixed(0)} ${id} ${s.why}:${s.by} (${s.by !== undefined ? k.nameOf(s.by) : ''}) a ${p.x.toFixed(1)},${p.y.toFixed(1)} | ${T.heard.get(id)?.slice(-4).join('; ')}`);
        if (Math.hypot(p.x - x, p.y - y) < r && !inside.has(id)) {
          inside.add(id), log.through++;
          const n = k.nameOf(id).split(' ')[0];
          log.kinds[n] = (log.kinds[n] ?? 0) + 1;
        }
        if (h && s.v > 0) boxes.push(h);
      }
      for (const [i, a] of boxes.entries()) for (const b of boxes.slice(i + 1)) if (Math.hypot(a.pose.x - b.pose.x, a.pose.y - b.pose.y) < (a.roller.width + b.roller.width) / 2 - 0.1) log.touches++;
      log.for = Math.round(k.time - log.since);
      log.top = [...worst.values()].sort((a, b) => b - a).slice(0, 8).map((v) => Math.round(v)).join(' ');
    };
    return (T.log = log);
  };

  /** The world at its own pace, whatever the tab does; the wanderer never starves. */
  T.drive = () => {
    T.halt?.();
    let on = true, last = performance.now(), owed = 0, n = 0;
    const c = new MessageChannel(), m = T.pace;
    c.port1.onmessage = () => {
      if (!on) return;
      const now = performance.now();
      owed = Math.min(owed + (now - last) / 1000, 0.4);
      last = now;
      for (let i = 0; i < 6 && owed >= 1 / 30; i++) {
        owed -= 1 / 30;
        const a = performance.now();
        k.tick(1 / 30);
        const d = performance.now() - a;
        m.ticks++, (m.ms += d), (m.worst = Math.max(m.worst, d));
        T.log?.look();
        const needs = ++n % 60 === 0 ? k.ecs.get(k.wandererEntity, 'needs') : undefined;
        for (const f of needs ? ['hunger', 'thirst', 'energy', 'health'] : []) if (typeof needs[f] === 'number') needs[f] = Math.max(needs[f], 90);
      }
      c.port2.postMessage(0);
    };
    c.port2.postMessage(0);
    T.halt = () => void (on = false);
  };

  /** The one of the line that stands with its doors open within so far of who plays, else when it does (seconds of the clock at the most). */
  T.bus = (within = 6) => K.wheels.ids().find((id) => K.wheels.seen(id)?.open && ((p, w) => Math.hypot(p.x - w[0], p.y - w[1]) < within)(k.ecs.get(id, 'pos'), T.at()));
  T.waitBus = async (seconds = 40) => {
    for (const end = performance.now() + seconds * 1000; T.bus() === undefined && performance.now() < end; ) await new Promise((r) => setTimeout(r, 100));
    return T.bus();
  };
  /**
   * How the vehicles are drawn where the ground or the track changes level, for so long on the clock: the greatest step of the kernel, the greatest on screen in a frame. Frames of its own, a tick each:
   * the page draws by itself too, and between two of these one of its long ones is not counted (it looked like a leap of 0.16).
   */
  T.levels = async (ms = 38000) => {
    T.halt?.();
    const E = view.entities, views = Object.values(E).find((v) => v instanceof Map && [...v.values()][0]?.root), was = new Map(), out = { frames: 0, changes: 0, kernel: 0, drawn: 0 };
    for (const end = performance.now() + ms; performance.now() < end; ) {
      k.tick(1 / 30), view.render(1 / 30);
      for (const id of k.ecs.query('vehicle', 'pos')) {
        const y = views.get(id)?.root.position.y, r = E.rises.get(id), o = was.get(id);
        if (y === undefined || !r) continue;
        const base = y - r.dy;
        if (o && k.tickCount - o.tick === 1) (out.changes += Number(Math.abs(base - o.base) > 0.05)), (out.kernel = Math.max(out.kernel, Math.abs(base - o.base))), (out.drawn = Math.max(out.drawn, Math.abs(y - o.y)));
        was.set(id, { y, base, tick: k.tickCount });
      }
      if (++out.frames % 10 === 0) await new Promise((r) => setTimeout(r, 0));
    }
    return out;
  };
  /** Before one gets on: the carpet brings back who is carried away. */
  T.ride = () => void (k.carpet().active = true);
  return T;
})();
