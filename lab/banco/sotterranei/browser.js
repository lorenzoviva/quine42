// T780 (ADR-0445): the places dug in the rock (dungeons, lairs, mines), looked at and walked with the keys in the browser. Loaded from the page's own
// origin (README.md): the CSP lets no eval in. Positions are tiles of the world; a place is said by its key, `cx,cy`.
(() => {
  const S = 18;
  const k = () => window.quine;
  const chunk = (key) => k().chunks.get(key);
  const tile = (x, y) => chunk(`${Math.floor(x / S)},${Math.floor(y / S)}`)?.tiles[(((y % S) + S) % S) * S + (((x % S) + S) % S)];
  const walks = (c) => c !== undefined && k().palette[c]?.solid === false;
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));

  /** Where the wanderer is: the carpet's offset and the steps taken on it. */
  const dove = () => {
    const p = k().wandererPos(), c = k().carpet();
    const x = c.ox + p.x, y = c.oy + p.y;
    return { x: +x.toFixed(2), y: +y.toFixed(2), luogo: `${Math.floor(x / S)},${Math.floor(y / S)}`, casella: tile(Math.floor(x), Math.floor(y)) };
  };
  /** Straight there, the carpet still. */
  const vai = (x, y) => {
    const c = k().carpet();
    c.active = false;
    Object.assign(k().wandererPos(), { x: 0, y: 0 });
    c.ox = x;
    c.oy = y;
  };
  /** The planned places whose environment lays a dungeon or a lair. */
  const luoghi = () =>
    [...k().chunks.values()].filter((c) => c.stage === 'planned' && /"shape":"(dungeon|lair)"/.test(JSON.stringify(k().content.layouts[c.plan?.layout]?.program ?? {})));
  const mappa = (key) => `${key} «${chunk(key).plan.place.name}»\n${Array.from({ length: S }, (_, y) => chunk(key).tiles.slice(y * S, y * S + S)).join('\n')}`;
  /** A print of the tiles of each place: the FNV-1a of its `tiles`, as of those in a recording of `lab/scripts/timbri-registra.ts`. */
  const impronte = () =>
    luoghi().map((c) => {
      let h = 2166136261;
      for (const ch of c.tiles) h = Math.imul(h ^ ch.codePointAt(0), 16777619) >>> 0;
      return [c.key, c.plan.stampPrograms ? 'programmi' : 'procedure', h.toString(16)];
    });

  /** The way over the tiles one walks, or null. */
  const via = (from, to) => {
    const id = (p) => p.join(',');
    const prev = new Map([[id(from), null]]);
    const queue = [from];
    for (let n = 0; n < queue.length && n < 6000; n++) {
      const [x, y] = queue[n];
      if (x === to[0] && y === to[1]) {
        const out = [];
        for (let at = id(to); at; at = prev.get(at)) out.unshift(at.split(',').map(Number));
        return out;
      }
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const p = [x + dx, y + dy];
        if (prev.has(id(p)) || !walks(tile(...p))) continue;
        prev.set(id(p), id([x, y]));
        queue.push(p);
      }
    }
    return null;
  };
  /** Walks there with the keys, tile by tile. `arrivato` false: something stands on the last tile, or `max` ran out (a heavy world is slow in a tab). */
  const cammina = async (to, max = 20000) => {
    const input = k().input, start = dove();
    const path = via([Math.floor(start.x), Math.floor(start.y)], to);
    if (!path) return { to, via: null };
    const t0 = performance.now();
    let late = false;
    for (const [tx, ty] of path) {
      while (!late) {
        const at = dove(), dx = tx + 0.5 - at.x, dy = ty + 0.5 - at.y;
        if (Math.abs(dx) < 0.22 && Math.abs(dy) < 0.22) break;
        input.setHeld('right', dx > 0.15);
        input.setHeld('left', dx < -0.15);
        input.setHeld('down', dy > 0.15);
        input.setHeld('up', dy < -0.15);
        await wait(15);
        late = performance.now() - t0 > max;
      }
    }
    for (const key of ['right', 'left', 'down', 'up']) input.setHeld(key, false);
    const end = dove();
    return { to, passi: path.length, arrivato: Math.floor(end.x) === to[0] && Math.floor(end.y) === to[1], x: end.x, y: end.y, s: +((performance.now() - t0) / 1000).toFixed(1) };
  };

  /** The halls of a place: the pieces of the terrain of its floor (`l`; the lair of the seed, `s`), a tile in the middle of each. */
  const sale = (key, floor = 'l') => {
    const [cx, cy] = key.split(',').map(Number), t = chunk(key).tiles;
    const seen = new Set(), out = [];
    for (let i = 0; i < S * S; i++) {
      if (t[i] !== floor || seen.has(i)) continue;
      const piece = [i];
      seen.add(i);
      for (let n = 0; n < piece.length; n++) for (const d of [1, -1, S, -S]) if (t[piece[n] + d] === floor && !seen.has(piece[n] + d)) (seen.add(piece[n] + d), piece.push(piece[n] + d));
      const mid = piece[piece.length >> 1];
      out.push({ caselle: piece.length, at: [cx * S + (mid % S), cy * S + Math.floor(mid / S)] });
    }
    return out;
  };
  /** From the ground before the way in, to every hall in turn, on foot. */
  const giro = async (key, floor = 'l') => {
    const [cx, cy] = key.split(',').map(Number), t = chunk(key).tiles, halls = sale(key, floor);
    if (!halls.length) return { key, sale: 0 };
    let way = null;
    for (let i = 0; i < S * S; i++) {
      // Not the code of the paths: a tunnel is one too.
      if (t[i] === floor || t[i] === k().pathCode() || k().palette[t[i]]?.layer !== 'ground' || !walks(t[i])) continue;
      const v = via(halls[0].at, [cx * S + (i % S), cy * S + Math.floor(i / S)]);
      if (v && (!way || v.length < way.length)) way = v;
    }
    if (!way) return { key, sale: halls.length, ingresso: null };
    vai(...way.at(-1).map((n) => n + 0.5));
    await wait(1500);
    const done = [];
    for (const h of halls) done.push(await cammina(h.at, 12000));
    return { key, da: way.at(-1), sale: halls.length, raggiunte: done.filter((d) => d.arrivato).length, dove: done };
  };
  /** Daylight, and the camera over a point: `alto` 26 a place, 60 nine of them. */
  const guarda = (x, y, alto = 26, pitch = 1.15) => {
    k().daylight = () => 1;
    Object.assign(window.view, { godMode: true, distance: alto, pitch, yaw: 0 });
    vai(x, y);
  };
  window.SCAVI = { dove, vai, guarda, luoghi, mappa, impronte, via, cammina, sale, giro };
})();
