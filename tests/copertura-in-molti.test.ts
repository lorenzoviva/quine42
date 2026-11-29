// How the ground looks in a match of many (T600): the fields of only how a terrain looks (the grain, the cover, the inset, the line, what
// the wind takes from it, and the cut, by which the client knows a terrain that digs takes no inset by its name) and the master's switch of
// the cover by the name reach a thin client, which scatters and draws them as the server's kernel would; nothing that is not how it looks
// travels with them (rule 8f, ADR-0109).

import { describe, expect, it } from 'vitest';
import { Kernel } from '../src/kernel/kernel';
import { bundledFiles } from '../src/kernel/bundle';
import { memoryStore } from '../src/kernel/repo';
import { MockAiModels } from '../src/kernel/ai/mock';
import { grainOf } from '../src/kernel/grain';
import { insetOf } from '../src/kernel/inset';
import { isLine } from '../src/kernel/align';
import { playerFiles } from '../src/session/files';
import { fakeLink } from '../src/session/protocol';
import { SessionServer } from '../src/session/server';
import { SessionClient } from '../src/session/client';
import { ThinClient } from '../src/session/thin';
import type { FileMap } from '../src/kernel/types';

const DT = 1 / 60;
const TERRAIN = 'modules/world.terrain/manifest.json';

/**
 * The seed in a match of many, its terrains saying what their names would not: the meadow only stones, the sand nothing (the master turned the
 * cover by the name off), the path a grain and an inset of its own, the ploughed field a ditch that digs, the fence no line; the sown field
 * ripens (not how it looks: it stays home).
 */
function files(): FileMap {
  const cfg = JSON.parse(bundledFiles['universe.json']!);
  const m = JSON.parse(bundledFiles[TERRAIN]!);
  m.coverByName = false;
  m.tiles.g.cover = [{ model: 'cover-stones', density: 3 }];
  m.tiles.g.windborne = [{ kind: 'pollen', rate: 0.3 }];
  delete m.tiles.s.cover;
  m.tiles.p.grain = { color: '#aa2211', density: 0.5 };
  m.tiles.p.inset = -0.05;
  m.tiles.m.name = 'fosso arato';
  m.tiles.m.cut = 1;
  m.tiles.c.align = 'none';
  m.tiles.e.ripens = { after: 3, in: 'u' };
  return { ...bundledFiles, 'universe.json': JSON.stringify({ ...cfg, game: { mode: 'multiplayer', death: 3 } }, null, 2) + '\n', [TERRAIN]: JSON.stringify(m, null, 1) };
}

async function boot(f: FileMap): Promise<Kernel> {
  const k = await Kernel.boot({ files: f, store: memoryStore(), ai: new MockAiModels() });
  for (let i = 0; i < 120 && k.chunks.get('0,0')?.stage !== 'planned'; i++) {
    k.tick(DT);
    await new Promise((r) => setTimeout(r, 15));
  }
  k.tick(DT);
  return k;
}

