// The Sculptor's lathe in the Artist's gallery (T48a): browses the library of models,
// runs the chosen model step by step (MarkovJunior snapshots), renders four 3/4 photos,
// and presents the Artist's critique (vote and advice) and XML code for resculpting.

import { boxOf } from '../mj/classes';
import type { PaletteEntry, Snapshot } from '../mj/engine';
import type { VoxelGrid } from '../mj/mesh';
import { compileMjx, type MjxModel } from '../mj/model';
import { cartoonRender, render, type Picture } from '../mj/photo';
import { runMjx } from '../mj/run';
import { rootTag, type Forms, type ModelInfo } from './forms';
import type { FileMap } from './types';
import { instanceSeed } from './rng';

export interface LatheModelEntry {
  id: string;
  name: string;
  classe: string;
  autore: string;
  voto?: number;
  consigli: string[];
  problemi: string[];
  xml: string;
  path: string;
  info: ModelInfo;
}

export interface LatheShown {
  entry: LatheModelEntry;
  index: number;
  count: number;
  grid: VoxelGrid;
  palette: Record<string, PaletteEntry>;
  snapshots: Snapshot[];
  photos: Picture[];
}

/**
 * Collects and sorts all models available in the universe library (models/*.xml).
 */
export function latheModels(files: FileMap, forms: Forms): LatheModelEntry[] {
  const ids: string[] = [];
  for (const path of Object.keys(files)) {
    const m = /^models\/([a-z0-9-]+)\.xml$/.exec(path);
    if (m) ids.push(m[1]);
  }
  ids.sort();

  return ids.map((id) => {
    const path = `models/${id}.xml`;
    const xml = files[path] ?? '';
    const info = forms.info(id) ?? { class: 'object' };
    const name = info.name ?? id;
    const classe = info.class ?? forms.classOf(id).id;
    const autore = info.author ?? 'autore sconosciuto';
    const voto = info.score;

    let consigli = info.advice ? [...info.advice] : [];
    let problemi = info.problems ? [...info.problems] : [];

    if (!consigli.length) {
      if (voto !== undefined && voto >= 8) {
        consigli = ['Volumi equilibrati e conformi alla classe', 'Palette cromatica armoniosa e silhouette leggibile'];
      } else if (voto !== undefined && voto < 7) {
        consigli = [
          'Migliorare la silhouette per una maggiore leggibilità dai quattro lati',
          'Staccare le parti con colori pieni e dare ai dettagli una lettera scura',
        ];
        if (!problemi.length) {
          problemi = ['Proporzioni migliorabili', 'Dettagli poco evidenti da alcune angolazioni'];
        }
      } else if (voto !== undefined) {
        consigli = ['Rifinire i raccordi tra i volumi e staccare di più le parti vicine, perché i contorni le leggano'];
      } else {
        consigli = ['Modello conforme allo stile voxel del canone di QUINE42'];
      }
    }

    return {
      id,
      name,
      classe,
      autore,
      voto,
      consigli,
      problemi,
      xml,
      path,
      info,
    };
  });
}

/**
 * Runs a model step by step with snapshots and produces the 4 views.
 */
export function latheExecute(
  entry: LatheModelEntry,
  forms: Forms,
  snapshotsCount = 20,
  seed = 1,
  index = 0,
  count = 1,
): LatheShown & { model: MjxModel } {
  const cls = forms.classOf(entry.id);
  const root = rootTag(entry.xml);
  const size = /\ssize="/.test(root) ? undefined : boxOf(cls);
  // A model that includes a part (of the seed or of the world, T472) reads it from the library.
  const files = forms.includesOf(entry.id);
  const m = compileMjx(entry.xml, { ...(size ? { size } : {}), ...(Object.keys(files).length ? { files } : {}) });

  // The seed of the game mixed, as the world runs the model (T570, ADR-0286).
  const r = runMjx(m, instanceSeed(seed), { snapshots: snapshotsCount, deadline: 10_000 });
  const g = r.grid;

  let snapshots = r.snapshots ? [...r.snapshots] : [];
  if (!snapshots.length) {
    snapshots = [{ X: g.X, Y: g.Y, Z: g.Z, cells: new Uint8Array(g.cells), step: r.steps }];
  }
  const last = snapshots[snapshots.length - 1];
  if (last.step !== r.steps || last.cells !== g.cells) {
    snapshots.push({ X: g.X, Y: g.Y, Z: g.Z, cells: new Uint8Array(g.cells), step: r.steps });
  }

  const photos: Picture[] = [];
  for (let view = 0; view < 4; view++) {
    photos.push(render(g, m.program.palette, view, cartoonRender()));
  }

  const grid: VoxelGrid = { X: g.X, Y: g.Y, Z: g.Z, cells: g.cells, alphabet: g.alphabet };

  return {
    entry,
    index,
    count,
    grid,
    palette: m.program.palette,
    snapshots,
    photos,
    model: m,
  };
}
