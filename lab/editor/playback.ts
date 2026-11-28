// MarkovJunior Model Editor: Playback & Animation Controller (T59c).
// Controls execution of rewrite rules (single step, continuous loop, pause/stop, scrub timeline)
// and frame sequence preview for animated models (<animation> and <action> tags).

import type { Grid3, PaletteEntry, Snapshot } from '../../src/mj/engine';
import { meshVoxels, type MeshData } from '../../src/mj/mesh';
import type { MjxModel } from '../../src/mj/model';
import { act, clipFrames } from '../../src/mj/run';

export type PlaybackTrackKind = 'generation' | 'animation' | 'action';

export interface PlaybackFrameGrid {
  X: number;
  Y: number;
  Z: number;
  cells: Uint8Array;
  alphabet: string[];
  solidCount: number;
}

export interface PlaybackFrame {
  index: number;
  step: number;
  label: string;
  grid: PlaybackFrameGrid;
  mesh?: MeshData;
}

export interface PlaybackTrack {
  id: string;
  name: string;
  kind: PlaybackTrackKind;
  frames: PlaybackFrame[];
  fps: number;
  loop: boolean;
}

export interface PlaybackState {
  trackId: string;
  trackName: string;
  kind: PlaybackTrackKind;
  frameIndex: number;
  totalFrames: number;
  isPlaying: boolean;
  isLooping: boolean;
  fps: number;
  currentLabel: string;
  solidCount: number;
}

export const copyGrid = (g: Grid3): Grid3 => ({
  ...g,
  cells: new Uint8Array(g.cells),
  alphabet: [...g.alphabet],
  log: [],
  epoch: 0,
});

export function countSolidVoxels(
  cells: Uint8Array,
  alphabet: string[],
  palette: Record<string, PaletteEntry>,
): number {
  let count = 0;
  for (let i = 0; i < cells.length; i++) {
    const val = cells[i];
    if (val !== 0) {
      const sym = alphabet[val];
      if (sym && palette[sym]?.color && !palette[sym].hidden) {
        count++;
      }
    }
  }
  return count;
}

export function getOrComputeFrameMesh(
  frame: PlaybackFrame,
  palette: Record<string, PaletteEntry>,
  vpt: number,
): MeshData {
  if (!frame.mesh) {
    // A frame whose look is out of date (`relookTracks`, T519) has its count out of date too.
    if (!(frame.grid.solidCount >= 0)) frame.grid.solidCount = countSolidVoxels(frame.grid.cells, frame.grid.alphabet, palette);
    frame.mesh = meshVoxels(
      {
        X: frame.grid.X,
        Y: frame.grid.Y,
        Z: frame.grid.Z,
        cells: frame.grid.cells,
        alphabet: frame.grid.alphabet,
      },
      palette,
      { vpt },
    );
  }
  return frame.mesh;
}

/** Whether a snapshot holds the grid, cell for cell. */
function sameGrid(s: Pick<Grid3, 'X' | 'Y' | 'Z' | 'cells'>, g: Pick<Grid3, 'X' | 'Y' | 'Z' | 'cells'>): boolean {
  if (s.cells === g.cells) return true;
  if (s.X !== g.X || s.Y !== g.Y || s.Z !== g.Z || s.cells.length !== g.cells.length) return false;
  for (let i = 0; i < g.cells.length; i++) if (s.cells[i] !== g.cells[i]) return false;
  return true;
}

/** Whether a frame is the final grid of the run, or a copy of it: the last of the generation, the first of an animation or an action. */
const isFinalFrame = (track: PlaybackTrack, i: number) => (track.kind === 'generation' ? i === track.frames.length - 1 : i === 0);

/**
 * The tracks of a run with another look (T519: a colour, glass, light, a hidden letter, the voxels a tile): the same frames, the same grids;
 * those that are the final grid take its new mesh and count, the others are meshed again when shown (`getOrComputeFrameMesh`).
 */