describe('la copertura e l’aspetto dei terreni in molti (T600)', () => {
  it('i file del client portano i campi dell’aspetto e l’interruttore del master, e niente che non sia aspetto', () => {
    const shown = JSON.parse(playerFiles(files())[TERRAIN]!);
    expect(shown.coverByName).toBe(false);
    expect(shown.tiles.g.cover).toEqual([{ model: 'cover-stones', density: 3 }]);
    expect(shown.tiles.g.windborne).toEqual([{ kind: 'pollen', rate: 0.3 }]);
    expect(shown.tiles.p).toMatchObject({ grain: { color: '#aa2211', density: 0.5 }, inset: -0.05 });
    expect(shown.tiles.m.cut).toBe(1);
    expect(shown.tiles.c).toMatchObject({ align: 'none', model: 'arm-fence' });
    expect(shown.tiles.e.ripens).toBeUndefined();
    // The program of the terrains and its strata stay on the server.
    expect(shown.layouts).toBeUndefined();
    expect(shown.strata).toBeUndefined();
  });

  it('il client sottile sparge e disegna la copertura del server, la grana, il rientro e le linee come il server', async () => {
    const k = await boot(files());
    const server = new SessionServer(k);
    const { server: s, client: c } = fakeLink();
    server.connect(s);
    const session = new SessionClient(c, { id: 'anna' });
    await session.ready;
    const mirror = await Kernel.boot({ files: session.files, store: memoryStore(), ai: new MockAiModels(), mirror: true });
    const thin = new ThinClient(mirror, session);
    for (let i = 0; i < 90; i++) {
      thin.k.tick(DT);
      thin.frame(DT);
      server.tick(DT);
      if (i % 10 === 0) await new Promise((r) => setTimeout(r, 5));
    }
    // How every terrain looks, as the renderer reads it from the palette.
    for (const code of Object.keys(k.palette)) {
      expect(mirror.coverKinds(code), `copertura ${code}`).toEqual(k.coverKinds(code));
      expect(grainOf(mirror.palette[code]), `grana ${code}`).toEqual(grainOf(k.palette[code]));
      expect(insetOf(mirror.palette[code], code), `rientro ${code}`).toBe(insetOf(k.palette[code], code));
      expect(isLine(mirror.palette[code], code), `linea ${code}`).toBe(isLine(k.palette[code], code));
      expect(mirror.shedding(code), `vento ${code}`).toEqual(k.shedding(code));
    }
    // What the names would have said is not what the server draws: the fields made the difference.
    expect(mirror.coverKinds('g')).toEqual([{ model: 'cover-stones', density: 3 }]);
    expect(mirror.coverKinds('s')).toBeUndefined();
    expect(insetOf(mirror.palette.m, 'm')).toBe(0);
    expect(isLine(mirror.palette.c, 'c')).toBe(false);
    // The instances on the tiles of the places both have planned, near the wanderer (the server sends the things of the world within
    // `near`, and the cover is drawn where they are as they come): the same, solid things baring the same tiles once their forms have come on
    // both sides. Not the tiles of the runes on the ground: they have no `pos`, and today they do not reach a client (found by T600).
    const S = k.config.chunkSize;
    const at = k.wandererAt('anna')!;
    const seenFrom = server.near - 6;
    const compare = () => {
      const both = [...k.chunks.values()].filter((ch) => ch.stage === 'planned' && mirror.chunks.get(ch.key)?.stage === 'planned');
      const differ: string[] = [];
      let seen = 0;
      for (const ch of both)
        for (let r = 0; r < S; r++)
          for (let col = 0; col < S; col++) {
            const x = ch.cx * S + col, y = ch.cy * S + r;
            if (Math.abs(x + 0.5 - at.x) > seenFrom || Math.abs(y + 0.5 - at.y) > seenFrom || k.runeTiles.has(`${x},${y}`)) continue;
            const there = k.coverAt(x, y);
            seen += there.length;
            if (JSON.stringify(mirror.coverAt(x, y)) !== JSON.stringify(there)) differ.push(`${x},${y}`);
          }
      return { places: both.length, seen, differ };
    };
    let now = compare();
    for (let i = 0; i < 100 && now.differ.length; i++) {
      thin.k.tick(DT);
      thin.frame(DT);
      server.tick(DT);
      await new Promise((r) => setTimeout(r, 20));
      now = compare();
    }
    expect(now.places).toBeGreaterThan(0);
    expect(now.seen).toBeGreaterThan(0);
    expect(now.differ).toEqual([]);
    // A rune on the ground, as the server would send it: the mirror never draws the cover over it.
    const bare = [...Array(2 * seenFrom).keys()].flatMap((dy) => [...Array(2 * seenFrom).keys()].map((dx) => [Math.floor(at.x) - seenFrom + dx, Math.floor(at.y) - seenFrom + dy] as const)).find(([x, y]) => mirror.coverAt(x, y).length > 0)!;
    expect(bare).toBeDefined();
    mirror.ecs.spawn({ pos: { x: bare[0] + 0.5, y: bare[1] + 0.5 }, rune: { token: 'x', col: bare[0], row: bare[1], source: 'gen', origin: 'prova' } });
    thin.k.tick(DT);
    expect(mirror.runeTiles.has(`${bare[0]},${bare[1]}`)).toBe(true);
    expect(mirror.coverAt(bare[0], bare[1])).toEqual([]);
  }, 180_000);

  it('una copertura cambiata a mondo acceso arriva al client col commit', async () => {
    const k = await boot(files());
    const server = new SessionServer(k);
    const { server: s, client: c } = fakeLink();
    server.connect(s);
    const session = new SessionClient(c, { id: 'anna' });
    await session.ready;
    const mirror = await Kernel.boot({ files: session.files, store: memoryStore(), ai: new MockAiModels(), mirror: true });
    const thin = new ThinClient(mirror, session);
    const r = k.setCover('m', [{ model: 'cover-wheat', density: 2 }]);
    expect(r.ok).toBe(true);
    for (let i = 0; i < 60 && !mirror.coverKinds('m'); i++) {
      thin.k.tick(DT);
      thin.frame(DT);
      server.tick(DT);
      await new Promise((res) => setTimeout(res, 10));
    }
    expect(mirror.coverKinds('m')).toEqual([{ model: 'cover-wheat', density: 2 }]);
  }, 180_000);
});
