import { Mj3Error, type Grid3, type PaletteEntry, type Vec3 } from '../../src/mj/engine';
import { compileMjx, type MjxModel } from '../../src/mj/model';
import { loopWarnings } from '../../src/mj/stall';
import { meshVoxels, type MeshData } from '../../src/mj/mesh';
import { extractLineFromError } from './syntax';
import { buildPlaybackTracks, countSolidVoxels, type PlaybackTrack } from './playback';
import { snapshotsFor } from './renderqueue';
import { classifyEdit, countedRun, resumeRun, type CountedRun, type EditClass } from './incremental';

/** How a request was made (T519): the whole run, the run taken up from its end, only the mesh, nothing. */
export type EditorBuildMode = 'run' | 'append' | 'look' | 'same';

/** What the page holds of the run on screen (T519): from it an edit may need only the mesh, or only the nodes written at the end. */
export interface EditorHeld {
  xml: string;
  seed: number;
  vpt: number;
  size?: Vec3;
  steps?: number;
  files?: Record<string, string>;
  /** The grid the run ended with (a copy: the page keeps its own). */
  grid: { X: number; Y: number; Z: number; cells: Uint8Array; alphabet: string[] };
  /** The draws the run made of its generator. */
  draws: number;
  /** The step of its last frame: the frames of a run taken up go on from it. */
  frameStep?: number;
  run: { steps: number; ms: number; finished: boolean; unused: string[] };
}

export interface EditorBuildRequest {
  id: number;
  xml: string;
  seed: number;
  vpt: number;
  size?: Vec3;
  steps?: number;
  /** The files of models/ the program reads (`<import>`, rule files; T333). */
  files?: Record<string, string>;
  /** The run on screen, if any: absent, a whole run. */
  held?: EditorHeld;
}

export interface EditorBuildSuccess {
  id: number;
  ok: true;
  mode: EditorBuildMode;
  /** Why not a cheaper way (the classification's words). */
  why: string;
  /** `append`: the look of the palette changed too, the frames held are out of date. */
  look: boolean;
  /** The mesh of the final grid; absent for `same` (the one on screen stays). */
  mesh?: MeshData;
  /** The grid the run ended with, for `run` and `append`; `look` and `same` keep the one held. */
  final?: Uint8Array;
  draws: number;
  grid: {
    X: number;
    Y: number;
    Z: number;
    solidCount: number;
    alphabet: string[];
  };
  palette: Record<string, PaletteEntry>;
  info: {
    steps: number;
    /** The run's milliseconds (for `append`, the run held and the nodes written). */
    ms: number;
    /** What this request took in the worker. */
    workMs: number;
    finished: boolean;
    unused: string[];
    warnings: string[];
    /** Triangles of the mesh; -1 for `same` (those on screen). */
    triangles: number;
  };
  actions: Array<{ name: string; label?: string }>;
  animations: Array<{ name: string; frames: number }>;
  /** `run`: every track; `append`: the generation of the nodes written, the animations and actions of the new grid; else none. */
  tracks: PlaybackTrack[];
}

export interface EditorBuildFailure {
  id: number;
  ok: false;
  error: string;
  errorLine: number;
}

export type EditorBuildResponse = EditorBuildSuccess | EditorBuildFailure;

const buffers = (m: MeshData): ArrayBuffer[] =>
  [m.positions, m.normals, m.colors, m.indices, m.sway, m.glow, m.alpha, m.part].filter((a) => a !== undefined).map((a) => a.buffer as ArrayBuffer);

const compileFor = (q: { xml: string; size?: Vec3; files?: Record<string, string> }): MjxModel =>
  compileMjx(q.xml, { ...(q.size ? { size: q.size } : {}), ...(q.files ? { files: q.files } : {}) });

/** What the request needs from the run held: the classification, or a whole run when there is none or it does not compile any more. */
function classify(q: EditorBuildRequest, m: MjxModel): EditClass {
  const h = q.held;
  if (!h) return { kind: 'full', why: 'nessuna corsa sullo schermo' };
  let before: MjxModel;
  try {
    before = compileFor(h);
  } catch {
    return { kind: 'full', why: 'la corsa sullo schermo non si compila più' };
  }
  const c = classifyEdit({ model: before, seed: h.seed, ...(h.steps ? { steps: h.steps } : {}), finished: h.run.finished }, { model: m, seed: q.seed, ...(q.steps ? { steps: q.steps } : {}) });
  // The same run at another density of voxels: only the mesh; taken up, the frames held are meshed again too.
  if (h.vpt !== q.vpt && c.kind === 'same') return { kind: 'look', why: 'i voxel per casella', look: true };
  if (h.vpt !== q.vpt && c.kind === 'append') return { ...c, look: true };
  return c;
}