export function relookTracks(tracks: PlaybackTrack[], mesh: MeshData, solidCount: number): PlaybackTrack[] {
  return tracks.map((t) => ({
    ...t,
    frames: t.frames.map((f, i) => (isFinalFrame(t, i) ? { ...f, mesh, grid: { ...f.grid, solidCount } } : { ...f, mesh: undefined, grid: { ...f.grid, solidCount: -1 } })),
  }));
}

/**
 * The tracks of a run taken up from its end (T519): the generation goes on from the frames held with those of the nodes written (their
 * first is the grid held, already the last frame), the animations and the actions are those of the new final grid. With another look the
 * frames held are meshed again when shown.
 */
export function continueTracks(held: PlaybackTrack[], tail: PlaybackTrack[], look: boolean): PlaybackTrack[] {
  const before = held.find((t) => t.kind === 'generation');
  const after = tail.find((t) => t.kind === 'generation');
  if (!before || !after) return tail;
  const kept = before.frames.map((f) => (look ? { ...f, mesh: undefined, grid: { ...f.grid, solidCount: -1 } } : f));
  // Nodes written that did nothing: the new last frame is the grid held, at its step.
  if (kept.length && after.frames[0] && after.frames[0].step <= kept[kept.length - 1].step) kept.pop();
  const frames = [...kept, ...after.frames].map((f, i, all) => ({
    ...f,
    index: i,
    label: i === all.length - 1 ? `Passo ${f.step} (Completato)` : f.step === 0 ? 'Passo 0 (Inizio)' : `Passo ${f.step}`,
  }));
  return tail.map((t) => (t === after ? { ...after, frames } : t));
}

/**
 * Builds playback tracks for a MarkovJunior model:
 * 1. Generation track: intermediate rule execution snapshots
 * 2. Animation tracks: for each <animation> clip
 * 3. Action tracks: for each <action> clip (before & after states)
 * `finalMesh`, the mesh of the final grid already made, goes to every frame that is that grid (T519).
 */
