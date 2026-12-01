// The editor's debugger in a worker of its own (T520): the run waits here between two commands, its grid and its nodes as they are (the
// render's worker keeps nothing). A goal goes in slices of a few tens of milliseconds, so that «Pausa» reaches it between two of them;
// every stop sends the state (`DebugState`, plain data) and the mesh of the grid of now.

import { Mj3Error, type Vec3 } from '../../src/mj/engine';
import { MjDebugger, type DebugGoal, type DebugMatches, type DebugState } from '../../src/mj/debug';
import { meshVoxels, type MeshData } from '../../src/mj/mesh';
import { assistantPhoto, assistantVoxels, type AssistantPhoto } from '../../src/mj/assistantAttachments';
import { countSolidVoxels } from './playback';
import { extractLineFromError } from './syntax';

export type DebugRequest =
  | { id: number; kind: 'open'; xml: string; seed: number; vpt: number; size?: Vec3; files?: Record<string, string>; steps?: number }
  | { id: number; kind: 'go'; goal: DebugGoal }
  | { id: number; kind: 'matches'; nodes: number[] }
  | { id: number; kind: 'pause' }
  /** The assistant's attachments of the grid of now (T628): the photo at that longest side, the voxels in text. */
  | { id: number; kind: 'attach'; photo?: number; voxels?: boolean };

export type DebugResponse =
  | { id: number; kind: 'state'; state: DebugState; mesh: MeshData; solidCount: number; breakable: number[]; ms: number }
  | { id: number; kind: 'progress'; step: number; actions: number }
  | { id: number; kind: 'matches'; step: number; matches: DebugMatches[] }
  | { id: number; kind: 'attach'; step: number; photo?: AssistantPhoto; voxels?: string }
  | { id: number; kind: 'error'; error: string; errorLine: number };

/** Milliseconds a goal goes before it looks at the messages (a «Pausa», a progress to say). */
const SLICE_MS = 40;

let dbg: MjDebugger | null = null;
let vpt = 20;
/** The goal under way, and whether a pause was asked for it. */
let going: { id: number; paused: boolean } | null = null;

const post = (res: DebugResponse, transfer: ArrayBuffer[] = []) => (self as unknown as Worker).postMessage(res, transfer);
const buffers = (m: MeshData): ArrayBuffer[] =>
  [m.positions, m.normals, m.colors, m.indices, m.sway, m.glow, m.alpha, m.part].filter((a) => a !== undefined).map((a) => a.buffer as ArrayBuffer);

function postState(id: number, t0: number): void {
  const d = dbg!;
  const pal = d.model.program.palette;
  const g = d.grid;
  const mesh = meshVoxels(g, pal, { vpt });
  post({ id, kind: 'state', state: d.state(), mesh, solidCount: countSolidVoxels(g.cells, g.alphabet, pal), breakable: [...d.breakable()], ms: Math.round(performance.now() - t0) }, buffers(mesh));
}

const fail = (id: number, e: unknown) => {
  const msg = e instanceof Mj3Error ? e.message : e instanceof Error ? e.message : `errore: ${String(e)}`;
  post({ id, kind: 'error', error: msg, errorLine: extractLineFromError(msg) });
};

async function go(id: number, goal: DebugGoal): Promise<void> {
  const d = dbg!;
  const t0 = performance.now();
  going = { id, paused: false };
  const mine = going;
  // Turns a call: a few at first, more while a call stays short (a small program makes thousands of turns in a slice).
  let turns = 1;
  for (;;) {
    const until = performance.now() + SLICE_MS;
    let done = false;
    while (!done && performance.now() < until) {
      const t = performance.now();
      done = d.advance(goal, turns);
      if (performance.now() - t < 2) turns = Math.min(4096, turns * 2);
      else if (turns > 1) turns = Math.max(1, turns >> 1);
    }
    if (done) break;
    const s = d.state();
    post({ id, kind: 'progress', step: s.step, actions: s.actions });
    await new Promise((r) => setTimeout(r, 0));
    if (mine.paused || going !== mine) {
      d.pause();
      break;
    }
  }
  if (going === mine) going = null;
  postState(id, t0);
}

self.onmessage = (ev: MessageEvent<DebugRequest>) => {
  const q = ev.data;
  try {
    if (q.kind === 'pause') {
      if (going) going.paused = true;
      return;
    }
    if (q.kind === 'open') {
      const t0 = performance.now();
      vpt = q.vpt;
      dbg = MjDebugger.fromXml(q.xml, q.seed, { ...(q.size ? { size: q.size } : {}), ...(q.files ? { files: q.files } : {}), ...(q.steps ? { maxSteps: q.steps } : {}) });
      postState(q.id, t0);
      return;
    }
    if (!dbg) throw new Error('nessuna corsa aperta nel debugger');
    if (q.kind === 'go') {
      void go(q.id, q.goal).catch((e) => fail(q.id, e));
      return;
    }
    if (q.kind === 'attach') {
      // The step's grid, here where it lives: never on the page's thread (study T521 § 10).
      const d = dbg;
      const step = d.state().step;
      const pal = d.model.program.palette;
      const photo = q.photo !== undefined ? assistantPhoto(d.grid, pal, q.photo) : undefined;
      const voxels = q.voxels ? assistantVoxels(d.grid, pal, `Step ${step}, seed ${d.seed}`) : undefined;
      post({ id: q.id, kind: 'attach', step, ...(photo ? { photo } : {}), ...(voxels ? { voxels } : {}) });
      return;
    }
    if (q.kind === 'matches') {
      const d = dbg;
      const matches = q.nodes.map((n) => d.matches(n)).filter((m): m is DebugMatches => m !== undefined);
      post({ id: q.id, kind: 'matches', step: d.state().step, matches });
    }
  } catch (e) {
    fail(q.id, e);
  }
};
