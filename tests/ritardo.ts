// T767: a delay between the server and its clients, for the tests of what moves in a multiplayer game. In the other tests what is said arrives
// in the same frame (`fakeLink`): a server and a mirror that go at the same pace, as on no network. Here every message waits on a **wire** with
// a clock of its own, in the order it was sent (a WebSocket never overtakes): so long to the server, so long to the client, and something more
// now and then (`jitter`: from a seed, the same at every run). Used by `ritardo-pianale.test.ts`.
import { Kernel } from '../src/kernel/kernel';
import { MockAiModels } from '../src/kernel/ai/mock';
import { memoryStore } from '../src/kernel/repo';
import type { ClientLink, ServerLink } from '../src/session/protocol';
import { SessionClient } from '../src/session/client';
import type { SessionServer } from '../src/session/server';
import { ThinClient } from '../src/session/thin';
import { DT } from './fleet';

/** How long a message takes (seconds): to the server, to the client, and how much more at most, drawn for each. */
export interface Delay {
  up: number;
  down: number;
  jitter: number;
}

export class Wire {
  now = 0;
  private shut = 0;
  private ways: Array<{ last: number; held: Array<{ at: number; go: () => void }> }> = [];
  private draw = 1;

  /** From 0 to 1, the next of its own series. */
  private next(): number {
    this.draw = (Math.imul(this.draw, 48271) >>> 0) % 2147483647;
    return this.draw / 2147483647;
  }

  /** A way messages go one after the other, each `base` seconds and up to `jitter` more. */
  way(base: number, jitter: number): (go: () => void) => void {
    const w = { last: 0, held: [] as Array<{ at: number; go: () => void }> };
    this.ways.push(w);
    return (go) => {
      w.last = Math.max(w.last, this.now + base + this.next() * jitter);
      w.held.push({ at: w.last, go });
    };
  }

  /** Nothing gets to anybody for so long (a world that holds its turn, a network that stutters); then all of it, in its order. */
  hold(seconds: number): void {
    this.shut = Math.max(this.shut, this.now + seconds);
  }

  /** The time goes on: what has got there is heard. */
  step(dt: number): void {
    this.now += dt;
    if (this.now < this.shut) return;
    for (const w of this.ways) while (w.held.length && w.held[0].at <= this.now + 1e-9) w.held.shift()!.go();
  }

  /** The two ends of a link over this wire; what crosses it is JSON, as on the wire. */
  link(delay: Delay): { server: ServerLink; client: ClientLink } {
    const up = this.way(delay.up, delay.jitter), down = this.way(delay.down, delay.jitter);
    const toServer: Array<(m: never) => void> = [], toClient: Array<(m: never) => void> = [];
    const end = (say: (go: () => void) => void, heard: Array<(m: never) => void>, hear: Array<(m: never) => void>) => ({
      send: (m: unknown) => {
        const wire = JSON.stringify(m);
        say(() => heard.forEach((f) => f(JSON.parse(wire) as never)));
      },
      onMessage: (fn: (m: never) => void) => void hear.push(fn),
      onClose: () => undefined,
      close: () => undefined,
    });
    return { server: end(down, toClient, toServer) as ServerLink, client: end(up, toServer, toClient) as ClientLink };
  }
}

/** A wanderer with a client of their own on the other side of a wire. */
export async function lateThin(server: SessionServer, wire: Wire, id: string, name: string, delay: Delay): Promise<ThinClient> {
  const ends = wire.link(delay);
  server.connect(ends.server);
  const session = new SessionClient(ends.client, { id, name });
  let ready = false;
  void session.ready.then(() => (ready = true));
  for (let i = 0; i < 600 && !ready; i++) {
    wire.step(DT);
    server.tick(DT);
    await new Promise((r) => setTimeout(r, 0));
  }
  const k = await Kernel.boot({ files: session.files, store: memoryStore(), ai: new MockAiModels(), mirror: true });
  return new ThinClient(k, session);
}

/** The frames of the world and of its clients, a wire between them. */
export async function lateRun(server: SessionServer, wire: Wire, clients: ThinClient[], frames: number, each?: () => void): Promise<void> {
  for (let i = 0; i < frames; i++) {
    wire.step(DT);
    for (const c of clients) {
      c.k.tick(DT);
      c.frame(DT);
    }
    server.tick(DT);
    if (i % 10 === 0) await new Promise((r) => setTimeout(r, 0));
    each?.();
  }
}