const post = (res: EditorBuildResponse, transfer: ArrayBuffer[] = []) => (self as unknown as Worker).postMessage(res, transfer);

self.onmessage = (ev: MessageEvent<EditorBuildRequest>) => {
  const q = ev.data;
  const t0 = performance.now();
  try {
    const m = compileFor(q);
    const pal = m.program.palette;
    const cls = classify(q, m);
    const h = q.held;
    const common = {
      id: q.id,
      ok: true as const,
      why: cls.why,
      look: cls.look === true,
      palette: pal,
      actions: m.actions.map((a) => ({ name: a.name, label: a.label })),
      animations: m.animations.map((a) => ({ name: a.name, frames: a.frames })),
    };

    if (h && (cls.kind === 'same' || cls.kind === 'look')) {
      // Nothing the run reads changed: the grid held, and for the look its mesh made again.
      const g: Grid3 = { ...h.grid, log: [], epoch: 0 };
      const mesh = cls.kind === 'look' ? meshVoxels(g, pal, { vpt: q.vpt }) : undefined;
      post(
        {
          ...common,
          mode: cls.kind,
          ...(mesh ? { mesh } : {}),
          draws: h.draws,
          grid: { X: g.X, Y: g.Y, Z: g.Z, solidCount: countSolidVoxels(g.cells, g.alphabet, pal), alphabet: g.alphabet },
          info: { ...h.run, workMs: Math.round(performance.now() - t0), warnings: [...m.warnings, ...loopWarnings(m)], triangles: mesh ? mesh.indices.length / 3 : -1 },
          tracks: [],
        },
        mesh ? buffers(mesh) : [],
      );
      return;
    }

    // The run, taken up from its end or whole. A large grid keeps a few frames: each is a copy of the grid with its mesh, and 79 of the
    // fort were 81 s (T518).
    const snapshots = snapshotsFor(m.program.size[0] * m.program.size[1] * m.program.size[2]);
    const opts = { deadline: 20_000, snapshots, ...(q.steps ? { maxSteps: q.steps } : {}) };
    const append = cls.kind === 'append' && h !== undefined && cls.tail !== undefined;
    const r: CountedRun = append
      ? resumeRun(m, cls.tail!, { grid: h!.grid, draws: h!.draws, steps: h!.run.steps, ...(h!.frameStep !== undefined ? { frameStep: h!.frameStep } : {}), unused: h!.run.unused }, q.seed, opts)
      : countedRun(m, q.seed, opts);

    const g: Grid3 = r.grid;
    const mesh = meshVoxels(g, pal, { vpt: q.vpt });
    // Every frame that is the final grid takes this mesh: it is made once. Taken up, the frames of the nodes written are meshed when shown:
    // on the fort each is a second, and the run itself a third of one.
    const tracks = buildPlaybackTracks(m, g, pal, q.seed, q.vpt, r.snapshots, !append, mesh);

    const res: EditorBuildSuccess = {
      ...common,
      mode: append ? 'append' : 'run',
      mesh,
      final: g.cells,
      draws: r.draws,
      grid: { X: g.X, Y: g.Y, Z: g.Z, solidCount: countSolidVoxels(g.cells, g.alphabet, pal), alphabet: g.alphabet },
      info: {
        steps: r.steps,
        ms: r.ms + (append ? h!.run.ms : 0),
        workMs: Math.round(performance.now() - t0),
        finished: r.finished,
        unused: r.unused ?? [],
        warnings: [...m.warnings, ...loopWarnings(m)],
        triangles: mesh.indices.length / 3,
      },
      tracks,
    };

    // Every buffer once: the frames that are the final grid share its cells and its mesh.
    const transfer = new Set<ArrayBuffer>([g.cells.buffer as ArrayBuffer, ...buffers(mesh)]);
    for (const track of tracks)
      for (const frame of track.frames) {
        transfer.add(frame.grid.cells.buffer as ArrayBuffer);
        if (frame.mesh) for (const b of buffers(frame.mesh)) transfer.add(b);
      }
    post(res, [...transfer]);
  } catch (e: unknown) {
    const msg = e instanceof Mj3Error ? e.message : e instanceof Error ? e.message : `errore: ${String(e)}`;
    post({ id: q.id, ok: false, error: msg, errorLine: extractLineFromError(msg) });
  }
};
