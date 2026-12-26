// T820 in the browser: three of the houses sent back for their cellar, entered, gone down and come up again on foot with the kernel's own collision.
// Copied into dist/ with the helpers of T714 (`lab/banco/sottosuolo-t714/console.js`) and loaded as scripts of the page (its CSP forbids `eval`):
//   for (const f of ['t714.js', 't820.js']) document.head.append(Object.assign(document.createElement('script'), { src: '/' + f }));
//   T820.place('prova-04ikut', 1)            // on flat ground beside the wanderer: when T820.at is there, wait for the form
//   T820.go().then((r) => (T820.last = r))   // from the front of the door down to the cellar and back; read T820.last after
window.T820 = {
  /** Flat, dry, free ground for a house of `size` tiles, the nearest to (x, y) in a spiral. */
  flat(x, y, size = 9) {
    const k = window.quine, h = size / 2;
    for (let r = 0; r < 60; r++)
      for (let a = 0; a < Math.max(1, r * 8); a++) {
        const t = (a / Math.max(1, r * 8)) * 2 * Math.PI, cx = Math.round(x + r * Math.cos(t)), cy = Math.round(y + r * Math.sin(t));
        const g = k.groundAt(cx, cy);
        let ok = Number.isFinite(g);
        for (let dy = -h; dy <= h && ok; dy++) for (let dx = -h; dx <= h && ok; dx++) if (k.groundAt(cx + dx, cy + dy) !== g || k.swimsAt(cx + dx, cy + dy) || !k.bodyFree(cx + dx, cy + dy, 0.3)) ok = false;
        if (ok) return { x: cx, y: cy };
      }
    return undefined;
  },
  /** The wanderer (the tappeto stopped) at a point of the world, at a height. */
  put(x, y, z) {
    const k = window.quine, c = k.carpet();
    c.active = false;
    Object.assign(c, { ox: x, oy: y });
    Object.assign(k.wandererPos(), { x: 0, y: 0, z: z ?? k.floorAt(x, y, k.groundAt(x, y)) });
    for (const e of k.ecs.query('needs')) Object.assign(k.ecs.get(e, 'needs'), { hunger: 100, thirst: 100, sleep: 100 });
  },
  place(model, seed, near) {
    const k = window.quine, p = near ?? window.T820.flat(k.wandererCarpet().x, k.wandererCarpet().y);
    if (!p) return 'nessun prato piano';
    const id = k.ecs.spawn({ pos: { x: p.x, y: p.y, z: k.groundAt(p.x, p.y) }, glyph: { ch: 'H', color: '#ffffff' }, body: { r: 1, solid: true }, form: { model, seed, yaw: 0 }, structure: { concept: model, class: 'structure' } });
    window.T820.id = id;
    window.T820.at = p;
    window.T820.put(p.x, p.y + 5);
    return { id, ...p };
  },
  form() {
    const k = window.quine, fc = k.ecs.get(window.T820.id, 'form');
    return k.forms.get(fc.model, fc.seed, fc.tint, fc.stratum);
  },
  /** The doors open (the action of the model), then on foot: from the front of the house down to the cellar's floor, and back out. */
  async go() {
    const k = window.quine, { x, y } = window.T820.at, f = window.T820.form(), g = k.groundAt(x, y);
    const half = f.result.grid.X / f.vpt / 2, box = [x - half - 1, y - half - 1, x + half + 1, y + half + 2];
    const deep = g - f.base / f.vpt + 0.2;
    const down = await window.T714.bfs({ x, y: y + half + 0.5 }, (c) => c.z < deep, box, 1 / 16);
    if (!down.found) return { down: false, seen: down.seen };
    const there = await window.T714.walk(down.path);
    window.T820.path = down.path;
    window.T820.cellar = there.end;
    // How much of the cellar's floor one walks to from there.
    await window.T714.bfs(down.path.at(-1), () => false, box, 1 / 8);
    const floor = [...window.T714.lastSeen.values()].filter((c) => c.z < deep).length / 64;
    const up = await window.T714.walk([...down.path].reverse());
    return { down: true, depth: +(g - there.end.z).toFixed(2), worst: +there.worst.toFixed(3), cellarTiles: +floor.toFixed(1), up: Math.hypot(up.end.x - down.path[0].x, up.end.y - down.path[0].y) < 0.05, underground: k.underground?.() ?? undefined };
  },
};
