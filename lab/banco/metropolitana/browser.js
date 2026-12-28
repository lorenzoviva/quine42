// T851: helpers in the page for the runs under the ground (`window.T851`), loaded with a <script src> (the CSP of the page forbids eval). Alone (`window.quine`, a kernel) or in many
// (`window.quine` of the master, `rune.k` of a player: a mirror, whose world the server moves). A tab of Claude in Chrome draws once a second and the world with it: `drive()`.
// T851.go(x, y)        the wanderer there, on the ground, the carpet stopped; T851.down(x, y), on the floor of the lowest gallery of the nets there (alone)
// T851.plan(x, y, r)   the places around composed (alone)
// T851.drive()         the world at its own pace whatever the tab does, until T851.halt(); who plays never starves (alone)
// T851.runs()          the runs near: where, how fast, their cars, their stops and when each is next stood at
// T851.wait(s)         until a train stands with its gates open within six tiles, at most so many seconds; its middle car
// T851.stairs(x, y)    the way on foot from here to a point of the rails' platform, tile by tile within a step; T851.walk(way) walks it with the keys, T851.walked says how it goes
// T851.film(s)         what a ride looks like: who plays, on what, at what height, how far the car is drawn from where the kernel has it
window.T851 = (() => {
  const k = window.quine?.carpet ? window.quine : window.rune.k, T = {}, S = k.config.chunkSize, LEVEL = 0.25, STEP = 2, NONE = -32768;
  const r2 = (v) => (typeof v === 'number' ? Math.round(v * 100) / 100 : v);
  T.k = k;
  T.at = () => [r2(k.wandererCarpet().x), r2(k.wandererCarpet().y), r2(k.wandererPos().z)];
  const put = (x, y, z) => {
    const c = k.carpet(), p = k.wandererPos();
    c.active = false;
    Object.assign(p, { x: 0, y: 0 });
    Object.assign(c, { ox: x, oy: y });
    if (z === undefined) delete p.z;
    else p.z = z;
    return T.at();
  };
  T.go = (x, y) => put(x, y);
  const under = (x, y) => {
    const ch = k.chunks.get(`${Math.floor(x / S)},${Math.floor(y / S)}`), u = ch?.under, i = ch ? (Math.floor(y) - ch.cy * S) * S + (Math.floor(x) - ch.cx * S) : -1;
    if (!u) return [];
    return [u.lower[i], u.upper[i], u.pits[i]].filter((v) => v !== undefined && v !== NONE && Math.abs(v) < 4096);
  };
  T.under = under;
  T.down = (x, y) => (under(x, y).length ? put(x, y, Math.min(...under(x, y)) * LEVEL) : 'niente gallerie');
  T.plan = async (x, y, r = 1) => {
    for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) await k.planAhead(Math.floor(x / S) + i, Math.floor(y / S) + j);
    return k.chunks.size;
  };
  T.drive = () => {
    T.halt?.();
    let on = true, last = performance.now(), owed = 0, n = 0;
    const c = new MessageChannel();
    c.port1.onmessage = () => {
      if (!on) return;
      const now = performance.now();
      owed = Math.min(owed + (now - last) / 1000, 0.4);
      last = now;
      for (let i = 0; i < 6 && owed >= 1 / 30; i++) {
        owed -= 1 / 30;
        k.tick(1 / 30);
        T.step?.();
        const needs = ++n % 60 === 0 ? k.ecs.get(k.wandererEntity, 'needs') : undefined;
        for (const f of needs ? ['hunger', 'thirst', 'energy', 'health'] : []) if (typeof needs[f] === 'number') needs[f] = Math.max(needs[f], 90);
      }
      c.port2.postMessage(0);
    };
    c.port2.postMessage(0);
    T.halt = () => void (on = false);
  };
  T.runs = () =>
    k.runsSeen().map((r) => ({ key: r.key, s: r2(r.now.s), v: r2(r.now.speed), open: r.now.open, late: r2(r.late), cars: r.cars.map((id) => id && [id, r2(k.ecs.get(id, 'pos').x), r2(k.ecs.get(id, 'pos').y), r2(k.restsAt(id))]), stops: r.stops.map((s) => [r2(s.x), r2(s.y), Math.round(s.wait)]) }));
  /** The cars in the world, alone or in a mirror. */
  T.cars = () => k.ecs.query('vehicle', 'pos').filter((id) => k.ecs.get(id, 'vehicle').run && k.ecs.get(id, 'vehicle').layer).map((id) => ({ id, name: k.nameOf(id), ...k.ecs.get(id, 'vehicle'), x: r2(k.ecs.get(id, 'pos').x), y: r2(k.ecs.get(id, 'pos').y), z: r2(k.restsAt(id)) }));
  T.near = (within = 6) => {
    const [x, y] = T.at();
    return T.cars().filter((c) => c.run === 'open' && Math.hypot(c.x - x, c.y - y) < within && k.canBoard(c.id)).sort((a, b) => Math.hypot(a.x - x, a.y - y) - Math.hypot(b.x - x, b.y - y))[0]?.id;
  };
  T.wait = async (seconds = 40, within = 6) => {
    for (const end = performance.now() + seconds * 1000; T.near(within) === undefined && performance.now() < end; ) await new Promise((r) => setTimeout(r, 100));
    return T.near(within);
  };
  T.look = (yaw = 0, d = 15, pitch) => {
    const v = window.view;
    v.godMode = true;
    v.yawGoal = v.yaw = (yaw * Math.PI) / 2;
    v.distance = d;
    if (pitch !== undefined) v.pitch = pitch;
    v.fitView?.();
    return [v.yaw, v.distance, v.pitch];
  };
  T.light = (day = 1) => void (k.daylight = () => day);

  const floors = (x, y) => {
    const u = k.chunks.get(`${Math.floor(x / S)},${Math.floor(y / S)}`)?.under, pit = under(x, y), g = Math.round(k.groundAt(x + 0.5, y + 0.5) / LEVEL);
    return u && pit.length ? [...new Set([...pit, g])] : [g];
  };
  T.stairs = (tx, ty, most = 40000) => {
    const c = k.wandererCarpet(), z = k.wandererPos().z ?? k.groundAt(c.x, c.y), from = [Math.floor(c.x), Math.floor(c.y), Math.round(z / LEVEL)], key = (p) => p.join();
    const goal = Math.min(...under(tx, ty)), prev = new Map([[key(from), null]]), queue = [from];
    for (let q = 0; q < queue.length && q < most; q++) {
      const p = queue[q];
      if (p[0] === Math.floor(tx) && p[1] === Math.floor(ty) && p[2] === goal) {
        const way = [];
        for (let e = p; e; e = prev.get(key(e))) way.push(e);
        return way.reverse();
      }
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]])
        for (const f of floors(p[0] + dx, p[1] + dy)) {
          const n = [p[0] + dx, p[1] + dy, f];
          if (Math.abs(f - p[2]) > STEP || prev.has(key(n)) || !k.free(n[0] + 0.5, n[1] + 0.5, 0.25, f * LEVEL)) continue;
          prev.set(key(n), p), queue.push(n);
        }
    }
    return undefined;
  };
  T.walk = (way) => {
    let n = 1, still = 0, was = T.at();
    clearInterval(T.walker);
    T.walked = 'in cammino';
    const keys = (h) => ['up', 'down', 'left', 'right'].forEach((a) => k.input.setHeld(a, h.includes(a)));
    const step = () => {
      const c = k.wandererCarpet(), p = way[n];
      if (!p) return clearInterval(T.walker), (T.step = undefined), keys([]), void (T.walked = `arrivato a ${T.at()}`);
      const dx = p[0] + 0.5 - c.x, dy = p[1] + 0.5 - c.y;
      if (Math.hypot(dx, dy) < 0.22) return void n++;
      keys([...(dx > 0.1 ? ['right'] : dx < -0.1 ? ['left'] : []), ...(dy > 0.1 ? ['down'] : dy < -0.1 ? ['up'] : [])]);
      const now = T.at();
      still = Math.hypot(now[0] - was[0], now[1] - was[1]) < 0.01 ? still + 1 : 0;
      was = now;
      T.walked = `tappa ${n} di ${way.length}, a ${now}${still > 60 ? `, fermo prima di ${p}` : ''}`;
    };
    // At every tick of the world alone (a timer comes late while `drive` runs), on a timer in a mirror.
    if (T.halt) T.step = step;
    else T.walker = setInterval(step, 30);
    return way.length;
  };
  /** A ride, a line a second: where who plays is, on what, how high, the depth under the ground; and the greatest step up or down of the car on screen in a frame. */
  T.film = (seconds = 60) => {
    const log = (T.log = []), t0 = performance.now(), on = k.aboard();
    let next = 0, y0, leap = 0;
    const step = () => {
      const t = (performance.now() - t0) / 1000, y = window.view?.entities?.views?.get(on)?.root.position.y;
      if (y !== undefined && y0 !== undefined) leap = Math.max(leap, Math.abs(y - y0));
      y0 = y;
      if (t >= next) (next += 1), log.push([Math.round(t), ...T.at(), k.aboard() === on, r2(k.underground()?.depth), r2(leap)].join(' '));
      if (t < seconds) requestAnimationFrame(step);
    };
    step();
  };
  T.said = [];
  k.bus.on('ui:message', (m) => T.said.push([Math.round(k.time), m.text]));
  k.bus.on('ui:dialog', (m) => T.said.push([Math.round(k.time), `${m.speaker ?? ''}: ${m.text}`]));
  return T;
})();