export function buildPlaybackTracks(
  model: MjxModel,
  finalGrid: Grid3,
  palette: Record<string, PaletteEntry>,
  seed: number,
  vpt: number,
  snapshots?: Snapshot[],
  meshAll = false,
  finalMesh?: MeshData,
): PlaybackTrack[] {
  const tracks: PlaybackTrack[] = [];
  /** The mesh of a frame that is the final grid (or a copy of it): made once, by whoever already made it (T519). */
  const meshFinal = (frame: PlaybackFrame) => {
    if (finalMesh) frame.mesh = finalMesh;
    else if (meshAll) getOrComputeFrameMesh(frame, palette, vpt);
  };

  // 1. Generation track (rule rewrite snapshots)
  const genFrames: PlaybackFrame[] = [];
  if (snapshots && snapshots.length > 0) {
    // The last snapshot is a copy of the final grid when the run ended on it: that frame is the final grid, not one more (T519).
    const last = snapshots[snapshots.length - 1];
    const endsOnFinal = sameGrid(last, finalGrid);
    for (let i = 0; i < snapshots.length; i++) {
      const isLast = i === snapshots.length - 1;
      const s = isLast && endsOnFinal ? { ...snapshots[i], cells: finalGrid.cells } : snapshots[i];
      const solids = countSolidVoxels(s.cells, finalGrid.alphabet, palette);
      const label = isLast ? `Passo ${s.step} (Completato)` : s.step === 0 ? `Passo 0 (Inizio)` : `Passo ${s.step}`;
      const frame: PlaybackFrame = {
        index: i,
        step: s.step,
        label,
        grid: {
          X: s.X,
          Y: s.Y,
          Z: s.Z,
          cells: s.cells,
          alphabet: finalGrid.alphabet,
          solidCount: solids,
        },
      };
      if (s.cells === finalGrid.cells) meshFinal(frame);
      else if (meshAll) getOrComputeFrameMesh(frame, palette, vpt);
      genFrames.push(frame);
    }

    // If final snapshot doesn't match final grid, append final grid as ending frame
    if (!endsOnFinal) {
      const solids = countSolidVoxels(finalGrid.cells, finalGrid.alphabet, palette);
      const frame: PlaybackFrame = {
        index: genFrames.length,
        step: last.step + 1,
        label: `Passo finale (Completato)`,
        grid: {
          X: finalGrid.X,
          Y: finalGrid.Y,
          Z: finalGrid.Z,
          cells: finalGrid.cells,
          alphabet: finalGrid.alphabet,
          solidCount: solids,
        },
      };
      meshFinal(frame);
      genFrames.push(frame);
    }
  } else {
    // Static model or 0 snapshots
    const solids = countSolidVoxels(finalGrid.cells, finalGrid.alphabet, palette);
    const frame: PlaybackFrame = {
      index: 0,
      step: 0,
      label: `Passo 0 (Statico)`,
      grid: {
        X: finalGrid.X,
        Y: finalGrid.Y,
        Z: finalGrid.Z,
        cells: finalGrid.cells,
        alphabet: finalGrid.alphabet,
        solidCount: solids,
      },
    };
    meshFinal(frame);
    genFrames.push(frame);
  }

  tracks.push({
    id: 'generation',
    name: '⚙️ Generazione regole',
    kind: 'generation',
    frames: genFrames,
    fps: 15,
    loop: false,
  });

  // 2. Animation tracks (<animation> tags)
  for (const anim of model.animations) {
    const rawFrames = clipFrames(copyGrid(finalGrid), anim, seed);
    const frames: PlaybackFrame[] = rawFrames.map((g, idx) => {
      const solids = countSolidVoxels(g.cells, g.alphabet, palette);
      const frame: PlaybackFrame = {
        index: idx,
        step: idx + 1,
        label: `Fotogramma ${idx + 1}/${anim.frames}`,
        grid: {
          X: g.X,
          Y: g.Y,
          Z: g.Z,
          cells: g.cells,
          alphabet: g.alphabet,
          solidCount: solids,
        },
      };
      // Frame 0 is a copy of the model.
      if (idx === 0) meshFinal(frame);
      else if (meshAll) getOrComputeFrameMesh(frame, palette, vpt);
      return frame;
    });

    tracks.push({
      id: `anim:${anim.name}`,
      name: `🎬 Animazione: ${anim.name} (${anim.frames} fotogrammi)`,
      kind: 'animation',
      frames,
      fps: 10,
      loop: true,
    });
  }

  // 3. Action tracks (<action> tags)
  for (const action of model.actions) {
    const gBefore = copyGrid(finalGrid);
    const gAfter = copyGrid(finalGrid);
    act(gAfter, action, seed);

    const fBefore: PlaybackFrame = {
      index: 0,
      step: 0,
      label: `Stato iniziale`,
      grid: {
        X: gBefore.X,
        Y: gBefore.Y,
        Z: gBefore.Z,
        cells: gBefore.cells,
        alphabet: gBefore.alphabet,
        solidCount: countSolidVoxels(gBefore.cells, gBefore.alphabet, palette),
      },
    };
    meshFinal(fBefore);

    const fAfter: PlaybackFrame = {
      index: 1,
      step: 1,
      label: action.label ?? action.name,
      grid: {
        X: gAfter.X,
        Y: gAfter.Y,
        Z: gAfter.Z,
        cells: gAfter.cells,
        alphabet: gAfter.alphabet,
        solidCount: countSolidVoxels(gAfter.cells, gAfter.alphabet, palette),
      },
    };
    if (meshAll) getOrComputeFrameMesh(fAfter, palette, vpt);

    tracks.push({
      id: `action:${action.name}`,
      name: `⚡ Azione: ${action.label ?? action.name}`,
      kind: 'action',
      frames: [fBefore, fAfter],
      fps: 2,
      loop: true,
    });
  }

  return tracks;
}

/**
 * PlaybackController: manages state, playback timer, stepping, and subscribers.
 */
export class PlaybackController {
  private tracks: PlaybackTrack[] = [];
  private activeTrackId = '';
  private currentFrameIndex = 0;
  private isPlaying = false;
  private isLooping = false;
  private fps = 10;
  private timer: ReturnType<typeof setTimeout> | null = null;

  private frameListeners: Array<(frame: PlaybackFrame, state: PlaybackState) => void> = [];
  private stateListeners: Array<(state: PlaybackState) => void> = [];
  private tracksListeners: Array<(tracks: PlaybackTrack[], activeTrackId: string) => void> = [];

