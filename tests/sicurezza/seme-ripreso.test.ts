// Taking a file back from the seed in a world of many (T772, ADR-0423; rules 8b, 8f): the message carries only a path, the seed is the one of
// the world's process, and only the master is heard; a player's client neither has the list nor the files it is made from.

import { describe, expect, it, vi } from 'vitest';
import { MockAiModels } from '../../src/kernel/ai/mock';
import { bundledFiles } from '../../src/kernel/bundle';
import { Kernel } from '../../src/kernel/kernel';
import { memoryStore } from '../../src/kernel/repo';
import type { FileMap } from '../../src/kernel/types';
import { SEED_FILE, seedHashes } from '../../src/kernel/universes';
import { KERNEL_VERSION } from '../../src/kernel/version';
import { SessionClient } from '../../src/session/client';
import { fakeLink } from '../../src/session/protocol';
import { SessionServer } from '../../src/session/server';
import { ThinClient } from '../../src/session/thin';

const DT = 1 / 60;
const WORK = 'modules/sys.work/logic.lua';
const FIRE = 'modules/sys.fire/logic.lua';
const mine = `${bundledFiles[WORK]}\n-- mio\n`;
const files: FileMap = {
  ...bundledFiles,
  'universe.json': JSON.stringify({ ...JSON.parse(bundledFiles['universe.json']), kernel: KERNEL_VERSION, game: { mode: 'multiplayer', death: 3 } }, null, 2) + '\n',
  [SEED_FILE]: JSON.stringify(seedHashes(bundledFiles), null, 1) + '\n',
  [WORK]: mine,
};

async function thin(server: SessionServer, id: string): Promise<ThinClient> {
  const { server: s, client } = fakeLink();
  server.connect(s);
  const session = new SessionClient(client, { id });
  await session.ready;
  return new ThinClient(await Kernel.boot({ files: session.files, seed: bundledFiles, store: memoryStore(), ai: new MockAiModels(), mirror: true }), session);
}
const run = (server: SessionServer, clients: ThinClient[], frames: number) => {
  for (let i = 0; i < frames; i++) {
    for (const c of clients) {
      c.k.tick(DT);
      c.frame(DT);
    }
    server.tick(DT);
  }
};
async function until<T>(server: SessionServer, clients: ThinClient[], p: Promise<T>): Promise<T> {
  let out: { v: T } | undefined;
  void p.then((v) => (out = { v }));
  for (let i = 0; i < 400 && !out; i++) {
    run(server, clients, 2);
    await new Promise((r) => setTimeout(r, 0));
  }
  return out!.v;
}

describe('riprendere un file dal seme in molti', () => {
  it('V-067 chi non è il master non riprende niente; il master sì, e il mondo lo dice a tutti', async () => {
    const world = await Kernel.boot({ files, seed: bundledFiles, store: memoryStore(), ai: new MockAiModels() });
    const server = new SessionServer(world);
    const master = await thin(server, 'me');
    const anna = await thin(server, 'anna');
    const all = [master, anna];
    run(server, all, 4);
    const head = world.repo.head().id;
    const spy = vi.spyOn(world, 'takeFromSeed');

    // Not with the message, not through the kernel of their tab, not by name in the world's.
    expect(await until(server, all, anna.session.act({ t: 'seed', path: WORK }))).toMatchObject({ ok: false, reason: expect.stringMatching(/solo il master/) });
    expect(spy).not.toHaveBeenCalled();
    expect(await anna.k.takeFromSeed(WORK)).toMatchObject({ ok: false });
    expect(await world.takeFromSeed(WORK, 'anna')).toMatchObject({ ok: false, reason: expect.stringMatching(/solo il master/) });
    // Nor do they get the hashes of the seed, the code or a fault about it.
    expect(anna.session.files[SEED_FILE]).toBeUndefined();
    expect(anna.k.faults.list().filter((f) => f.key.startsWith('seed:'))).toEqual([]);

    // What does not read, what the seed has not and what is the world's own are refused; nothing is written.
    for (const path of [7, null, {}, '', '../universe.json', '__proto__', 'universe.json', 'world/bible.json', 'x'.repeat(500)])
      expect((await until(server, all, master.session.act({ t: 'seed', path } as never))).ok, String(path)).toBe(false);
    expect(world.files[WORK]).toBe(mine);
    expect(world.repo.head().id).toBe(head);

    // The master sees it on their mirror and takes it back in the world.
    expect(master.k.seedView()?.rows).toContainEqual({ path: WORK, state: 'rewritten' });
    expect(master.k.faults.list().filter((f) => f.key.startsWith('seed:'))).toEqual([]);
    expect(await until(server, all, master.k.takeFromSeed(WORK))).toMatchObject({ ok: true, text: expect.stringMatching(/di nuovo quello del seme/) });
    expect(world.files[WORK]).toBe(bundledFiles[WORK]);
    expect(world.repo.head()).toMatchObject({ author: 'kernel', message: `il master riprende dal seme: ${WORK}` });
    run(server, all, 12);
    expect(master.k.files[WORK]).toBe(bundledFiles[WORK]);
    expect(master.k.seedView()?.rows.map((r) => r.path)).not.toContain(WORK);

    // What the master changed on their own branch is not the world's to take back: publish it or go back first.
    master.k.saveFile(FIRE, `${bundledFiles[FIRE]}\n-- ramo\n`);
    expect(await until(server, all, master.k.takeFromSeed(FIRE))).toMatchObject({ ok: false, reason: expect.stringMatching(/tuo ramo/) });
  }, 120_000);
});
