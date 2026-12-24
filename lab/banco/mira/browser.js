// T783: helpers for the console of the page, to try the aim in two tabs (README.md). `MIRA.walk()` walks this tab's wanderer to the range by the ways a
// body walks, holding the keys as a hand would; `MIRA.state()` says what this tab and the world know. Pasted, or read with a <script src>.
(() => {
  const thin = () => window.session ?? (window.rune?.session ? window.rune : undefined);
  const k = () => thin()?.k ?? window.quine;
  const targets = () => k().ecs.query('module', 'pos').filter((e) => k().ecs.get(e, 'module').id === 'obj.proof-target').map((e) => k().ecs.get(e, 'pos'));
  /** Where one shoots from: the range is 9 by 7, its three targets are at known places of it. */
  const stand = (dy = 0) => {
    const at = targets();
    if (at.length < 3) return undefined;
    const top = at.reduce((a, b) => (b.y < a.y ? b : a));
    return { x: top.x - 7, y: top.y + 3 + dy };
  };
  const route = (from, to) => {
    const key = (c, r) => `${c},${r}`, start = [Math.floor(from.x), Math.floor(from.y)], goal = key(Math.floor(to.x), Math.floor(to.y));
    const came = new Map([[key(...start), undefined]]), queue = [start];
    while (queue.length) {
      const [c, r] = queue.shift();
      if (key(c, r) === goal) {
        const way = [];
        for (let at = [c, r]; at; at = came.get(key(...at))) way.unshift({ x: at[0] + 0.5, y: at[1] + 0.5 });
        return way;
      }
      for (const [dc, dr] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const n = [c + dc, r + dr];
        if (came.has(key(...n)) || Math.abs(n[0]) > 60 || Math.abs(n[1]) > 60 || !k().tileAt(...n) || !k().free(n[0] + 0.5, n[1] + 0.5, 0.35) || k().riseOnStep(c, r, ...n)) continue;
        came.set(key(...n), [c, r]);
        queue.push(n);
      }
    }
    return undefined;
  };
  const hold = (ways) => ['up', 'down', 'left', 'right'].forEach((w) => k().input.setHeld(w, ways.includes(w)));
  window.MIRA = {
    k,
    stand,
    walk(dy = 0) {
      const to = stand(dy), way = to && route(k().wandererCarpet(), to);
      if (!way) return 'no way';
      way.push(to);
      let i = 0;
      const timer = setInterval(() => {
        const at = k().wandererCarpet();
        while (i < way.length && Math.hypot(way[i].x - at.x, way[i].y - at.y) < 0.2) i++;
        if (i >= way.length) return clearInterval(timer), hold([]);
        const dx = way[i].x - at.x, dy = way[i].y - at.y;
        hold([Math.abs(dx) > 0.1 && (dx > 0 ? 'right' : 'left'), Math.abs(dy) > 0.1 && (dy > 0 ? 'down' : 'up')].filter(Boolean));
      }, 16);
      return way.length;
    },
    /** The rifle in hand, as from the hotbar. */
    arm() {
      const i = k().inventory().slots.findIndex((s) => s?.item === 'item.proof-rifle');
      if (k().inventory().equipped !== i) k().equipSlot(i);
      return i;
    },
    /** What this tab sent of its keys and its aim from now on (`MIRA.sent`). */
    listen() {
      const link = thin().session.link, send = link.send.bind(link);
      this.sent = [];
      link.send = (m) => (m.t !== 'step' && this.sent.push(m), send(m));
    },
    state: () => ({ at: k().wandererCarpet(), aiming: k().aiming(), pointed: k().pointed(), dots: k().ecs.query('module', 'pos').filter((e) => k().ecs.get(e, 'module').id === 'obj.proof-dot').map((e) => k().ecs.get(e, 'pos')), others: k().ecs.query('remote', 'pos').map((e) => k().ecs.get(e, 'pos')) }),
  };
})();