  /**
   * Updates tracks and activates the selected or first track.
   */
  setTracks(tracks: PlaybackTrack[], preferredTrackId?: string): void {
    this.stopTimer();
    this.tracks = tracks;

    let targetId = preferredTrackId;
    if (!targetId || !this.tracks.some((t) => t.id === targetId)) {
      // Keep activeTrackId if still available, else default to first track
      if (this.tracks.some((t) => t.id === this.activeTrackId)) {
        targetId = this.activeTrackId;
      } else {
        targetId = this.tracks[0]?.id ?? '';
      }
    }

    this.activeTrackId = targetId;
    const track = this.getCurrentTrack();
    if (track) {
      this.fps = track.fps;
      this.isLooping = track.loop;
      // Start at last frame for generation if stopped, otherwise frame 0
      if (track.kind === 'generation') {
        this.currentFrameIndex = Math.max(0, track.frames.length - 1);
      } else {
        this.currentFrameIndex = 0;
      }
    } else {
      this.currentFrameIndex = 0;
    }
    this.isPlaying = false;

    this.notifyTracksChange();
    this.notifyStateChange();
    this.notifyFrameChange();
  }

  selectTrack(trackId: string): boolean {
    const track = this.tracks.find((t) => t.id === trackId);
    if (!track) return false;

    this.stopTimer();
    this.isPlaying = false;
    this.activeTrackId = trackId;
    this.fps = track.fps;
    this.isLooping = track.loop;
    this.currentFrameIndex = 0;

    this.notifyTracksChange();
    this.notifyStateChange();
    this.notifyFrameChange();
    return true;
  }

  play(): void {
    const track = this.getCurrentTrack();
    if (!track || track.frames.length <= 1) return;

    if (!this.isPlaying) {
      // If at end and not looping, rewind to frame 0 first
      if (this.currentFrameIndex >= track.frames.length - 1 && !this.isLooping) {
        this.currentFrameIndex = 0;
        this.notifyFrameChange();
      }
      this.isPlaying = true;
      this.notifyStateChange();
      this.scheduleNextTick();
    }
  }

  pause(): void {
    if (this.isPlaying) {
      this.stopTimer();
      this.isPlaying = false;
      this.notifyStateChange();
    }
  }

  togglePlay(): void {
    if (this.isPlaying) {
      this.pause();
    } else {
      this.play();
    }
  }

  stop(): void {
    this.pause();
    const track = this.getCurrentTrack();
    if (track && track.kind === 'generation') {
      // For generation, stop resets to frame 0 or last frame
      this.currentFrameIndex = 0;
    } else {
      this.currentFrameIndex = 0;
    }
    this.notifyFrameChange();
    this.notifyStateChange();
  }

  stepForward(): void {
    this.pause();
    const track = this.getCurrentTrack();
    if (!track || track.frames.length <= 1) return;

    if (this.currentFrameIndex + 1 < track.frames.length) {
      this.currentFrameIndex++;
    } else if (this.isLooping) {
      this.currentFrameIndex = 0;
    }
    this.notifyFrameChange();
    this.notifyStateChange();
  }

  stepBackward(): void {
    this.pause();
    const track = this.getCurrentTrack();
    if (!track || track.frames.length <= 1) return;

    if (this.currentFrameIndex > 0) {
      this.currentFrameIndex--;
    } else if (this.isLooping) {
      this.currentFrameIndex = track.frames.length - 1;
    }
    this.notifyFrameChange();
    this.notifyStateChange();
  }

  jumpToFrame(index: number): void {
    const track = this.getCurrentTrack();
    if (!track || track.frames.length === 0) return;

    const clamped = Math.max(0, Math.min(track.frames.length - 1, Math.round(index)));
    if (this.currentFrameIndex !== clamped) {
      this.currentFrameIndex = clamped;
      this.notifyFrameChange();
      this.notifyStateChange();
    }
  }

  jumpToFirst(): void {
    this.jumpToFrame(0);
  }

  jumpToLast(): void {
    const track = this.getCurrentTrack();
    if (!track) return;
    this.jumpToFrame(track.frames.length - 1);
  }

