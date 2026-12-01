// The attachments of the editor's assistant for the run on screen (T628, study T521 § 10): the photo 3/4 and the voxels in text of the grid the
// page holds, made here and never on the page's thread (the photo of a structure is tens of milliseconds, its PNG as many). The grid of a step
// of the debugger is photographed in the debugger's worker (`attach` of debugworker.ts), where it lives.

import type { PaletteEntry } from '../../src/mj/engine';
import { assistantPhoto, assistantVoxels, type AssistantPhoto } from '../../src/mj/assistantAttachments';

export interface AttachRequest {
  id: number;
  /** A copy of the grid (the page keeps its own). */
  grid: { X: number; Y: number; Z: number; cells: Uint8Array; alphabet: string[] };
  palette: Record<string, PaletteEntry>;
  /** The title of the voxels («Seed 1»). */
  title: string;
  /** The photo's longest side (`PHOTO_SIDE` of the provider); absent, no photo. */
  photo?: number;
  voxels?: boolean;
}

export type AttachResponse = { id: number; ok: true; photo?: AssistantPhoto; voxels?: string } | { id: number; ok: false; error: string };

self.onmessage = (ev: MessageEvent<AttachRequest>) => {
  const q = ev.data;
  try {
    const g = { ...q.grid, log: [], epoch: 0 };
    const photo = q.photo !== undefined ? assistantPhoto(g, q.palette, q.photo) : undefined;
    const voxels = q.voxels ? assistantVoxels(g, q.palette, q.title) : undefined;
    const res: AttachResponse = { id: q.id, ok: true, ...(photo ? { photo } : {}), ...(voxels ? { voxels } : {}) };
    (self as unknown as Worker).postMessage(res);
  } catch (e) {
    (self as unknown as Worker).postMessage({ id: q.id, ok: false, error: e instanceof Error ? e.message : String(e) } satisfies AttachResponse);
  }
};
