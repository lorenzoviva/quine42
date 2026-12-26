// T817: helpers for the console of the page (README.md): what falls from the sky seen from a room, a light a module turns on and off at every tick,
// how much the screen flashes, a door from the way to the room. Loaded with <script src="/browser.js"> once copied into dist/ (the CSP forbids eval).
(() => {
  const ID = 'prova.schermo';
  const LOGIC = `local M = {}
local function s() return ecs.get(ecs.first("schermo_prova"), "schermo_prova") end
function M.ambient(key, value, x, y, amount) local ok, why = world.ambient_set(key, value, { x = x, y = y, amount = amount, seconds = 600 }) return ok and "ok" or why end
-- One lamp (or as many as \`n\`) turned on and off every \`every\` seconds.
function M.lamp(x, y, every, n, color) local c = s() c.x, c.y, c.every, c.n, c.color, c.t, c.on, c.run = x, y, every, n, color, 0, 0, 1 return "ok" end
function M.stop() s().run = 0 return "ok" end
function M.update(dt)
  local c = s()
  if not c then return end
  for i = 1, 8 do
    local id = c["l" .. i]
    if c.run == 1 and i <= c.n and not (id and id > 0) then c["l" .. i] = ecs.spawn({ pos = { x = c.x + (i - 1) * 0.6, y = c.y }, light = { radius = 8, lit = false, color = c.color } }) end
  end
  if c.run ~= 1 then return end
  c.t = c.t + dt
  if c.t < c.every then return end
  c.t, c.on = 0, 1 - c.on
  for i = 1, c.n do ecs.set(c["l" .. i], "light", { radius = 8, lit = c.on == 1, color = c.color }) end
end
return M
`;
  const k = () => window.session?.k ?? window.quine ?? window.rune?.k ?? window.rune;
  const v = () => window.view;
  const S = (window.SCHERMO = {
    k,
    /** Writes the module (the code before the manifest). */
    mette: () =>
      Object.entries({
        [`modules/${ID}/logic.lua`]: LOGIC,
        [`modules/${ID}/manifest.json`]: `${JSON.stringify({ id: ID, name: 'prova a schermo', kind: 'system', version: '0.1.0', origin: 'esempio', logic: 'logic.lua', order: 90, singleton: { schermo_prova: { run: 0, t: 0, on: 0, n: 0 } } }, null, 2)}\n`,
      }).map(([p, t]) => k().saveFile(p, t).errors),
    run: (fn, ...a) => k().runModule(ID, fn, ...a).value,
    /** What falls here, 0-1: rain, snow, ash, dust (undefined: nothing more). */
    cade(kind, amount = 1) {
      const p = k().wandererCarpet();
      return S.run('ambient', 'precip', kind, p.x, p.y, amount);
    },
    /** The wanderer never starves; the light of noon, or of the hour `day` (0 night - 1). */
    tieni(day = 1) {
      clearInterval(S.keeper);
      S.keeper = setInterval(() => {
        for (const id of k().ecs.query('needs')) for (const f of ['hunger', 'thirst', 'energy', 'health', 'oxygen']) if (typeof k().ecs.get(id, 'needs')[f] === 'number') k().ecs.get(id, 'needs')[f] = 100;
      }, 1000);
      k().daylight = () => day;
    },
    /** The wanderer at a tile of the world, the carpet stopped. */
    vai(x, y) {
      const c = k().carpet(), p = k().wandererPos();
      c.active = false;
      Object.assign(p, { x: 0, y: 0 });
      delete p.z;
      Object.assign(c, { ox: x, oy: y });
      return [x, y];
    },
    /** The buildings in sight of the kernel: which, where, how far. */
    case: () =>
      k().ecs.query('structure', 'pos').map((id) => {
        const p = k().ecs.get(id, 'pos'), c = k().wandererCarpet();
        return { id, model: k().ecs.get(id, 'form')?.model, x: p.x, y: p.y, d: Math.round(Math.hypot(p.x - c.x, p.y - c.y)), dentro: k().interiorPoints(id).length };
      }).sort((a, b) => a.d - b.d),
    /** `n` steps of the world and of the drawing, one after the other (the tab's own pace is not needed). */
    passi(n = 60, dt = 1 / 60) {
      for (let i = 0; i < n; i++) {
        k().tick(dt);
        v().render(dt);
      }
    },
    /**
     * The mean relative luminance (WCAG) of the middle of the screen, frame by frame for `seconds`, and how many flashes are in the worst second:
     * pairs of opposite changes of at least `least` (WCAG: 0.1), the darker under 0.8. `ogni(f)` is called before every frame.
     */
    lampeggia(seconds = 4, { least = 0.1, half = 60, dt = 1 / 60, ogni } = {}) {
      const gl = v().gl.getContext(), W = gl.drawingBufferWidth, H = gl.drawingBufferHeight, n = half * 2, px = new Uint8Array(n * n * 4);
      const lin = Array.from({ length: 256 }, (_, i) => (i / 255 <= 0.04045 ? i / 255 / 12.92 : ((i / 255 + 0.055) / 1.055) ** 2.4));
      const lum = [];
      // The strong lights are counted by the clock of the page: here it goes on as the frames do.
      const clock = performance.now, t0 = performance.now();
      for (let f = 0; f < seconds / dt; f++) {
        performance.now = () => t0 + f * dt * 1000;
        ogni?.(f);
        k().tick(dt);
        v().render(dt);
        gl.readPixels((W >> 1) - half, (H >> 1) - half, n, n, gl.RGBA, gl.UNSIGNED_BYTE, px);
        let s = 0;
        for (let i = 0; i < px.length; i += 4) s += 0.2126 * lin[px[i]] + 0.7152 * lin[px[i + 1]] + 0.0722 * lin[px[i + 2]];
        lum.push(s / (n * n));
      }
      delete performance.now;
      if (performance.now !== clock) performance.now = clock;
      return { ...S.conta(lum, dt, least), min: Math.min(...lum), max: Math.max(...lum), lum };
    },
    conta(lum, dt, least) {
      // The turning points of the curve, a turn being a change of `least` from the last extreme.
      const turns = [];
      let lo = lum[0], hi = lum[0], way = 0;
      lum.forEach((l, i) => {
        if (way <= 0 && l - lo >= least && lo < 0.8) turns.push(i), (way = 1), (hi = l);
        else if (way >= 0 && hi - l >= least && l < 0.8) turns.push(i), (way = -1), (lo = l);
        lo = Math.min(lo, l);
        hi = Math.max(hi, l);

      });
      const per = Math.round(1 / dt);
      const worst = turns.reduce((m, t) => Math.max(m, turns.filter((o) => o >= t && o - t < per).length), 0);
      return { cambi: turns.length, lampiAlSecondo: worst / 2 };
    },
    /** The houses of a place ("cx,cy"): which, their doors, the tiles before and behind each (code, floor), what stands within 1.3 tiles. */
    luogo(key) {
      const K = k(), S2 = K.config.chunkSize, [cx, cy] = key.split(',').map(Number);
      return K.ecs.query('structure', 'pos', 'origin').filter((id) => String(K.ecs.get(id, 'origin').key).startsWith(key + '#')).map((id) => {
        const p = K.ecs.get(id, 'pos');
        const doors = S.porte(id).map((d) => {
          const side = Math.sign((p.x - d.x) * d.nx + (p.y - d.y) * d.ny) || 1;
          const at = (t) => [d.x + d.nx * side * t, d.y + d.ny * side * t];
          const tile = (t) => { const [x, y] = at(t); const c = K.tileAt(Math.floor(x), Math.floor(y)); return [Math.floor(x) - cx * S2, Math.floor(y) - cy * S2, c, K.palette[c]?.id ?? K.palette[c]?.name, +K.floorAsWay(x, y).toFixed(2)]; };
          return { key: d.key, x: +d.x.toFixed(2), y: +d.y.toFixed(2), half: d.half, open: d.open, floor: d.floor, fuori: at(-1.3), dentro: at(1), caselle: [tile(-2.2), tile(-1.2), tile(-0.6), tile(0.7)], cose: d.cose };
        });
        return { id, key: K.ecs.get(id, 'origin').key, model: K.ecs.get(id, 'form')?.model, x: p.x, y: p.y, dentro: K.interiorPoints(id).length, doors };
      });
    },
    porte(id) {
      const K = k(), owner = K.solidOwners?.get(id);
      const spots = owner && typeof owner === 'object' ? K.doorSpotsOf(owner) : [];
      return spots.map((d) => ({
        ...d,
        cose: K.ecs.query('pos', 'body').filter((e) => e !== id && !K.ecs.has(e, 'mind') && Math.hypot(K.ecs.get(e, 'pos').x - d.x, K.ecs.get(e, 'pos').y - d.y) < 1.3).map((e) => [K.ecs.get(e, 'module')?.id ?? K.ecs.get(e, 'form')?.model, +K.ecs.get(e, 'pos').x.toFixed(2), +K.ecs.get(e, 'pos').y.toFixed(2), K.ecs.get(e, 'body').solid]),
      }));
    },
    /** Every quarter of a tile one reaches on foot from a point within 9 tiles, the doors open, no step over the walkable one nor water: from it, the way to one. */
    onda(from, r = 0.22, most = 12000) {
      const K = k(), q = 4, key = (a, b, z) => a + ',' + b + ',' + Math.round(z * 2), a0 = Math.round(from.x * q), b0 = Math.round(from.y * q);
      const z0 = K.floorAsWay(from.x, from.y);
      const dry = (x, y) => K.palette[K.tileAt(Math.floor(x), Math.floor(y))]?.layer !== 'liquid';
      const open = [[a0, b0, z0]], came = new Map([[key(a0, b0, z0), undefined]]);
      for (let n = 0; n < open.length && n < most; n++) {
        const [a, b, z] = open[n];
        for (const [da, db] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
          const x = (a + da) / q, y = (b + db) / q;
          if (Math.hypot(x - from.x, y - from.y) > 9 || !dry(x, y) || !K.freeAsWay(x, y, r, z)) continue;
          const h = K.floorAsWay(x, y, z);
          if (Math.abs(h - z) > 0.55) continue;
          const c = key(a + da, b + db, h);
          if (came.has(c)) continue;
          came.set(c, key(a, b, z));
          open.push([a + da, b + db, h]);
        }
      }
      return (to) => {
        const at = [...came.keys()].map((c) => [c, Math.hypot(+c.split(',')[0] / q - to.x, +c.split(',')[1] / q - to.y)]).sort((a, b) => a[1] - b[1])[0];
        if (!at || at[1] > 0.3) return undefined;
        const way = [];
        for (let c = at[0]; c; c = came.get(c)) way.unshift({ x: +c.split(',')[0] / q, y: +c.split(',')[1] / q });
        return way;
      };
    },
    /**
     * Every house of the places here, door by door on the ground: the water within three tiles of the door, the things within a tile and a third, the
     * points of the floor one reaches on foot from before the door and from outside (two tiles further). `secca`: the ways out in the four directions.
     */
    tutte() {
      const K = k(), wet = (x, y) => K.palette[K.tileAt(Math.floor(x), Math.floor(y))]?.layer === 'liquid';
      return K.ecs.query('structure', 'pos', 'origin').filter((id) => !/complex/.test(K.ecs.get(id, 'form')?.model ?? '') && K.interiorPoints(id).length).flatMap((id) => {
        const key = String(K.ecs.get(id, 'origin').key), h = S.luogo(key.split('#')[0]).find((e) => e.id === id), pts = K.interiorPoints(id);
        return h.doors.filter((d) => d.floor - K.groundAt(d.x, d.y) < 0.6).map((d) => {
          const [fx, fy] = d.fuori, water = [];
          for (let y = -3; y <= 3; y++) for (let x = -3; x <= 3; x++) if (wet(d.x + x, d.y + y)) water.push([x, y]);
          const to = S.onda({ x: fx, y: fy }), far = [[5, 0], [-5, 0], [0, 5], [0, -5]].filter(([x, y]) => to({ x: fx + x, y: fy + y })).length;
          return { key, id, model: h.model, door: d.key, x: d.x, y: d.y, acqua: water.length, cose: d.cose.length, solide: d.cose.filter((c) => c[3]).map((c) => c[0]), punti: pts.length, raggiunti: pts.map(to).filter(Boolean).length, lontano: far };
        });
      });
    },
    /**
     * Into a house by its door with the keys: from a tile and a half before it, straight on for a second, the door opened if it is shut (as «Apri la
     * porta» does). Whether one is inside at the end, how many points of its floor one reaches on foot from `from` (a tile, or six tiles before the door).
     */
    async entra(id, n = 0, from) {
      const K = k(), h = S.luogo(String(K.ecs.get(id, 'origin').key).split('#')[0]).find((e) => e.id === id), d = h?.doors[n];
      if (!d) return 'nessuna porta';
      const [fx, fy] = d.fuori, pts = K.interiorPoints(id).filter((p) => Math.abs(K.floorAsWay(p.x, p.y, d.floor) - d.floor) < 0.6);
      const out = from ?? { x: d.x + (fx - d.x) * 3, y: d.y + (fy - d.y) * 3 };
      const reached = (p) => pts.map(S.onda(p)).filter(Boolean).length;
      const found = { punti: pts.length, daSoglia: reached({ x: fx, y: fy }), daFuori: reached(out) };
      S.vai(fx, fy);
      await new Promise((r) => setTimeout(r, 1200));
      const shut = S.porte(id)[n];
      if (!shut.open) K.setDoorOf(shut, true, K.wandererEntity);
      await new Promise((r) => setTimeout(r, 1500));
      K.carpet().active = true;
      const dx = d.x - fx, dy = d.y - fy, code = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'KeyD' : 'KeyA') : dy > 0 ? 'KeyS' : 'KeyW';
      window.dispatchEvent(new KeyboardEvent('keydown', { code }));
      for (let i = 0; i < 60; i++) await new Promise((r) => requestAnimationFrame(r));
      window.dispatchEvent(new KeyboardEvent('keyup', { code }));
      const p = K.wandererCarpet();
      return { ...found, chiusa: !shut.open, x: +p.x.toFixed(2), y: +p.y.toFixed(2), oltre: +(((p.x - d.x) * dx + (p.y - d.y) * dy) / Math.hypot(dx, dy)).toFixed(2), dentro: K.structureAt(p.x, p.y) === id };
    },
  });
  return 'SCHERMO';
})();