  setFps(fps: number): void {
    const clamped = Math.max(1, Math.min(60, Math.round(fps)));
    if (this.fps !== clamped) {
      this.fps = clamped;
      this.notifyStateChange();
      if (this.isPlaying) {
        this.stopTimer();
        this.scheduleNextTick();
      }
    }
  }

  setLoop(loop: boolean): void {
    if (this.isLooping !== loop) {
      this.isLooping = loop;
      this.notifyStateChange();
    }
  }

  getTracks(): PlaybackTrack[] {
    return this.tracks;
  }

  getCurrentTrack(): PlaybackTrack | undefined {
    return this.tracks.find((t) => t.id === this.activeTrackId) ?? this.tracks[0];
  }

  getCurrentFrame(): PlaybackFrame | undefined {
    const track = this.getCurrentTrack();
    if (!track || track.frames.length === 0) return undefined;
    const idx = Math.max(0, Math.min(track.frames.length - 1, this.currentFrameIndex));
    return track.frames[idx];
  }

  getState(): PlaybackState {
    const track = this.getCurrentTrack();
    const frame = this.getCurrentFrame();
    return {
      trackId: track?.id ?? '',
      trackName: track?.name ?? 'Nessuna traccia',
      kind: track?.kind ?? 'generation',
      frameIndex: this.currentFrameIndex,
      totalFrames: track?.frames.length ?? 0,
      isPlaying: this.isPlaying,
      isLooping: this.isLooping,
      fps: this.fps,
      currentLabel: frame?.label ?? '',
      solidCount: frame?.grid.solidCount ?? 0,
    };
  }

  onFrameChange(fn: (frame: PlaybackFrame, state: PlaybackState) => void): () => void {
    this.frameListeners.push(fn);
    return () => {
      this.frameListeners = this.frameListeners.filter((l) => l !== fn);
    };
  }

  onStateChange(fn: (state: PlaybackState) => void): () => void {
    this.stateListeners.push(fn);
    return () => {
      this.stateListeners = this.stateListeners.filter((l) => l !== fn);
    };
  }

  onTracksChange(fn: (tracks: PlaybackTrack[], activeTrackId: string) => void): () => void {
    this.tracksListeners.push(fn);
    return () => {
      this.tracksListeners = this.tracksListeners.filter((l) => l !== fn);
    };
  }

  dispose(): void {
    this.stopTimer();
    this.frameListeners = [];
    this.stateListeners = [];
    this.tracksListeners = [];
  }

  // --- Internal Timer & Scheduling ---

  private stopTimer(): void {
    if (this.timer !== null) {
      clearTimeout(this.timer);
      this.timer = null;
    }
  }

  private scheduleNextTick(): void {
    if (!this.isPlaying) return;
    const intervalMs = Math.max(16, Math.round(1000 / this.fps));
    this.timer = setTimeout(() => {
      this.timer = null;
      this.advanceTick();
    }, intervalMs);
  }

  private advanceTick(): void {
    if (!this.isPlaying) return;
    const track = this.getCurrentTrack();
    if (!track || track.frames.length <= 1) {
      this.pause();
      return;
    }

    if (this.currentFrameIndex + 1 < track.frames.length) {
      this.currentFrameIndex++;
      this.notifyFrameChange();
      this.notifyStateChange();
      this.scheduleNextTick();
    } else {
      if (this.isLooping) {
        this.currentFrameIndex = 0;
        this.notifyFrameChange();
        this.notifyStateChange();
        this.scheduleNextTick();
      } else {
        this.pause();
      }
    }
  }

  private notifyFrameChange(): void {
    const frame = this.getCurrentFrame();
    if (!frame) return;
    const state = this.getState();
    for (const listener of this.frameListeners) {
      listener(frame, state);
    }
  }

  private notifyStateChange(): void {
    const state = this.getState();
    for (const listener of this.stateListeners) {
      listener(state);
    }
  }

  private notifyTracksChange(): void {
    for (const listener of this.tracksListeners) {
      listener(this.tracks, this.activeTrackId);
    }
  }
}
